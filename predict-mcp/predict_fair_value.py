"""Fair-value maths for BTC "price at 5 PM ET" prediction contracts.

Pure functions only (no network) so they are easy to test. `server.py` feeds them
hourly closes from a public candle feed.

Model: probability that BTC settles above / below / between strikes at the settle time.
Two estimates are blended 50/50:
  * normal  - lognormal with realised hourly volatility, zero drift
  * empirical - bootstrap of overlapping k-hour moves from the same candles (demeaned),
                which keeps the fat tails the normal model misses

This estimates odds; it does not predict direction. A contract is only worth buying
when its price is clearly below the model probability after fees.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta
from statistics import mean, pstdev
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")
MIN_EMPIRICAL_SAMPLES = 30
DEFAULT_MIN_EDGE = 0.05
DEFAULT_MAX_FRACTION = 0.02
KELLY_SCALE = 0.25


def next_settle_time(now: datetime, settle_date: str | None = None, hour_et: int = 17) -> datetime:
    """Next `hour_et`:00 America/New_York strictly after `now` (or on `settle_date`)."""
    now_et = now.astimezone(ET)
    if settle_date:
        day = datetime.strptime(settle_date, "%Y-%m-%d").date()
        return datetime(day.year, day.month, day.day, hour_et, 0, tzinfo=ET)
    candidate = now_et.replace(hour=hour_et, minute=0, second=0, microsecond=0)
    if candidate <= now_et:
        candidate += timedelta(days=1)
    return candidate


def log_returns(closes: list[float]) -> list[float]:
    return [math.log(b / a) for a, b in zip(closes, closes[1:]) if a > 0 and b > 0]


def normal_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


@dataclass(frozen=True)
class Model:
    spot: float
    hours: float
    sigma_hour: float
    sigma_horizon: float
    empirical_moves: tuple[float, ...]  # demeaned k-hour log moves

    def p_above_normal(self, strike: float) -> float:
        if strike <= 0:
            return 1.0
        if self.sigma_horizon <= 0:
            return 1.0 if self.spot > strike else 0.0
        mu = math.log(self.spot) - 0.5 * self.sigma_horizon**2
        z = (math.log(strike) - mu) / self.sigma_horizon
        return 1.0 - normal_cdf(z)

    def p_above_empirical(self, strike: float) -> float | None:
        if len(self.empirical_moves) < MIN_EMPIRICAL_SAMPLES or strike <= 0:
            return None
        need = math.log(strike / self.spot)
        return sum(1 for m in self.empirical_moves if m > need) / len(self.empirical_moves)

    def p_above(self, strike: float) -> tuple[float, float, float | None]:
        pn = self.p_above_normal(strike)
        pe = self.p_above_empirical(strike)
        blended = pn if pe is None else 0.5 * (pn + pe)
        return blended, pn, pe


def build_model(closes: list[float], hours: float, spot: float | None = None,
                vol_multiplier: float = 1.0) -> Model:
    """Hourly closes (oldest first) -> model for a horizon of `hours` hours."""
    if len(closes) < 24:
        raise ValueError("need at least 24 hourly closes")
    if hours <= 0:
        raise ValueError("settle time is not in the future")
    rets = log_returns(closes)
    sigma_hour = pstdev(rets) * max(vol_multiplier, 0.0)
    k = max(1, round(hours))
    moves: list[float] = []
    if len(rets) >= k + MIN_EMPIRICAL_SAMPLES:
        sums = [sum(rets[i:i + k]) for i in range(len(rets) - k + 1)]
        center = mean(sums)
        scale = max(vol_multiplier, 0.0)
        moves = [(s - center) * scale for s in sums]
    return Model(
        spot=float(spot if spot is not None else closes[-1]),
        hours=hours,
        sigma_hour=sigma_hour,
        sigma_horizon=sigma_hour * math.sqrt(hours),
        empirical_moves=tuple(moves),
    )


def contract_probability(model: Model, kind: str, strike: float | None = None,
                         low: float | None = None, high: float | None = None) -> dict:
    """P(Yes) for 'above', 'below' or 'between' (low < price <= high)."""
    kind = kind.lower().strip()
    if kind == "above":
        _require(strike, "strike")
        p, pn, pe = model.p_above(strike)
    elif kind == "below":
        _require(strike, "strike")
        pa, pan, pae = model.p_above(strike)
        p, pn, pe = 1 - pa, 1 - pan, None if pae is None else 1 - pae
    elif kind == "between":
        _require(low, "low")
        _require(high, "high")
        if high <= low:
            raise ValueError("high must be greater than low")
        la, lan, lae = model.p_above(low)
        ha, han, hae = model.p_above(high)
        p, pn = max(la - ha, 0.0), max(lan - han, 0.0)
        pe = None if lae is None or hae is None else max(lae - hae, 0.0)
    else:
        raise ValueError(f"unknown kind {kind!r}; use above, below or between")
    return {"p_yes": p, "p_normal": pn, "p_empirical": pe}


def _require(value: float | None, name: str) -> None:
    if value is None:
        raise ValueError(f"{name} is required")


def assess(p_yes: float, yes_price: float | None, no_price: float | None = None,
           fee: float = 0.0, min_edge: float = DEFAULT_MIN_EDGE,
           bankroll: float | None = None, max_fraction: float = DEFAULT_MAX_FRACTION) -> dict:
    """Compare model probability with market prices (dollars per $1 contract, 0..1)."""
    out: dict = {"fair_yes_cents": round(p_yes * 100, 1), "fair_no_cents": round((1 - p_yes) * 100, 1)}
    if yes_price is None:
        return out
    if not 0 < yes_price < 1:
        raise ValueError("yes price must be between 0 and 100 cents")
    n_price = no_price if no_price is not None else 1 - yes_price
    ev_yes = p_yes - yes_price - fee
    ev_no = (1 - p_yes) - n_price - fee
    if ev_yes >= ev_no and ev_yes >= min_edge:
        side, price, p_win, ev = "BUY_YES", yes_price, p_yes, ev_yes
    elif ev_no > ev_yes and ev_no >= min_edge:
        side, price, p_win, ev = "BUY_NO", n_price, 1 - p_yes, ev_no
    else:
        side, price, p_win, ev = "SKIP", None, None, max(ev_yes, ev_no)
    out.update(
        ev_yes_per_contract=round(ev_yes, 4),
        ev_no_per_contract=round(ev_no, 4),
        verdict=side,
        best_ev_per_contract=round(ev, 4),
    )
    if price is not None and price < 1:
        full_kelly = max((p_win - price - fee) / (1 - price), 0.0)
        fraction = min(full_kelly * KELLY_SCALE, max_fraction)
        out["kelly_quarter_fraction"] = round(fraction, 4)
        if bankroll is not None and bankroll > 0:
            stake = bankroll * fraction
            out["suggested_stake"] = round(stake, 2)
            out["suggested_contracts"] = int(stake // (price + fee)) if price + fee > 0 else 0
    return out
