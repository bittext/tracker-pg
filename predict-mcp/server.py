#!/usr/bin/env python3
"""Local MCP server (stdio, no dependencies) with one tool: btc_predict_fair_value.

Prices Robinhood-style "BTC price at 5 PM ET" contracts (above / below / between) and,
when you give the market price, returns the edge, which side to buy and a capped stake.
It is read-only: it never places orders (Robinhood's MCP has no Predict order tool).

Run:  python3 server.py        (speaks newline-delimited JSON-RPC on stdin/stdout)
"""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone
from typing import Any

from predict_fair_value import (
    DEFAULT_MAX_FRACTION,
    DEFAULT_MIN_EDGE,
    ET,
    assess,
    build_model,
    contract_probability,
    next_settle_time,
)

SERVER_INFO = {"name": "tracker-predict-tools", "version": "1.0.0"}
TOOL_NAME = "btc_predict_fair_value"
CANDLES_URL = "https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600"
TICKER_URL = "https://api.exchange.coinbase.com/products/BTC-USD/ticker"

TOOL = {
    "name": TOOL_NAME,
    "description": (
        "Fair value for BTC 'price at 5 PM ET' prediction contracts. Pass contracts "
        "(above/below/between + optional market yes price in cents) and get the model "
        "probability, edge after fees, BUY_YES / BUY_NO / SKIP and a quarter-Kelly stake. "
        "Estimates odds from recent volatility; it does not predict direction and never "
        "places orders."
    ),
    "inputSchema": {
        "type": "object",
        "properties": {
            "contracts": {
                "type": "array",
                "description": "Contracts to price.",
                "items": {
                    "type": "object",
                    "properties": {
                        "kind": {"type": "string", "enum": ["above", "below", "between"]},
                        "strike": {"type": "number", "description": "For above/below."},
                        "low": {"type": "number", "description": "For between (exclusive)."},
                        "high": {"type": "number", "description": "For between (inclusive)."},
                        "yes_price_cents": {"type": "number", "description": "Market price of Yes, 1-99."},
                        "no_price_cents": {"type": "number", "description": "Market price of No; defaults to 100 - yes."},
                    },
                    "required": ["kind"],
                },
            },
            "settle_date": {"type": "string", "description": "YYYY-MM-DD settle day (5 PM ET). Default: next 5 PM ET."},
            "settle_hour_et": {"type": "integer", "description": "Settle hour in ET, default 17."},
            "fee_cents_per_contract": {"type": "number", "description": "Round-trip fee per contract, default 0."},
            "min_edge_cents": {"type": "number", "description": f"Minimum edge to act, default {DEFAULT_MIN_EDGE * 100:g}."},
            "bankroll": {"type": "number", "description": "Account size in dollars for stake sizing."},
            "max_fraction": {"type": "number", "description": f"Cap per contract as share of bankroll, default {DEFAULT_MAX_FRACTION}."},
            "vol_multiplier": {"type": "number", "description": "Scale volatility (1.0 = recent realised)."},
            "spot_override": {"type": "number", "description": "Use this spot instead of the live ticker."},
        },
        "required": ["contracts"],
    },
}


def _get_json(url: str) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": "tracker-predict-mcp/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:  # noqa: S310 - fixed https URLs
        return json.load(resp)


def fetch_closes() -> list[float]:
    rows = _get_json(CANDLES_URL)  # [time, low, high, open, close, volume], newest first
    rows = sorted(rows, key=lambda r: r[0])
    return [float(r[4]) for r in rows]


def fetch_spot() -> float:
    return float(_get_json(TICKER_URL)["price"])


def run_tool(args: dict[str, Any], now: datetime | None = None,
             closes: list[float] | None = None) -> dict[str, Any]:
    contracts = args.get("contracts")
    if not isinstance(contracts, list) or not contracts:
        raise ValueError("contracts must be a non-empty list")
    now = now or datetime.now(timezone.utc)
    settle = next_settle_time(now, args.get("settle_date"), int(args.get("settle_hour_et", 17)))
    hours = (settle - now).total_seconds() / 3600.0
    live = closes is None
    closes = fetch_closes() if live else closes
    spot = args.get("spot_override")
    if spot is not None:
        spot = float(spot)
    elif live:
        spot = fetch_spot()
    model = build_model(closes, hours, spot=spot, vol_multiplier=float(args.get("vol_multiplier", 1.0)))

    fee = float(args.get("fee_cents_per_contract", 0)) / 100
    min_edge = float(args.get("min_edge_cents", DEFAULT_MIN_EDGE * 100)) / 100
    bankroll = args.get("bankroll")
    max_fraction = float(args.get("max_fraction", DEFAULT_MAX_FRACTION))

    results = []
    for c in contracts:
        prob = contract_probability(model, c["kind"], c.get("strike"), c.get("low"), c.get("high"))
        yes = c.get("yes_price_cents")
        no = c.get("no_price_cents")
        row = {k: c[k] for k in ("kind", "strike", "low", "high") if k in c}
        row["p_yes"] = round(prob["p_yes"], 4)
        row["p_normal"] = round(prob["p_normal"], 4)
        row["p_empirical"] = None if prob["p_empirical"] is None else round(prob["p_empirical"], 4)
        row.update(assess(
            prob["p_yes"],
            None if yes is None else float(yes) / 100,
            None if no is None else float(no) / 100,
            fee=fee, min_edge=min_edge,
            bankroll=None if bankroll is None else float(bankroll),
            max_fraction=max_fraction,
        ))
        results.append(row)

    return {
        "spot": round(model.spot, 2),
        "settle_time_et": settle.astimezone(ET).isoformat(),
        "hours_to_settle": round(hours, 2),
        "sigma_hour_pct": round(model.sigma_hour * 100, 3),
        "one_sigma_move_usd": round(model.spot * model.sigma_horizon, 0),
        "samples_empirical": len(model.empirical_moves),
        "contracts": results,
        "note": "Odds from recent volatility, not a forecast. Skip anything inside the min edge.",
    }


def _reply(msg_id: Any, result: Any = None, error: dict | None = None) -> None:
    body: dict[str, Any] = {"jsonrpc": "2.0", "id": msg_id}
    if error is not None:
        body["error"] = error
    else:
        body["result"] = result
    sys.stdout.write(json.dumps(body, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def handle(msg: dict[str, Any]) -> None:
    method = msg.get("method")
    msg_id = msg.get("id")
    if msg_id is None:  # notification (e.g. notifications/initialized)
        return
    if method == "initialize":
        version = (msg.get("params") or {}).get("protocolVersion") or "2024-11-05"
        _reply(msg_id, {
            "protocolVersion": version,
            "capabilities": {"tools": {}},
            "serverInfo": SERVER_INFO,
        })
    elif method == "ping":
        _reply(msg_id, {})
    elif method == "tools/list":
        _reply(msg_id, {"tools": [TOOL]})
    elif method == "tools/call":
        params = msg.get("params") or {}
        if params.get("name") != TOOL_NAME:
            _reply(msg_id, error={"code": -32602, "message": f"unknown tool {params.get('name')!r}"})
            return
        try:
            payload = run_tool(params.get("arguments") or {})
            _reply(msg_id, {"content": [{"type": "text", "text": json.dumps(payload, indent=2)}]})
        except Exception as exc:  # noqa: BLE001 - surface as tool error, keep server alive
            _reply(msg_id, {"isError": True, "content": [{"type": "text", "text": f"{type(exc).__name__}: {exc}"}]})
    else:
        _reply(msg_id, error={"code": -32601, "message": f"method not found: {method}"})


def main() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            handle(json.loads(line))
        except json.JSONDecodeError:
            _reply(None, error={"code": -32700, "message": "parse error"})


if __name__ == "__main__":
    main()
