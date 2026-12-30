from decimal import Decimal

from ytd_check_service import (
    parse_option_marks,
    parse_option_positions,
    parse_portfolio,
    parse_positions,
    parse_recent_closes,
)


def test_parse_portfolio_reads_buying_power_object() -> None:
    parsed = parse_portfolio(
        {
            "data": {
                "total_value": "275906.60",
                "equity_value": "475866.55",
                "cash": "-199959.95",
                "buying_power": {"buying_power": "40.05"},
            }
        }
    )
    assert parsed["account_value"] == "275906.60"
    assert parsed["cash"] == "-199959.95"
    assert parsed["buying_power"] == "40.05"


def test_parse_positions_keeps_symbol_and_cost() -> None:
    rows = parse_positions(
        {"data": {"positions": [{"symbol": "mrna", "quantity": "2323", "average_buy_price": "191.13"}]}}
    )
    assert rows == [{"symbol": "MRNA", "quantity": "2323", "average_buy_price": "191.13"}]


def test_parse_recent_closes_limits_and_maps_gain() -> None:
    rows = parse_recent_closes(
        {
            "data": {
                "trades": [
                    {
                        "timestamp": "2026-09-30T04:31:48Z",
                        "symbol": "HOOD",
                        "side": "sell",
                        "quantity": "982",
                        "price": "119.08",
                        "realized_gain": "1330.89",
                    }
                ]
            }
        }
    )
    assert rows[0]["symbol"] == "HOOD"
    assert Decimal(rows[0]["realized"]) == Decimal("1330.89")


def test_option_positions_carry_cost_and_open_mark() -> None:
    payload = {
        "data": {
            "positions": [
                {
                    "option_id": "abc",
                    "chain_symbol": "mrna",
                    "type": "call",
                    "strike_price": "240.0000",
                    "expiration_date": "2027-02-19",
                    "quantity": "5.0000",
                    "average_price": "3915.0000",
                },
                {"option_id": "closed", "chain_symbol": "MRVL", "quantity": "0"},
            ]
        }
    }
    marks = parse_option_marks({"data": {"results": [{"quote": {"instrument_id": "abc", "mark_price": "38.73"}}]}})
    rows = parse_option_positions(payload, marks)
    assert len(rows) == 1
    assert rows[0]["symbol"] == "MRNA $240 call 2027-02-19"
    assert rows[0]["quantity"] == "5.0000"
    assert Decimal(rows[0]["average_buy_price"]) == Decimal("39.15")
    assert Decimal(rows[0]["cost"]) == Decimal("19575.00")
    assert Decimal(rows[0]["unrealized"]) == Decimal("-210.00")


def test_option_without_a_price_has_no_open_mark() -> None:
    rows = parse_option_positions(
        {"data": {"positions": [{"chain_symbol": "MRNA", "quantity": "1", "average_price": "35.75"}]}}
    )
    assert Decimal(rows[0]["cost"]) == Decimal("3575.00")
    assert rows[0]["unrealized"] is None
