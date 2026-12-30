package com.svp.tracker.finance.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Corrections that bring the app's Individual margin figures in line with what Robinhood shows.
 * Robinhood does not publish margin used, the maintenance requirement or the buffer on its API, so they
 * are tied to the latest figures typed in from its margin page.
 */
public final class RobinhoodMarginCalibration {

    /** Maintenance taken from a Robinhood reading and scaled by the total market value, not from the flat estimate. */
    public static final String MAINTENANCE_SOURCE_READING = "ROBINHOOD_SCALED";

    /** A stored total this close to equity plus cash is taken as consistent. */
    private static final BigDecimal CONSISTENT_WITHIN = new BigDecimal("5.00");

    private RobinhoodMarginCalibration() {}

    /**
     * The requirement from a Robinhood reading, moved with the total market value since that reading.
     * Null when the reading has no requirement or total to scale from.
     */
    public static BigDecimal scaledMaintenance(
            BigDecimal readingMaintenance, BigDecimal readingTotalMarketValue, BigDecimal totalMarketValueNow) {
        if (readingMaintenance == null
                || readingTotalMarketValue == null
                || readingTotalMarketValue.signum() <= 0
                || totalMarketValueNow == null
                || totalMarketValueNow.signum() <= 0) {
            return null;
        }
        return readingMaintenance
                .multiply(totalMarketValueNow)
                .divide(readingTotalMarketValue, 2, RoundingMode.HALF_UP);
    }

    /**
     * Robinhood's margin used: the borrowed cash less the part of it that is the Predict deficit. The deficit is
     * zero or negative; a null deficit means it is unknown and the whole cash debt is used.
     */
    public static BigDecimal marginUsed(BigDecimal cashDebt, BigDecimal predictionsDeficit) {
        BigDecimal debt = cashDebt == null ? BigDecimal.ZERO : cashDebt;
        if (predictionsDeficit == null || predictionsDeficit.signum() > 0) {
            return debt.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal used = debt.add(predictionsDeficit);
        return (used.signum() < 0 ? BigDecimal.ZERO : used).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Account value that agrees with the equity, options and cash beside it. A stored total that is off by more
     * than a few dollars came from a different pull, so equity plus options plus cash is used instead.
     */
    public static BigDecimal consistentPortfolio(
            BigDecimal storedTotal, BigDecimal equity, BigDecimal options, BigDecimal cash) {
        if (equity == null || cash == null) {
            return storedTotal;
        }
        BigDecimal sum = equity.add(cash).add(options == null ? BigDecimal.ZERO : options);
        if (storedTotal != null && storedTotal.subtract(sum).abs().compareTo(CONSISTENT_WITHIN) <= 0) {
            return storedTotal;
        }
        return sum;
    }
}
