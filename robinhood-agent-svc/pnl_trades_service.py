"""Robinhood MCP get_pnl_trade_history — per-closing-trade realized P&L for the Trades ledger.

Rows come straight from Robinhood's realized P&L hub, so Gains / Losses / Net on the
ledger match what the Robinhood app shows. Event contracts (blank symbol and side) are left
out, the same way get_realized_pnl leaves them out of its window total.
"""

from __future__ import annotations

import logging
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from predict_markets_service import is_event_trade
from realized_pnl_service import (
    ACCOUNTS_TOOL,
    LABELS,
    REALIZED_TOOL,
    TAX_DESK_SUFFIXES,
    TIMEZONE,
    _decimal,
    last4,
    total_and_trades,
)

LOGGER = logging.getLogger(__name__)

TRADES_TOOL = "get_pnl_trade_history"
MAX_PAGES = 60
SKIP_STATES = {"inactive", "closed", "disabled"}
RECONCILE_TOLERANCE = Decimal("0.05")
LEDGER_LABELS = {**LABELS, "2835": "Roth IRA"}
# Event contracts are left out of Robinhood's realized total, so they are not requested at all.
LEDGER_ASSET_CLASSES = ["equity", "option", "crypto"]


def parse_closes(payload: Any) -> tuple[list[dict[str, Any]], str]:
    """Closing trades on one history page (event contracts dropped) and the next cursor."""
    data = payload.get("data") if isinstance(payload, dict) and isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return [], ""
    rows = data.get("trades")
    cursor = str(data.get("next_cursor") or "")
    if not isinstance(rows, list):
        return [], cursor
    out: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict) or is_event_trade(row):
            continue
        realized = _decimal(row.get("realized_gain"))
        if realized is None:
            continue
        qty = _decimal(row.get("quantity"))
        price = _decimal(row.get("price"))
        out.append(
            {
                "timestamp": str(row.get("timestamp") or ""),
                "symbol": str(row.get("symbol") or "").strip(),
                "side": str(row.get("side") or "").strip().lower(),
                "quantity": str(qty) if qty is not None else None,
                "price": str(price) if price is not None else None,
                "realized": str(realized),
            }
        )
    return out, cursor


def _close_key(row: dict[str, Any]) -> tuple[str, str, str | None, str]:
    return (row["timestamp"], row["symbol"], row["quantity"], row["realized"])


def tag_asset_types(closes: list[dict[str, Any]], option_closes: list[dict[str, Any]] | None) -> None:
    """Mark each close 'option' or 'stock'. History rows carry no asset type, so the options-only
    listing is the reference: a close that appears in it is an option, every other one is a stock.
    When that listing could not be read the type is left out rather than guessed."""
    if option_closes is None:
        for row in closes:
            row["asset_type"] = None
        return
    pool = Counter(_close_key(r) for r in option_closes)
    for row in closes:
        key = _close_key(row)
        if pool[key] > 0:
            pool[key] -= 1
            row["asset_type"] = "option"
        else:
            row["asset_type"] = "stock"


def fetch_option_closes(client: Any, number: str, span: str, parse_payload: Any) -> list[dict[str, Any]] | None:
    """Option closings only, by paging from a cursor that names just the option listing. Returns
    None when Robinhood refuses, so callers can show the trades without a type instead of failing."""
    tomorrow = datetime.now(timezone.utc) + timedelta(days=1)
    cursor = (
        f"asset_type=option&last_closed_at={tomorrow.strftime('%Y-%m-%dT00:00:00.000Z')}"
        "&id=ffffffff-ffff-ffff-ffff-ffffffffffff"
    )
    out: list[dict[str, Any]] = []
    try:
        for _ in range(MAX_PAGES):
            payload = parse_payload(
                client.call_tool(TRADES_TOOL, {"account_number": number, "span": span, "cursor": cursor})
            )
            if isinstance(payload, dict) and payload.get("error"):
                return None
            page, cursor = parse_closes(payload)
            out.extend(page)
            if not cursor:
                return out
    except Exception as exc:  # noqa: BLE001
        LOGGER.warning("option-only history failed for •••%s: %s", number[-4:], exc)
    return None


def in_year(timestamp: str, year: int) -> bool:
    """True when the close falls in the calendar year in America/Chicago."""
    text = (timestamp or "").strip()
    if not text:
        return False
    try:
        moment = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return False
    return moment.astimezone(ZoneInfo(TIMEZONE)).year == year


def sum_realized(closes: list[dict[str, Any]]) -> Decimal:
    total = Decimal("0")
    for row in closes:
        part = _decimal(row.get("realized"))
        if part is not None:
            total += part
    return total


def reconcile_warning(suffix: str, rows_total: Decimal, window_total: Decimal | None) -> str | None:
    if window_total is None:
        return None
    if abs(rows_total - window_total) <= RECONCILE_TOLERANCE:
        return None
    return (
        f"{suffix}: closing trades sum to {rows_total} but Robinhood's window total is {window_total}"
    )


def window_rate(payload: Any) -> Decimal | None:
    """Robinhood's realized return for the window (total_rate_of_return, a fraction)."""
    if not isinstance(payload, dict):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    return _decimal(data.get("total_rate_of_return")) if isinstance(data, dict) else None


def _today_year() -> int:
    return datetime.now(ZoneInfo(TIMEZONE)).year


def run_pnl_trades(
    access_token: str,
    year: int,
    suffixes: list[str] | None = None,
) -> dict[str, Any]:
    wanted = {str(s).strip()[-4:] for s in (suffixes or TAX_DESK_SUFFIXES) if str(s).strip()}
    warnings: list[str] = []
    accounts_out: list[dict[str, Any]] = []
    current_year = _today_year()
    span = "ytd" if year == current_year else "all"
    start = date(year, 1, 1)
    end = min(date(year, 12, 31), datetime.now(ZoneInfo(TIMEZONE)).date())
    from mcp_client import RobinhoodMcpClient
    from mcp_tool_utils import extract_accounts, list_tool_names, parse_tool_payload

    client = RobinhoodMcpClient(access_token=access_token)
    try:
        client.initialize()
        tools = list_tool_names(client.list_tools())
        if ACCOUNTS_TOOL not in tools:
            warnings.append("get_accounts unavailable")
            return _result(year, accounts_out, warnings)
        if TRADES_TOOL not in tools:
            warnings.append("get_pnl_trade_history unavailable")
            return _result(year, accounts_out, warnings)

        listed = extract_accounts(client.call_tool(ACCOUNTS_TOOL, {}))
        targets: list[tuple[str, str]] = []
        seen: set[str] = set()
        for acct in listed:
            number = str(acct.get("rhs_account_number") or acct.get("account_number") or "").strip()
            suffix = last4(number)
            if not number or suffix not in wanted or number in seen:
                continue
            if str(acct.get("state") or "").lower() in SKIP_STATES:
                continue
            seen.add(number)
            targets.append((suffix, number))
        order = list(TAX_DESK_SUFFIXES)
        targets.sort(key=lambda t: order.index(t[0]) if t[0] in order else 99)

        for suffix, number in targets:
            closes: list[dict[str, Any]] = []
            cursor = ""
            complete = False
            failed = False
            for _ in range(MAX_PAGES):
                args: dict[str, Any] = {"account_number": number, "span": span}
                if cursor:
                    args["cursor"] = cursor
                else:
                    args["asset_classes"] = LEDGER_ASSET_CLASSES
                payload = parse_tool_payload(client.call_tool(TRADES_TOOL, args))
                if isinstance(payload, dict) and payload.get("error"):
                    warnings.append(f"{suffix}: {payload.get('error')}")
                    failed = True
                    break
                page, cursor = parse_closes(payload)
                closes.extend(page)
                if not cursor:
                    complete = True
                    break
            if failed:
                continue
            if not complete:
                warnings.append(f"{suffix}: stopped after {MAX_PAGES} pages; list may be incomplete")
            closes = [row for row in closes if in_year(row["timestamp"], year)]
            option_closes = fetch_option_closes(client, number, span, parse_tool_payload)
            tag_asset_types(closes, option_closes)
            if option_closes is None:
                warnings.append(f"{suffix}: could not tell stock closings from option closings")

            window_total: Decimal | None = None
            window_trades = 0
            rate: Decimal | None = None
            raw = client.call_tool(
                REALIZED_TOOL,
                {
                    "account_number": number,
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                    "timezone": TIMEZONE,
                },
            )
            window_payload = parse_tool_payload(raw)
            if not (isinstance(window_payload, dict) and window_payload.get("error")):
                window_total, window_trades = total_and_trades(window_payload)
                rate = window_rate(window_payload)

            rows_total = sum_realized(closes)
            note = reconcile_warning(suffix, rows_total, window_total)
            if note:
                warnings.append(note)
            accounts_out.append(
                {
                    "suffix": suffix,
                    "label": LEDGER_LABELS.get(suffix, suffix),
                    "realized": str(rows_total),
                    "window_total": str(window_total) if window_total is not None else None,
                    "window_closing_trades": window_trades,
                    "window_rate": str(rate) if rate is not None else None,
                    "reconciled": note is None and window_total is not None,
                    "closes": closes,
                }
            )
    except Exception as exc:  # noqa: BLE001
        LOGGER.warning("pnl trades failed: %s", exc)
        warnings.append(str(exc))
    finally:
        try:
            client.close_session()
        except Exception:  # noqa: BLE001
            pass
    return _result(year, accounts_out, warnings)


def _result(year: int, accounts: list[dict[str, Any]], warnings: list[str]) -> dict[str, Any]:
    total = Decimal("0")
    for row in accounts:
        part = _decimal(row.get("realized"))
        if part is not None:
            total += part
    return {
        "year": year,
        "timezone": TIMEZONE,
        "total_realized": str(total),
        "accounts": accounts,
        "warnings": warnings,
    }
