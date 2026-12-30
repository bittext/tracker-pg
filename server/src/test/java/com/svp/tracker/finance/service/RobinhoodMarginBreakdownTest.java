package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.svp.tracker.finance.domain.RhIndividualMarginPeek;
import com.svp.tracker.finance.dto.RobinhoodMarginPositionLineDto;
import com.svp.tracker.finance.dto.RobinhoodRhHoldingDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RobinhoodMarginBreakdownTest {

    private static RobinhoodRhHoldingDto stock(String symbol, String qty, String value) {
        return new RobinhoodRhHoldingDto(
                symbol, "equity", new BigDecimal(qty), null, null, new BigDecimal(value), null, null, null);
    }

    /** The Dec 4, 2026 figures from Robinhood's margin page: SNDK 30%, ANT 100%, MRNA 25%, rest at 25%. */
    @Test
    void rebuildsRobinhoodsRequirementFromEnteredRatios() {
        Map<String, BigDecimal> ratios = Map.of(
                "SNDK", new BigDecimal("30"), "ANT", new BigDecimal("100"), "MRNA", new BigDecimal("25"));
        List<RobinhoodMarginPositionLineDto> lines = RobinhoodMarginBreakdown.lines(
                List.of(stock("SNDK", "699", "68746.65"), stock("ANT", "1", "125.04"), stock("MRNA", "1", "252.44")),
                ratios);
        assertEquals(3, lines.size());
        assertEquals("SNDK", lines.get(0).symbol());
        assertEquals(new BigDecimal("20624.00"), lines.get(0).requirement());
        assertEquals(new BigDecimal("125.04"), lines.get(1).requirement());
        assertEquals(new BigDecimal("63.11"), lines.get(2).requirement());
        assertFalse(lines.get(0).ratioIsDefault());
        assertEquals(new BigDecimal("20812.15"), RobinhoodMarginBreakdown.total(lines));
    }

    @Test
    void usesTheDefaultRatioForStocksWithoutOne() {
        List<RobinhoodMarginPositionLineDto> lines =
                RobinhoodMarginBreakdown.lines(List.of(stock("zzz", "10", "1000.00")), Map.of());
        assertEquals("ZZZ", lines.get(0).symbol());
        assertTrue(lines.get(0).ratioIsDefault());
        assertEquals(new BigDecimal("300.00"), lines.get(0).requirement());
    }

    @Test
    void longOptionsAddNoRequirement() {
        RobinhoodRhHoldingDto call = new RobinhoodRhHoldingDto(
                "MU", "option", new BigDecimal("2"), null, null, new BigDecimal("1500.00"), null, null, null,
                null, "MU", "call", new BigDecimal("800"), LocalDate.of(2026, 12, 18));
        List<RobinhoodMarginPositionLineDto> lines = RobinhoodMarginBreakdown.lines(List.of(call), Map.of("MU", new BigDecimal("30")));
        assertEquals("OPTION", lines.get(0).kind());
        assertEquals("MU 2026-12-18 800 CALL", lines.get(0).symbol());
        assertEquals(new BigDecimal("0.00"), lines.get(0).requirement());
        assertEquals(new BigDecimal("0.00"), RobinhoodMarginBreakdown.total(lines));
    }

    @Test
    void livePeekUsesTheHoldingRequirementWhenGiven() {
        RhIndividualMarginPeek peek = new RhIndividualMarginPeek();
        RobinhoodIndividualMarginWatchService.applyComputed(
                peek, 1L, Instant.parse("2026-12-05T04:30:00Z"), LocalDate.of(2026, 12, 4), "MANUAL",
                new BigDecimal("-38996.88"), new BigDecimal("69721.69"), new BigDecimal("30724.81"),
                null, null, null, new BigDecimal("20961.54"));
        assertEquals(new BigDecimal("20961.54"), peek.getMaintenanceRequirement());
        assertEquals(RobinhoodIndividualMarginMath.MAINTENANCE_SOURCE_POSITIONS, peek.getMaintenanceSource());
        assertEquals(new BigDecimal("9763.27"), peek.getBufferAmount());
    }
}
