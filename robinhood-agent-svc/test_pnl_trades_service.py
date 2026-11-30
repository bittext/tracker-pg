"""Parse helpers for Robinhood MCP get_pnl_trade_history (ledger realized P&L)."""

from decimal import Decimal

from pnl_trades_service import in_year, parse_closes, reconcile_warning, sum_realized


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
