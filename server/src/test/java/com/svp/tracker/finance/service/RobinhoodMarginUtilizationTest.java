package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.svp.tracker.finance.dto.RobinhoodMarginHistoryPointDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingDto;
import com.svp.tracker.finance.dto.RobinhoodMarginUtilizationDayDto;
import com.svp.tracker.finance.service.RobinhoodMarginUtilization.PredictClose;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class RobinhoodMarginUtilizationTest {

    private static BigDecimal d(String v) {
        return new BigDecimal(v);
    }

    private static RobinhoodMarginHistoryPointDto point(String date, String at, String total, String cashDebt) {
        return new RobinhoodMarginHistoryPointDto(
                Instant.parse(at), LocalDate.parse(date), "SCHEDULED", d(total), d(total), d(cashDebt),
                d("20000"), d("5000"), d("20"), "LOW", "Low", List.of());
    }

    private static RobinhoodMarginReadingDto reading(String at, String margin, String predictions) {
        return new RobinhoodMarginReadingDto(
                1L, Instant.parse(at), null, null, null, null, margin == null ? null : d(margin), null,
                predictions == null ? null : d(predictions), null, null, null, null, null);
    }

    @Test
    void readingDayUsesRobinhoodsOwnSplit() {
        List<RobinhoodMarginUtilizationDayDto> days = RobinhoodMarginUtilization.build(
                List.of(point("2026-12-04", "2026-12-05T03:00:00Z", "69721.69", "40269.46")),
                List.of(reading("2026-12-05T04:30:00Z", "38996.88", "-1272.58")),
                List.of());
        RobinhoodMarginUtilizationDayDto day = days.get(0);
        assertEquals(RobinhoodMarginUtilization.ROBINHOOD, day.source());
        assertEquals(0, d("30724.81").compareTo(day.equity()));
        assertEquals(0, d("38996.88").compareTo(day.marginUsed()));
        assertEquals(0, d("44.07").compareTo(day.equityPercent()));
        assertEquals(0, d("55.93").compareTo(day.marginPercent()));
        assertEquals(0, d("1.83").compareTo(day.predictionsPercent()));
    }

    @Test
    void daysAwayFromAReadingMoveByThePredictClosesBetween() {
        // The reading is Dec 5 04:30Z with Predictions at -1,000. A day earlier, a -300 close happened in between,
        // so Predictions then was -1,000 - (-300) = -700, and margin used is the cash debt minus 700.
        List<RobinhoodMarginUtilizationDayDto> days = RobinhoodMarginUtilization.build(
                List.of(point("2026-12-03", "2026-12-04T03:00:00Z", "70000", "40000")),
                List.of(reading("2026-12-05T04:30:00Z", "39000", "-1000")),
                List.of(new PredictClose(Instant.parse("2026-12-04T12:00:00Z"), d("-300"))));
        RobinhoodMarginUtilizationDayDto day = days.get(0);
        assertEquals(RobinhoodMarginUtilization.ESTIMATED, day.source());
        assertEquals(0, d("-700.00").compareTo(day.predictions()));
        assertEquals(0, d("39300.00").compareTo(day.marginUsed()));
        assertEquals(0, d("30700.00").compareTo(day.equity()));
    }

    @Test
    void withoutAnyReadingPredictionsAreUnknownAndMarginIsTheCashDebt() {
        RobinhoodMarginUtilizationDayDto day = RobinhoodMarginUtilization.build(
                        List.of(point("2026-12-03", "2026-12-04T03:00:00Z", "70000", "40000")), List.of(), List.of())
                .get(0);
        assertNull(day.predictions());
        assertEquals(0, d("40000.00").compareTo(day.marginUsed()));
        assertEquals(0, d("30000.00").compareTo(day.equity()));
    }

    @Test
    void keepsOnlyTheLastCapturePerDay() {
        List<RobinhoodMarginUtilizationDayDto> days = RobinhoodMarginUtilization.build(
                List.of(
                        point("2026-12-03", "2026-12-04T03:00:00Z", "70000", "40000"),
                        point("2026-12-03", "2026-12-04T05:00:00Z", "71000", "40000")),
                List.of(),
                List.of());
        assertEquals(1, days.size());
        assertEquals(0, d("71000.00").compareTo(days.get(0).totalMarketValue()));
    }
}
