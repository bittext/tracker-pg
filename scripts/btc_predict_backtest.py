#!/usr/bin/env python3
"""Backtest Robinhood/Kalshi BTC prediction contracts.

Products:
  15m    KXBTC15M  "BTC up in this 15 minutes?" (strike = price at the open)
  1h     KXBTCD    hourly "BTC above $K at the top of the hour?" (every hour except 5 PM ET)
  5pm    KXBTCD    the 5 PM ET daily close of the same series

Each trade buys one side at the quoted ask at a fixed decision time and holds to settlement.
Fees: Robinhood 1 cent + Kalshi exchange 1 cent per contract.
Spot is Coinbase BTC-USD one-minute candles (settlement uses the CF Benchmarks BRTI 60-second average).

Usage:
  python3 scripts/btc_predict_backtest.py --days 45 --out /tmp/btc_backtest.json
"""
from __future__ import annotations

import argparse
import json
import math
import os
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

KALSHI = "https://api.elections.kalshi.com/trade-api/v2"
COINBASE = "https://api.exchange.coinbase.com/products/BTC-USD/candles"
ET = ZoneInfo("America/New_York")
CACHE = os.path.expanduser("~/.cache/btc-predict-backtest")
FEE = 0.02
STAKE = 100.0

DECISIONS = {
    "15m": [13, 10, 7, 4, 2],
    "1h": [45, 30, 15, 5],
    "5pm": [480, 240, 120, 60, 30, 15],
}


def get_json(url: str, retries: int = 5):
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "tracker-pg/btc-backtest", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.load(resp)
        except Exception as ex:  # noqa: BLE001
            if attempt == retries - 1:
                raise
            wait = 1.5 * (attempt + 1)
            if "429" in str(ex):
                wait = 4 * (attempt + 1)
            time.sleep(wait)


def cached(name: str, fn):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if os.path.exists(path):
        with open(path) as fh:
            return json.load(fh)
    data = fn()
    if data:
        with open(path, "w") as fh:
            json.dump(data, fh)
    return data


def ts(iso: str) -> int:
    return int(datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp())


# ---------- data ----------

def coinbase_minutes(start: int, end: int) -> dict[int, float]:
    """Close price keyed by minute END timestamp."""
    out: dict[int, float] = {}
    day = start - start % 86400
    while day < end:
        def fetch(day=day):
            rows = []
            t = day
            stop = min(day + 86400, int(time.time()) - 60)
            while t < stop:
                nxt = min(t + 300 * 60, stop)
                q = urllib.parse.urlencode({
                    "granularity": 60,
                    "start": datetime.fromtimestamp(t, timezone.utc).isoformat(),
                    "end": datetime.fromtimestamp(nxt, timezone.utc).isoformat(),
                })
                rows.extend(get_json(f"{COINBASE}?{q}") or [])
                time.sleep(0.15)
                t = nxt
            return rows
        name = f"cb_{day}.json" if day + 86400 < time.time() - 3600 else None
        rows = cached(name, fetch) if name else fetch()
        for r in rows:
            out[int(r[0]) + 60] = float(r[4])
        day += 86400
    return out


def list_markets(series: str, min_close: int, max_close: int, tag: str):
    def fetch():
        rows, cursor = [], ""
        while True:
            q = {"series_ticker": series, "status": "settled", "limit": 1000,
                 "min_close_ts": min_close, "max_close_ts": max_close}
            if cursor:
                q["cursor"] = cursor
            d = get_json(f"{KALSHI}/markets?{urllib.parse.urlencode(q)}")
            for m in d.get("markets", []):
                rows.append({k: m.get(k) for k in (
                    "ticker", "event_ticker", "open_time", "close_time", "floor_strike",
                    "strike_type", "result", "expiration_value", "volume_fp")})
            cursor = d.get("cursor") or ""
            time.sleep(0.08)
            if not cursor or not d.get("markets"):
                return rows
    return cached(f"markets_{series}_{tag}.json", fetch)


def candles(tickers: list[str], start: int, end: int, tag: str) -> dict[str, dict[int, tuple]]:
    """Per ticker: minute-end ts -> (yes_bid, yes_ask)."""
    def fetch():
        q = urllib.parse.urlencode({"market_tickers": ",".join(tickers), "start_ts": start,
                                    "end_ts": end, "period_interval": 1})
        try:
            d = get_json(f"{KALSHI}/markets/candlesticks?{q}", retries=2)
        except Exception as ex:  # noqa: BLE001
            if len(tickers) > 1:
                half = len(tickers) // 2
                merged = {}
                for part, suffix in ((tickers[:half], "a"), (tickers[half:], "b")):
                    merged.update({t: {str(k): v for k, v in rows.items()}
                                   for t, rows in candles(part, start, end, f"{tag}{suffix}").items()})
                return merged
            print(f"  candles failed for {tickers[0]}: {ex}")
            return {}
        time.sleep(0.06)
        out = {}
        for m in d.get("markets", []):
            rows = {}
            for c in m.get("candlesticks", []):
                bid = (c.get("yes_bid") or {}).get("close_dollars")
                ask = (c.get("yes_ask") or {}).get("close_dollars")
                if bid is None or ask is None:
                    continue
                rows[str(c["end_period_ts"])] = (float(bid), float(ask))
            out[m["market_ticker"]] = rows
        return out
    raw = cached(f"cs_{tag}.json", fetch)
    return {t: {int(k): tuple(v) for k, v in rows.items()} for t, rows in raw.items()}


def quote_at(rows: dict[int, tuple], t: int, lookback: int = 180):
    for back in range(0, lookback + 1, 60):
        q = rows.get(t - back)
        if q:
            return q
    return None


# ---------- model ----------

def norm_cdf(x: float) -> float:
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def sigma_per_min(spot: dict[int, float], t: int, window: int = 60) -> float | None:
    rets = []
    for i in range(window):
        a, b = spot.get(t - 60 * (i + 1)), spot.get(t - 60 * i)
        if a and b:
            rets.append(math.log(b / a))
    if len(rets) < window * 0.7:
        return None
    mean = sum(rets) / len(rets)
    var = sum((r - mean) ** 2 for r in rets) / max(1, len(rets) - 1)
    return math.sqrt(var)


def prob_above(s: float, k: float, sig: float, minutes: float, mult: float) -> float:
    if minutes <= 0:
        return 1.0 if s > k else 0.0
    sd = sig * mult * math.sqrt(minutes)
    if sd <= 0:
        return 1.0 if s > k else 0.0
    return norm_cdf(math.log(s / k) / sd)


# ---------- observations ----------

def build_observations(days: int):
    now = int(time.time())
    end = now - now % 86400
    start = end - days * 86400
    tag = f"{start}_{end}"
    print(f"window {datetime.fromtimestamp(start, ET)} -> {datetime.fromtimestamp(end, ET)}")

    spot = coinbase_minutes(start - 6 * 3600 - 86400, end)
    print(f"coinbase minutes: {len(spot)}")

    obs = []

    # 15 minute
    m15 = [m for m in list_markets("KXBTC15M", start, end, tag) if m.get("result") in ("yes", "no")]
    print(f"KXBTC15M markets: {len(m15)}")
    m15.sort(key=lambda m: m["open_time"])
    for i in range(0, len(m15), 24):
        if i % 480 == 0:
            print(f"  15m candles {i}/{len(m15)}")
        chunk = m15[i:i + 24]
        s = min(ts(m["open_time"]) for m in chunk)
        e = max(ts(m["close_time"]) for m in chunk)
        cs = candles([m["ticker"] for m in chunk], s, e, f"15m_{chunk[0]['ticker']}")
        for m in chunk:
            o, c = ts(m["open_time"]), ts(m["close_time"])
            k = float(m["floor_strike"])
            for left in DECISIONS["15m"]:
                t = c - left * 60
                q = quote_at(cs.get(m["ticker"], {}), t)
                if not q or t not in spot:
                    continue
                obs.append({
                    "product": "15m", "event": m["ticker"], "ticker": m["ticker"], "t": t, "left": left,
                    "elapsed": (t - o) // 60, "spot": spot[t], "strike": k, "bid": q[0], "ask": q[1],
                    "yes": m["result"] == "yes", "open_spot": spot.get(o),
                    "move5": (spot.get(o + 300) - k) if spot.get(o + 300) else None,
                })

    # hourly and 5 PM ET
    md = [m for m in list_markets("KXBTCD", start, end, tag) if m.get("result") in ("yes", "no")]
    print(f"KXBTCD markets: {len(md)}")
    by_event = defaultdict(list)
    for m in md:
        by_event[m["event_ticker"]].append(m)
    for n_ev, (ev, ms) in enumerate(sorted(by_event.items())):
        if n_ev % 100 == 0:
            print(f"  KXBTCD candles {n_ev}/{len(by_event)}")
        c = ts(ms[0]["close_time"])
        hour_et = datetime.fromtimestamp(c, ET).hour
        product = "5pm" if hour_et == 17 else "1h"
        lefts = DECISIONS[product]
        first_t = c - max(lefts) * 60
        if first_t not in spot:
            continue
        ref = spot[first_t]
        near = sorted(ms, key=lambda m: abs(float(m["floor_strike"]) - ref))[:12]
        cs = candles([m["ticker"] for m in near], first_t - 240, c, f"d_{ev}")
        for m in near:
            k = float(m["floor_strike"])
            for left in lefts:
                t = c - left * 60
                q = quote_at(cs.get(m["ticker"], {}), t)
                if not q or t not in spot:
                    continue
                obs.append({
                    "product": product, "event": ev, "ticker": m["ticker"], "t": t, "left": left,
                    "spot": spot[t], "strike": k, "bid": q[0], "ask": q[1], "yes": m["result"] == "yes",
                })
    print(f"observations: {len(obs)}")
    return obs, spot, start, end


# ---------- strategies ----------

def sides(o):
    """(side, price, wins) for YES and NO at the ask."""
    yes_ask = o["ask"]
    no_ask = round(1 - o["bid"], 4)
    return [("YES", yes_ask, o["yes"]), ("NO", no_ask, not o["yes"])]


def trade(o, side, price, wins, p_model=None):
    contracts = STAKE / price
    gross = contracts * ((1.0 if wins else 0.0) - price)
    pnl = gross - contracts * FEE
    return {"product": o["product"], "event": o["event"], "t": o["t"], "left": o["left"], "side": side,
            "price": price, "win": wins, "pnl": pnl, "gross": gross, "stake": STAKE, "p": p_model}


def bid_sides(o):
    """(side, price, wins) if a resting limit at each side's bid were filled."""
    return [("YES", o["bid"], o["yes"]), ("NO", round(1 - o["ask"], 4), not o["yes"])]


def pick_per_event(cands, key):
    best = {}
    for o, tr in cands:
        k = (o["event"], o["left"])
        if k not in best or key(tr) > key(best[k]):
            best[k] = tr
    return list(best.values())


def run_strategies(obs, spot, mult):
    out = defaultdict(list)
    for o in obs:
        sig = sigma_per_min(spot, o["t"])
        o["p"] = prob_above(o["spot"], o["strike"], sig, o["left"], mult) if sig else None

    groups = defaultdict(list)
    for o in obs:
        groups[o["product"]].append(o)

    for product, rows in groups.items():
        for thr in (0.03, 0.05, 0.08, 0.12):
            cands = []
            for o in rows:
                if o["p"] is None:
                    continue
                for side, price, wins in sides(o):
                    if not (0.05 <= price <= 0.95):
                        continue
                    pm = o["p"] if side == "YES" else 1 - o["p"]
                    edge = pm - price - FEE
                    if edge >= thr:
                        tr = trade(o, side, price, wins, pm)
                        tr["edge"] = edge
                        cands.append((o, tr))
            out[(product, f"Model edge ≥ {int(thr*100)}¢")] += pick_per_event(cands, lambda tr: tr["edge"])

        for name, lo, hi in (("Favorite 85–95¢", 0.85, 0.95), ("Longshot 5–15¢", 0.05, 0.15),
                             ("Coin flip 40–60¢ YES", 0.40, 0.60)):
            cands = []
            for o in rows:
                for side, price, wins in sides(o):
                    if name.startswith("Coin") and side != "YES":
                        continue
                    if lo <= price <= hi:
                        cands.append((o, trade(o, side, price, wins)))
            mid = (lo + hi) / 2
            out[(product, name)] += pick_per_event(cands, lambda tr, mid=mid: -abs(tr["price"] - mid))

        for lo, hi in ((0.70, 0.80), (0.80, 0.85), (0.85, 0.90), (0.90, 0.95), (0.95, 0.98)):
            label = f"{int(lo*100)}–{int(hi*100)}¢"
            ask_c, agree_c, bid_c = [], [], []
            for o in rows:
                for side, price, wins in sides(o):
                    if lo <= price < hi:
                        tr = trade(o, side, price, wins)
                        ask_c.append((o, tr))
                        if o["p"] is not None:
                            pm = o["p"] if side == "YES" else 1 - o["p"]
                            if pm >= price + 0.03:
                                agree_c.append((o, tr))
                for side, price, wins in bid_sides(o):
                    if lo <= price < hi:
                        bid_c.append((o, trade(o, side, price, wins)))
            mid = (lo + hi) / 2
            near = lambda tr, mid=mid: -abs(tr["price"] - mid)
            out[(product, f"Band {label} at ask")] += pick_per_event(ask_c, near)
            out[(product, f"Band {label} at ask, model agrees")] += pick_per_event(agree_c, near)
            out[(product, f"Band {label} limit at bid (if filled)")] += pick_per_event(bid_c, near)

    # Earlier one-day rule for 15m: rise of $30+ in first 5 minutes, buy NO at 40–70¢, decided at minute 5.
    for o in groups.get("15m", []):
        if o["elapsed"] != 5 or o["move5"] is None:
            continue
        no_ask = round(1 - o["bid"], 4)
        if o["move5"] >= 30 and 0.40 <= no_ask <= 0.70:
            out[("15m", "Fade $30 rise, NO 40–70¢")].append(trade(o, "NO", no_ask, not o["yes"]))
        if o["move5"] >= 30 and 0.30 <= o["ask"] <= 0.60:
            out[("15m", "Follow $30 rise, YES 30–60¢")].append(trade(o, "YES", o["ask"], o["yes"]))
    return out


def summarize(trades, split_t):
    def stats(rows):
        if not rows:
            return None
        rows = sorted(rows, key=lambda r: r["t"])
        pnl = sum(r["pnl"] for r in rows)
        stake = sum(r["stake"] for r in rows)
        eq, peak, dd = 0.0, 0.0, 0.0
        for r in rows:
            eq += r["pnl"]
            peak = max(peak, eq)
            dd = min(dd, eq - peak)
        days = defaultdict(float)
        for r in rows:
            days[datetime.fromtimestamp(r["t"], ET).date().isoformat()] += r["pnl"]
        return {
            "n": len(rows), "win": sum(r["win"] for r in rows) / len(rows),
            "avg_price": sum(r["price"] for r in rows) / len(rows),
            "pnl": pnl, "roi": pnl / stake, "max_dd": dd,
            "gross_roi": sum(r["gross"] for r in rows) / stake,
            "up_days": sum(1 for v in days.values() if v > 0), "days": len(days),
        }
    train = [r for r in trades if r["t"] < split_t]
    test = [r for r in trades if r["t"] >= split_t]
    return {"all": stats(trades), "train": stats(train), "test": stats(test)}


def calibration(obs):
    buckets = defaultdict(lambda: [0, 0, 0.0])
    for o in obs:
        mid = (o["bid"] + o["ask"]) / 2
        if not (0.02 <= mid <= 0.98):
            continue
        b = min(9, int(mid * 10))
        buckets[(o["product"], b)][0] += 1
        buckets[(o["product"], b)][1] += o["yes"]
        buckets[(o["product"], b)][2] += mid
    return {f"{p}|{b}": {"n": v[0], "yes_rate": v[1] / v[0], "avg_mid": v[2] / v[0]} for (p, b), v in buckets.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=45)
    ap.add_argument("--out", default="/tmp/btc_backtest.json")
    args = ap.parse_args()

    obs, spot, start, end = build_observations(args.days)
    split_t = start + int((end - start) * 0.6)

    # Pick the volatility multiplier on the first 60% only (log loss of the model vs outcomes).
    best_mult, best_ll = 1.0, float("inf")
    for mult in (0.8, 1.0, 1.2, 1.4, 1.7, 2.0):
        ll, n = 0.0, 0
        for o in obs:
            if o["t"] >= split_t:
                continue
            sig = sigma_per_min(spot, o["t"])
            if not sig:
                continue
            p = min(max(prob_above(o["spot"], o["strike"], sig, o["left"], mult), 1e-4), 1 - 1e-4)
            ll -= math.log(p if o["yes"] else 1 - p)
            n += 1
        if n and ll / n < best_ll:
            best_mult, best_ll = mult, ll / n
    print(f"vol multiplier chosen on training days: {best_mult}")

    results = run_strategies(obs, spot, best_mult)
    report = {
        "window": [start, end], "split": split_t, "vol_mult": best_mult, "fee_per_contract": FEE, "stake": STAKE,
        "observations": len(obs), "strategies": [], "by_left": [], "calibration": calibration(obs),
    }
    for (product, name), trades in sorted(results.items()):
        s = summarize(trades, split_t)
        report["strategies"].append({"product": product, "name": name, **s})
        by_left = defaultdict(list)
        for tr in trades:
            by_left[tr["left"]].append(tr)
        for left, rows in sorted(by_left.items()):
            report["by_left"].append({"product": product, "name": name, "left": left, **summarize(rows, split_t)})

    with open(args.out, "w") as fh:
        json.dump(report, fh, indent=1, default=str)
    print(f"wrote {args.out}")
    for r in report["strategies"]:
        a, te = r["all"], r["test"]
        if not a:
            continue
        print(f"{r['product']:4} {r['name']:42} n={a['n']:5} win={a['win']:.0%} px={a['avg_price']:.2f} "
              f"gross={a['gross_roi']:+.1%} net={a['roi']:+.1%} pnl=${a['pnl']:9,.0f} "
              f"| test n={te['n'] if te else 0} net={(te['roi'] if te else 0):+.1%} "
              f"days up {a['up_days']}/{a['days']}")


if __name__ == "__main__":
    main()
