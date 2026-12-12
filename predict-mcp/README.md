# predict-mcp

Local MCP server (stdio, Python stdlib only) with one tool, `btc_predict_fair_value`.

Prices BTC "price at 5 PM ET" contracts (`above`, `below`, `between`) from recent hourly
volatility (Coinbase public candles), compares with the market price you pass in, and
returns edge, `BUY_YES` / `BUY_NO` / `SKIP`, and a quarter-Kelly stake capped at 2% of bankroll.

Read-only. Robinhood's hosted MCP has no Predict order tool, so place trades in the app.
Output is odds from volatility, not a forecast of direction.

## Use in Cursor

`.cursor/mcp.json` in this repo already registers it (server name `tracker-predict`).
Reload MCP servers in Cursor, then ask e.g.:

> price above 48,000 at 30c and below 46,500 at 15c, bankroll 500

## Arguments

| Field | Meaning |
|-------|---------|
| `contracts[]` | `kind`, `strike` or `low`/`high`, optional `yes_price_cents` / `no_price_cents` |
| `settle_date`, `settle_hour_et` | Default: next 5 PM ET |
| `fee_cents_per_contract` | Subtracted from edge (default 0) |
| `min_edge_cents` | Below this the verdict is `SKIP` (default 5) |
| `bankroll`, `max_fraction` | Stake sizing (cap default 0.02) |
| `vol_multiplier`, `spot_override` | Stress the model / run offline |

## Test

```bash
cd predict-mcp && python3 -m unittest -v
```
