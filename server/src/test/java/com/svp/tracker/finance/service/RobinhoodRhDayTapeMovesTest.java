package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.svp.tracker.finance.dto.RobinhoodRhDailySnapshotHoldingDto;
import com.svp.tracker.finance.dto.RobinhoodRhHoldingDto;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class RobinhoodRhDayTapeMovesTest {

    private static RobinhoodRhHoldingDto holding(String symbol, String type) {
        return new RobinhoodRhHoldingDto(
                symbol,
                type,
                BigDecimal.ONE,
                BigDecimal.TEN,
                BigDecimal.TEN,
                BigDecimal.TEN,
                BigDecimal.TEN,
                BigDecimal.ZERO,
                null);
    }

    private static RobinhoodRhDailySnapshotHoldingDto row(
            String symbol, String type, String qtyDelta, String valueDelta) {
        return new RobinhoodRhDailySnapshotHoldingDto(
                holding(symbol, type),
                qtyDelta == null ? null : new BigDecimal(qtyDelta),
                null,
                valueDelta == null ? null : new BigDecimal(valueDelta),
                false);
    }

    @Test
    void tapeMovesKeepMarkChangesNotOnlyQuantityHopsAndSortLargestFirst() {
        List<RobinhoodRhDailySnapshotHoldingDto> moves = RobinhoodRhDailyTrackerService.tapeHoldingMoves(List.of(
                row("TINY", "equity", null, "0.40"),
                row("AAA", "option", null, "-1200.00"),
                row("BBB", "equity", "2", "50.00"),
                row("CCC", "option", null, "-800.00")));
        assertEquals(3, moves.size());
        assertEquals("AAA", moves.get(0).holding().symbol());
        assertEquals("CCC", moves.get(1).holding().symbol());
        assertEquals("BBB", moves.get(2).holding().symbol());
        assertTrue(moves.stream().noneMatch(m -> "TINY".equals(m.holding().symbol())));
    }
}
