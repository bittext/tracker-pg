package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class RobinhoodMarginCalibrationTest {

    private static BigDecimal d(String v) {
        return new BigDecimal(v);
    }

    @Test
    void maintenanceMatchesTheReadingAtTheSameValueAndMovesWithIt() {
        assertEquals(
                d("21625.97"),
                RobinhoodMarginCalibration.scaledMaintenance(d("21625.97"), d("69362.22"), d("69362.22")));
        assertEquals(
                d("10812.99"),
                RobinhoodMarginCalibration.scaledMaintenance(d("21625.97"), d("69362.22"), d("34681.11")));
        assertNull(RobinhoodMarginCalibration.scaledMaintenance(null, d("69362.22"), d("69362.22")));
        assertNull(RobinhoodMarginCalibration.scaledMaintenance(d("21625.97"), null, d("69362.22")));
    }

    @Test
    void marginUsedLeavesOutThePredictDeficit() {
        assertEquals(d("38996.88"), RobinhoodMarginCalibration.marginUsed(d("40215.82"), d("-1218.94")));
        assertEquals(d("40215.82"), RobinhoodMarginCalibration.marginUsed(d("40215.82"), null));
        assertEquals(d("0.00"), RobinhoodMarginCalibration.marginUsed(d("100.00"), d("-500.00")));
    }

    @Test
    void portfolioFallsBackToEquityPlusCashWhenTheStoredTotalDisagrees() {
        assertEquals(
                d("27828.90"),
                RobinhoodMarginCalibration.consistentPortfolio(d("30150.57"), d("69721.69"), null, d("-41892.79")));
        assertEquals(
                d("29505.87"),
                RobinhoodMarginCalibration.consistentPortfolio(d("29505.87"), d("69721.69"), null, d("-40215.82")));
    }

    @Test
    void portfolioCountsOptions() {
        assertEquals(
                d("19663.39"),
                RobinhoodMarginCalibration.consistentPortfolio(d("19663.39"), d("0.00"), d("19365.00"), d("298.39")));
        assertEquals(
                d("19663.39"),
                RobinhoodMarginCalibration.consistentPortfolio(d("298.39"), d("0.00"), d("19365.00"), d("298.39")));
    }
}
