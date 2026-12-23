"""Parse helpers for Robinhood MCP get_pnl_trade_history (ledger realized P&L)."""

from decimal import Decimal

from pnl_trades_service import (
    fetch_option_closes,
    in_year,
    parse_closes,
    reconcile_warning,
    sum_realized,
    tag_asset_types,
    window_rate,
)


def _page(rows: list[dict], cursor: str = "") -> dict:
    return {"data": {"trades": rows, "next_cursor": cursor}}


def test_parse_closes_drops_event_contracts_and_keeps_stock_and_option_rows() -> None:
    page, cursor = parse_closes(
        _page(
            [
                {"timestamp": "2026-11-27T14:36:01Z", "symbol": "NVDA", "side": "sell",
                 "quantity": "60", "price": "147.53", "realized_gain": "-490.2"},
                {"timestamp": "2026-11-23T00:09:58Z", "symbol": "", "side": "",
                 "quantity": "6944", "price": "0.49", "realized_gain": "-833.28"},
                # Option that expired worthless: named symbol, blank side.
                {"timestamp": "2026-09-04T20:00:00Z", "symbol": "MRVL", "side": "",
                 "quantity": "9", "price": "0", "realized_gain": "-9450"},
            ],
            "next",
        )
    )
    assert cursor == "next"
    assert [r["symbol"] for r in page] == ["NVDA", "MRVL"]
    assert sum_realized(page) == Decimal("-9940.2")
    assert page[1]["side"] == ""


def test_parse_closes_skips_rows_without_a_realized_figure() -> None:
    page, cursor = parse_closes(
        _page([{"timestamp": "2026-01-02T15:00:00Z", "symbol": "MU", "side": "sell", "realized_gain": None}])
    )
    assert page == []
    assert cursor == ""


def test_in_year_uses_chicago_calendar() -> None:
    # 2027-01-01 03:00 UTC is still New Year's Eve in Chicago.
    assert in_year("2027-01-01T03:00:00Z", 2026)
    assert not in_year("2027-01-01T03:00:00Z", 2027)
    assert not in_year("", 2026)
    assert not in_year("not-a-date", 2026)


def test_reconcile_warning_only_when_totals_differ() -> None:
    assert reconcile_warning("3370", Decimal("191814.01"), Decimal("191814.01")) is None
    assert reconcile_warning("3370", Decimal("191814.01"), None) is None
    assert "3370" in (reconcile_warning("3370", Decimal("100"), Decimal("200")) or "")


def _row(symbol: str, qty: str, price: str, realized: str, ts: str = "2026-11-27T14:36:01Z") -> dict:
    return {"timestamp": ts, "symbol": symbol, "side": "sell", "quantity": qty, "price": price, "realized": realized}


def test_tag_asset_types_separates_options_from_stock_with_the_same_ticker() -> None:
    stock = _row("ANT", "240", "104.2", "1119.99", "2026-12-01T04:17:25Z")
    option = _row("ANT", "3", "1190", "-510", "2026-11-30T19:14:17Z")
    closes = [stock, option]
    tag_asset_types(closes, [dict(option)])
    assert stock["asset_type"] == "stock"
    assert option["asset_type"] == "option"


def test_tag_asset_types_leaves_type_unknown_when_the_option_listing_failed() -> None:
    row = _row("MRVL", "10", "200", "5")
    tag_asset_types([row], None)
    assert row["asset_type"] is None


def test_tag_asset_types_counts_identical_rows_one_for_one() -> None:
    a = _row("NBIS", "1", "100", "10")
    b = dict(a)
    tag_asset_types([a, b], [dict(a)])
    assert [a["asset_type"], b["asset_type"]] == ["option", "stock"]


class _FakeClient:
    def __init__(self, pages: list) -> None:
        self.pages = pages
        self.calls: list[dict] = []

    def call_tool(self, name: str, args: dict) -> dict:
        self.calls.append(args)
        return self.pages.pop(0)


def test_fetch_option_closes_pages_with_an_option_only_cursor() -> None:
    opt = {"timestamp": "2026-09-21T14:41:11Z", "symbol": "HOOD", "side": "sell",
           "quantity": "1", "price": "570", "realized_gain": "215"}
    client = _FakeClient([_page([opt], "more"), _page([opt], "")])
    rows = fetch_option_closes(client, "799863550", "ytd", lambda p: p)
    assert rows is not None and len(rows) == 2
    assert client.calls[0]["cursor"].startswith("asset_type=option&last_closed_at=")
    assert client.calls[1]["cursor"] == "more"


def test_fetch_option_closes_returns_none_instead_of_raising() -> None:
    class Boom:
        def call_tool(self, name: str, args: dict) -> dict:
            raise RuntimeError("refused")

    assert fetch_option_closes(Boom(), "799863550", "ytd", lambda p: p) is None
    assert fetch_option_closes(_FakeClient([{"error": "bad cursor"}]), "1", "ytd", lambda p: p) is None


def test_window_rate_reads_robinhoods_realized_return() -> None:
    payload = {"data": {"total_returns": "196509.53", "total_rate_of_return": "0.0078853355777021"}}
    assert window_rate(payload) == Decimal("0.0078853355777021")
    assert window_rate({"data": {"total_returns": "0"}}) is None
    assert window_rate(None) is None
