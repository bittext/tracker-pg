package com.svp.tracker.finance.service;

import com.svp.tracker.finance.dto.RobinhoodMarginHistoryPointDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingDto;
import com.svp.tracker.finance.dto.RobinhoodMarginUtilizationDayDto;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * One row per day of equity, margin used and Predictions against the total market value.
 *
 * <p>The total market value and the cash balance come from each capture. Robinhood's margin used is the
 * borrowed cash minus the Predict deficit, and the Predict deficit is only known when a reading was typed
 * in. Between readings it is carried from the nearest one and moved by the Predict closes in between, which
 * is an estimate: transfers and open contracts are not tracked.
 */
final class RobinhoodMarginUtilization {

    static final String ROBINHOOD = "ROBINHOOD";
    static final String ESTIMATED = "ESTIMATED";
    /** A reading this close to a capture is taken as that day's own figures. */
    static final Duration SAME_MOMENT = Duration.ofHours(3);

    /** A Predict close that moves the Predict balance. */
    record PredictClose(Instant at, BigDecimal realized) {}

    private RobinhoodMarginUtilization() {}

    static List<RobinhoodMarginUtilizationDayDto> build(
            List<RobinhoodMarginHistoryPointDto> points,
            List<RobinhoodMarginReadingDto> readings,
            List<PredictClose> closes) {
        Map<LocalDate, RobinhoodMarginHistoryPointDto> lastPerDay = new TreeMap<>();
        for (RobinhoodMarginHistoryPointDto p : points) {
            if (p.snapshotDate() == null || p.capturedAt() == null || p.equityValue() == null) {
                continue;
            }
            RobinhoodMarginHistoryPointDto kept = lastPerDay.get(p.snapshotDate());
            if (kept == null || p.capturedAt().isAfter(kept.capturedAt())) {
                lastPerDay.put(p.snapshotDate(), p);
            }
        }
        List<RobinhoodMarginReadingDto> anchors = readings.stream()
                .filter(r -> r.readAt() != null && r.predictionsValue() != null)
                .toList();
        List<RobinhoodMarginUtilizationDayDto> out = new ArrayList<>();
        for (RobinhoodMarginHistoryPointDto p : lastPerDay.values()) {
            out.add(day(p, anchors, closes));
        }
        return out;
    }

    private static RobinhoodMarginUtilizationDayDto day(
            RobinhoodMarginHistoryPointDto p, List<RobinhoodMarginReadingDto> anchors, List<PredictClose> closes) {
        BigDecimal total = p.equityValue();
        BigDecimal cashDebt = p.marginUsed() == null ? BigDecimal.ZERO : p.marginUsed();
        RobinhoodMarginReadingDto nearest = null;
        long bestGap = Long.MAX_VALUE;
        for (RobinhoodMarginReadingDto r : anchors) {
            long gap = Math.abs(Duration.between(r.readAt(), p.capturedAt()).toMillis());
            if (gap < bestGap) {
                bestGap = gap;
                nearest = r;
            }
        }
        BigDecimal predictions = null;
        BigDecimal margin;
        String source = ESTIMATED;
        if (nearest != null && bestGap <= SAME_MOMENT.toMillis()) {
            predictions = nearest.predictionsValue();
            source = ROBINHOOD;
            margin = nearest.marginUsed() != null ? nearest.marginUsed() : cashDebt.add(predictions);
        } else if (nearest != null) {
            predictions = nearest.predictionsValue().add(realizedBetween(closes, nearest.readAt(), p.capturedAt()));
            margin = cashDebt.add(predictions);
        } else {
            margin = cashDebt;
        }
        if (predictions != null && predictions.signum() > 0) {
            predictions = BigDecimal.ZERO;
            margin = cashDebt;
        }
        if (margin.signum() < 0) {
            margin = BigDecimal.ZERO;
        }
        BigDecimal equity = total.subtract(margin);
        return new RobinhoodMarginUtilizationDayDto(
                p.snapshotDate(),
                p.capturedAt(),
                money(total),
                money(equity),
                predictions == null ? null : money(predictions),
                money(margin),
                percent(equity, total),
                percent(margin, total),
                predictions == null ? null : percent(predictions.abs(), total),
                source);
    }

    /**
     * The Predict deficit at a moment: the nearest typed-in reading, moved by the Predict closes between it and
     * then. Null when no reading carries the figure.
     */
    static BigDecimal predictionsAt(
            List<RobinhoodMarginReadingDto> readings, List<PredictClose> closes, Instant at) {
        RobinhoodMarginReadingDto nearest = null;
        long bestGap = Long.MAX_VALUE;
        for (RobinhoodMarginReadingDto r : readings) {
            if (r.readAt() == null || r.predictionsValue() == null) {
                continue;
            }
            long gap = Math.abs(Duration.between(r.readAt(), at).toMillis());
            if (gap < bestGap) {
                bestGap = gap;
                nearest = r;
            }
        }
        if (nearest == null) {
            return null;
        }
        BigDecimal value = nearest.predictionsValue().add(realizedBetween(closes, nearest.readAt(), at));
        return value.signum() > 0 ? BigDecimal.ZERO : value;
    }

    /** Predict gains and losses after {@code from} up to {@code to}; negative when {@code to} is earlier. */
    static BigDecimal realizedBetween(List<PredictClose> closes, Instant from, Instant to) {
        boolean forward = !to.isBefore(from);
        Instant start = forward ? from : to;
        Instant end = forward ? to : from;
        BigDecimal sum = BigDecimal.ZERO;
        for (PredictClose c : closes) {
            if (c.at() != null && c.realized() != null && c.at().isAfter(start) && !c.at().isAfter(end)) {
                sum = sum.add(c.realized());
            }
        }
        return forward ? sum : sum.negate();
    }

    private static BigDecimal money(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal percent(BigDecimal part, BigDecimal total) {
        if (total == null || total.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return part.multiply(BigDecimal.valueOf(100)).divide(total, 2, RoundingMode.HALF_UP);
    }
}
