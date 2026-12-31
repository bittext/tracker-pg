package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.domain.RobinhoodRhPeriodHoldingSnapshot;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class RobinhoodRhPeriodHoldingsServiceTest {

    @Test
    void monthStartUsesTheLastCloseBeforeTheMonthWhenMidnightWasNotSaved() {
        var june30 = snap(1L, "2026-06-30", "2026-07-01T02:00:00Z");
        var july1Close = snap(2L, "2026-07-01", "2026-07-02T02:00:00Z");
        var pick = RobinhoodRhPeriodHoldingsService.choose(
                List.of(june30, july1Close), List.of(july1Close), LocalDate.of(2026, 7, 1), LocalDate.of(2026, 8, 1));
        assertEquals(1L, pick.snapshot().getId());
        assertEquals(RobinhoodRhPeriodHoldingSnapshot.BASIS_PRIOR_CLOSE, pick.basis());
    }

    @Test
    void monthStartPrefersTheCaptureNearestMidnight() {
        var june30 = snap(1L, "2026-06-30", "2026-07-01T02:00:00Z");
        var later = snap(3L, "2026-07-01", "2026-07-01T05:25:19Z");
        var nearest = snap(4L, "2026-07-01", "2026-07-01T05:09:17Z");
        var oneAm = snap(5L, "2026-07-01", "2026-07-01T06:00:00Z");
        var pick = RobinhoodRhPeriodHoldingsService.choose(
                List.of(june30), List.of(later, nearest, oneAm), LocalDate.of(2026, 7, 1), LocalDate.of(2026, 8, 1));
        assertEquals(4L, pick.snapshot().getId());
        assertEquals(RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT, pick.basis());
    }

    @Test
    void exactMidnightBeatsALaterCaptureInTheSameHour() {
        var midnight = snap(6L, "2026-08-01", "2026-08-01T05:00:00Z");
        var twelveOhNine = snap(7L, "2026-08-01", "2026-08-01T05:09:00Z");
        var picked = RobinhoodRhPeriodHoldingsService.pickMidnight(
                List.of(twelveOhNine, midnight), LocalDate.of(2026, 8, 1));
        assertEquals(6L, picked.getId());
    }

    @Test
    void firstMonthUsesTheFirstCloseWhenTrackingStartedLater() {
        var june28 = snap(3L, "2026-06-28", "2026-06-29T02:00:00Z");
        var pick = RobinhoodRhPeriodHoldingsService.pick(
                List.of(june28), LocalDate.of(2026, 6, 1), LocalDate.of(2026, 7, 1));
        assertEquals(3L, pick.snapshot().getId());
        assertEquals(RobinhoodRhPeriodHoldingSnapshot.BASIS_FIRST_AVAILABLE, pick.basis());
    }

    @Test
    void missingAccountStaysEmpty() {
        assertNull(RobinhoodRhPeriodHoldingsService.pick(
                List.of(), LocalDate.of(2026, 11, 1), LocalDate.of(2026, 12, 1)));
    }

    @Test
    void optionHoldingsKeepQuantityAndExpirationArray() {
        List<RobinhoodRhPeriodHoldingDto> holdings = RobinhoodRhPeriodHoldingsService.readHoldings(
                """
                [{"symbol":"MRNA","positionType":"option","quantity":5,"averageBuyPrice":39.15,
                  "currentUnitPrice":44.50,"marketValue":22250.00,"costBasis":19575.00,
                  "unrealizedPnL":2675.00,"chainSymbol":"MRNA","optionType":"long",
                  "expirationDate":[2027,2,19]}]
                """);
        assertEquals(1, holdings.size());
        assertEquals("MRNA option", holdings.get(0).name());
        assertEquals("Long · expires Feb 19, 2027", holdings.get(0).detail());
        assertEquals(0, new BigDecimal("5").compareTo(holdings.get(0).quantity()));
        assertEquals(0, new BigDecimal("22250.00").compareTo(holdings.get(0).marketValue()));
    }

    private static RobinhoodRhDailySnapshot snap(long id, String date, String at) {
        RobinhoodRhDailySnapshot snap = new RobinhoodRhDailySnapshot();
        snap.setId(id);
        snap.setSnapshotDate(LocalDate.parse(date));
        snap.setSnapshotAt(Instant.parse(at));
        snap.setAccountSuffix("3370");
        return snap;
    }
}
