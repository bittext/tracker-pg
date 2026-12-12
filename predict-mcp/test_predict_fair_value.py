import json
import math
import random
import subprocess
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

from predict_fair_value import (
    assess,
    build_model,
    contract_probability,
    next_settle_time,
)
import server

HERE = Path(__file__).parent


def synthetic_closes(n=300, sigma=0.004, seed=7, start=47000.0):
    rng = random.Random(seed)
    price, out = start, []
    for _ in range(n):
        price *= math.exp(rng.gauss(0, sigma))
        out.append(price)
    return out


class SettleTimeTest(unittest.TestCase):
    def test_next_5pm_et_rolls_to_next_day_after_5pm(self):
        now = datetime(2026, 12, 12, 4, 0, tzinfo=timezone.utc)  # Fri 11 PM ET
        settle = next_settle_time(now)
        self.assertEqual((settle.month, settle.day, settle.hour), (12, 12, 17))
        self.assertEqual(settle.utcoffset().total_seconds(), -5 * 3600)  # EST

    def test_before_5pm_same_day(self):
        now = datetime(2026, 12, 12, 15, 0, tzinfo=timezone.utc)  # 10 AM ET
        self.assertEqual(next_settle_time(now).day, 12)

    def test_settle_date_override(self):
        now = datetime(2026, 12, 12, 4, 0, tzinfo=timezone.utc)
        self.assertEqual(next_settle_time(now, "2026-12-14").day, 14)


class ProbabilityTest(unittest.TestCase):
    def setUp(self):
        self.closes = synthetic_closes()
        self.model = build_model(self.closes, hours=18, spot=self.closes[-1])

    def test_spot_strike_is_near_coin_flip(self):
        p = contract_probability(self.model, "above", strike=self.model.spot)["p_yes"]
        self.assertAlmostEqual(p, 0.5, delta=0.08)

    def test_above_and_below_sum_to_one(self):
        k = self.model.spot * 1.01
        a = contract_probability(self.model, "above", strike=k)["p_yes"]
        b = contract_probability(self.model, "below", strike=k)["p_yes"]
        self.assertAlmostEqual(a + b, 1.0, places=9)

    def test_monotonic_in_strike(self):
        s = self.model.spot
        ps = [contract_probability(self.model, "above", strike=s * m)["p_yes"] for m in (0.97, 1.0, 1.03)]
        self.assertGreater(ps[0], ps[1])
        self.assertGreater(ps[1], ps[2])

    def test_between_matches_difference(self):
        s = self.model.spot
        lo, hi = s * 0.99, s * 1.01
        btw = contract_probability(self.model, "between", low=lo, high=hi)["p_yes"]
        diff = (contract_probability(self.model, "above", strike=lo)["p_yes"]
                - contract_probability(self.model, "above", strike=hi)["p_yes"])
        self.assertAlmostEqual(btw, diff, places=9)

    def test_bad_inputs(self):
        with self.assertRaises(ValueError):
            contract_probability(self.model, "above")
        with self.assertRaises(ValueError):
            contract_probability(self.model, "between", low=10, high=5)
        with self.assertRaises(ValueError):
            build_model(self.closes[:5], hours=10)


class AssessTest(unittest.TestCase):
    def test_buy_yes_when_cheap(self):
        r = assess(0.45, 0.30, bankroll=1000)
        self.assertEqual(r["verdict"], "BUY_YES")
        self.assertLessEqual(r["suggested_stake"], 20.0)  # 2% cap

    def test_buy_no_when_yes_rich(self):
        self.assertEqual(assess(0.20, 0.35)["verdict"], "BUY_NO")

    def test_skip_inside_edge_and_fees(self):
        self.assertEqual(assess(0.50, 0.48)["verdict"], "SKIP")
        self.assertEqual(assess(0.50, 0.44, fee=0.02)["verdict"], "SKIP")

    def test_no_price_means_fair_only(self):
        self.assertNotIn("verdict", assess(0.5, None))


class ToolTest(unittest.TestCase):
    def test_run_tool_offline(self):
        now = datetime(2026, 12, 12, 4, 0, tzinfo=timezone.utc)
        out = server.run_tool(
            {"contracts": [{"kind": "above", "strike": 48000, "yes_price_cents": 20}],
             "spot_override": 47419, "bankroll": 500},
            now=now, closes=synthetic_closes())
        self.assertAlmostEqual(out["hours_to_settle"], 18.0, places=1)
        self.assertIn(out["contracts"][0]["verdict"], {"BUY_YES", "BUY_NO", "SKIP"})

    def test_stdio_protocol(self):
        reqs = [
            {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-03-26"}},
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
            {"jsonrpc": "2.0", "id": 3, "method": "tools/call",
             "params": {"name": "btc_predict_fair_value", "arguments": {"contracts": []}}},
        ]
        proc = subprocess.run([sys.executable, str(HERE / "server.py")], cwd=HERE,
                              input="\n".join(json.dumps(r) for r in reqs) + "\n",
                              capture_output=True, text=True, timeout=30)
        lines = [json.loads(x) for x in proc.stdout.splitlines()]
        self.assertEqual([m["id"] for m in lines], [1, 2, 3])
        self.assertEqual(lines[0]["result"]["protocolVersion"], "2025-03-26")
        self.assertEqual(lines[1]["result"]["tools"][0]["name"], "btc_predict_fair_value")
        self.assertTrue(lines[2]["result"]["isError"])


if __name__ == "__main__":
    unittest.main()
