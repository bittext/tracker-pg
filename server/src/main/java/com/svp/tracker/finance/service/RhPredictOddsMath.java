package com.svp.tracker.finance.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

/**
 * Fair value for BTC "price at 5 PM ET" prediction contracts. Pure functions, no I/O.
 *
 * <p>Probability that BTC settles above / below / between strikes, blended 50/50 from
 * a lognormal with realised hourly volatility and a demeaned bootstrap of overlapping
 * k-hour moves (keeps fat tails). It estimates odds, not direction.
 */
final class RhPredictOddsMath {

    static final ZoneId ET = ZoneId.of("America/New_York");
    static final int MIN_EMPIRICAL_SAMPLES = 30;
    static final int MIN_CLOSES = 24;
    static final double DEFAULT_MIN_EDGE = 0.05;
    static final double DEFAULT_MAX_FRACTION = 0.02;
    static final double KELLY_SCALE = 0.25;

    private RhPredictOddsMath() {}

    /** Next {@code hourEt}:00 New York time strictly after {@code now}, or that hour on {@code settleDate}. */
    static ZonedDateTime nextSettle(Instant now, LocalDate settleDate, int hourEt) {
        if (settleDate != null) {
            return settleDate.atTime(hourEt, 0).atZone(ET);
        }
        ZonedDateTime nowEt = now.atZone(ET);
        ZonedDateTime candidate = nowEt.toLocalDate().atTime(hourEt, 0).atZone(ET);
        return candidate.isAfter(nowEt) ? candidate : candidate.plusDays(1);
    }

    static double[] logReturns(List<Double> closes) {
        double[] out = new double[Math.max(closes.size() - 1, 0)];
        int n = 0;
        for (int i = 1; i < closes.size(); i++) {
            double a = closes.get(i - 1);
            double b = closes.get(i);
            if (a > 0 && b > 0) {
                out[n++] = Math.log(b / a);
            }
        }
        return java.util.Arrays.copyOf(out, n);
    }

    /** Abramowitz-Stegun 7.1.26, absolute error under 1.5e-7. */
    static double erf(double x) {
        double sign = x < 0 ? -1.0 : 1.0;
        double ax = Math.abs(x);
        double t = 1.0 / (1.0 + 0.3275911 * ax);
        double poly = ((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592;
        return sign * (1.0 - poly * t * Math.exp(-ax * ax));
    }

    static double normalCdf(double x) {
        return 0.5 * (1.0 + erf(x / Math.sqrt(2.0)));
    }

    record Model(double spot, double hours, double sigmaHour, double sigmaHorizon, double[] empirical) {

        double pAboveNormal(double strike) {
            if (strike <= 0) {
                return 1.0;
            }
            if (sigmaHorizon <= 0) {
                return spot > strike ? 1.0 : 0.0;
            }
            double mu = Math.log(spot) - 0.5 * sigmaHorizon * sigmaHorizon;
            double z = (Math.log(strike) - mu) / sigmaHorizon;
            return 1.0 - normalCdf(z);
        }

        /** Null when there are too few samples. */
        Double pAboveEmpirical(double strike) {
            if (empirical.length < MIN_EMPIRICAL_SAMPLES || strike <= 0) {
                return null;
            }
            double need = Math.log(strike / spot);
            int above = 0;
            for (double move : empirical) {
                if (move > need) {
                    above++;
                }
            }
            return (double) above / empirical.length;
        }

        Prob pAbove(double strike) {
            double pn = pAboveNormal(strike);
            Double pe = pAboveEmpirical(strike);
            return new Prob(pe == null ? pn : 0.5 * (pn + pe), pn, pe);
        }
    }

    record Prob(double pYes, double pNormal, Double pEmpirical) {}

    static Model buildModel(List<Double> closes, double hours, Double spot, double volMultiplier) {
        if (closes == null || closes.size() < MIN_CLOSES) {
            throw new IllegalArgumentException("need at least " + MIN_CLOSES + " hourly closes");
        }
        if (hours <= 0) {
            throw new IllegalArgumentException("settle time is not in the future");
        }
        double[] rets = logReturns(closes);
        double scale = Math.max(volMultiplier, 0.0);
        double sigmaHour = populationStdev(rets) * scale;
        int k = Math.max(1, (int) Math.round(hours));
        double[] moves = new double[0];
        if (rets.length >= k + MIN_EMPIRICAL_SAMPLES) {
            int count = rets.length - k + 1;
            double[] sums = new double[count];
            double window = 0;
            for (int i = 0; i < k; i++) {
                window += rets[i];
            }
            sums[0] = window;
            for (int i = 1; i < count; i++) {
                window += rets[i + k - 1] - rets[i - 1];
                sums[i] = window;
            }
            double center = 0;
            for (double s : sums) {
                center += s;
            }
            center /= count;
            moves = new double[count];
            for (int i = 0; i < count; i++) {
                moves[i] = (sums[i] - center) * scale;
            }
        }
        double s0 = spot != null ? spot : closes.get(closes.size() - 1);
        return new Model(s0, hours, sigmaHour, sigmaHour * Math.sqrt(hours), moves);
    }

    static double populationStdev(double[] values) {
        if (values.length == 0) {
            return 0;
        }
        double mean = 0;
        for (double v : values) {
            mean += v;
        }
        mean /= values.length;
        double sq = 0;
        for (double v : values) {
            sq += (v - mean) * (v - mean);
        }
        return Math.sqrt(sq / values.length);
    }

    /** P(Yes) for above, below, or between (low &lt; price &lt;= high). */
    static Prob probability(Model model, String kind, Double strike, Double low, Double high) {
        String k = kind == null ? "" : kind.toLowerCase().trim();
        switch (k) {
            case "above" -> {
                need(strike, "strike");
                return model.pAbove(strike);
            }
            case "below" -> {
                need(strike, "strike");
                Prob a = model.pAbove(strike);
                return new Prob(1 - a.pYes(), 1 - a.pNormal(), a.pEmpirical() == null ? null : 1 - a.pEmpirical());
            }
            case "between" -> {
                need(low, "low");
                need(high, "high");
                if (high <= low) {
                    throw new IllegalArgumentException("high must be greater than low");
                }
                Prob l = model.pAbove(low);
                Prob h = model.pAbove(high);
                Double pe = l.pEmpirical() == null || h.pEmpirical() == null
                        ? null
                        : Math.max(l.pEmpirical() - h.pEmpirical(), 0.0);
                return new Prob(Math.max(l.pYes() - h.pYes(), 0.0), Math.max(l.pNormal() - h.pNormal(), 0.0), pe);
            }
            default -> throw new IllegalArgumentException("unknown kind '" + kind + "'; use above, below or between");
        }
    }

    private static void need(Double value, String name) {
        if (value == null) {
            throw new IllegalArgumentException(name + " is required");
        }
    }

    /** Verdict and sizing. Prices are dollars per $1 contract (0..1). Nulls mean "not provided / not applicable". */
    record Assessment(
            double fairYesCents,
            double fairNoCents,
            Double evYes,
            Double evNo,
            String verdict,
            Double bestEv,
            Double kellyFraction,
            Double stake,
            Integer contracts) {}

    static Assessment assess(
            double pYes,
            Double yesPrice,
            Double noPrice,
            double fee,
            double minEdge,
            Double bankroll,
            double maxFraction) {
        double fairYes = round(pYes * 100, 1);
        double fairNo = round((1 - pYes) * 100, 1);
        if (yesPrice == null) {
            return new Assessment(fairYes, fairNo, null, null, null, null, null, null, null);
        }
        if (!(yesPrice > 0 && yesPrice < 1)) {
            throw new IllegalArgumentException("yes price must be between 0 and 100 cents");
        }
        double nPrice = noPrice != null ? noPrice : 1 - yesPrice;
        if (!(nPrice > 0 && nPrice < 1)) {
            throw new IllegalArgumentException("no price must be between 0 and 100 cents");
        }
        double evYes = pYes - yesPrice - fee;
        double evNo = (1 - pYes) - nPrice - fee;
        String verdict;
        Double price = null;
        double pWin = 0;
        double ev;
        if (evYes >= evNo && evYes >= minEdge) {
            verdict = "BUY_YES";
            price = yesPrice;
            pWin = pYes;
            ev = evYes;
        } else if (evNo > evYes && evNo >= minEdge) {
            verdict = "BUY_NO";
            price = nPrice;
            pWin = 1 - pYes;
            ev = evNo;
        } else {
            verdict = "SKIP";
            ev = Math.max(evYes, evNo);
        }
        Double kelly = null;
        Double stake = null;
        Integer contracts = null;
        if (price != null && price < 1) {
            double full = Math.max((pWin - price - fee) / (1 - price), 0.0);
            double fraction = Math.min(full * KELLY_SCALE, maxFraction);
            kelly = round(fraction, 4);
            if (bankroll != null && bankroll > 0) {
                double dollars = bankroll * fraction;
                stake = round(dollars, 2);
                contracts = price + fee > 0 ? (int) Math.floor(dollars / (price + fee)) : 0;
            }
        }
        return new Assessment(fairYes, fairNo, round(evYes, 4), round(evNo, 4), verdict, round(ev, 4), kelly, stake, contracts);
    }

    static double round(double value, int places) {
        double factor = Math.pow(10, places);
        return Math.round(value * factor) / factor;
    }
}
