package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class RobinhoodIncompleteCaptureTest {

    private static RobinhoodRhDailySnapshot row(String total, String cash, String equity) {
        RobinhoodRhDailySnapshot s = new RobinhoodRhDailySnapshot();
        s.setTotalAccountValue(new BigDecimal(total));
        s.setCashBalance(new BigDecimal(cash));
        s.setEquityMarketValue(new BigDecimal(equity));
        return s;
    }

    @Test
    void flagsACaptureWithNoCashAnywhereAndTotalsMadeOfPositions() {
        assertTrue(RobinhoodRhDailyTrackerService.isIncompleteCapture(
                List.of(row("5160.00", "0.00", "5160.00"), row("0.00", "0.00", "0.00"))));
    }

    @Test
    void keepsANormalCapture() {
        assertFalse(RobinhoodRhDailyTrackerService.isIncompleteCapture(
                List.of(row("6646.68", "1471.68", "0.00"), row("0.44", "0.44", "0.00"))));
        assertFalse(RobinhoodRhDailyTrackerService.isIncompleteCapture(List.of(row("100", "0", "100"))));
    }

    @Test
    void keepsTheLastGoodPortfolioWhenASyncReturnsNoTotals() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        String previous = "{\"1\":{\"data\":{\"total_value\":\"6646.68\",\"cash\":\"1471.68\"}},"
                + "\"2\":{\"data\":{\"total_value\":\"10\",\"cash\":\"10\"}}}";
        JsonNode fresh = mapper.readTree("{\"1\":{\"error\":\"busy\"},\"2\":{\"data\":{\"total_value\":\"12\",\"cash\":\"12\"}}}");
        JsonNode merged = RobinhoodAgenticService.keepLastGoodPortfolios(mapper, previous, fresh);
        assertEquals("6646.68", merged.path("1").path("data").path("total_value").asText());
        assertEquals("12", merged.path("2").path("data").path("total_value").asText());
    }
}
