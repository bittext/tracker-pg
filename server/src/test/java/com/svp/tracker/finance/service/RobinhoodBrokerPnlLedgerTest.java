package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.finance.dto.RobinhoodBrokerCloseDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerPnlDto;
import com.svp.tracker.finance.dto.RobinhoodExecutedTradeDto;
import com.svp.tracker.finance.dto.RobinhoodExecutedTradesDto;
import com.svp.tracker.finance.service.RobinhoodExecutedTradesService.BrokerMatch;
import com.svp.tracker.finance.service.RobinhoodExecutedTradesService.LedgerFill;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class RobinhoodBrokerPnlLedgerTest {

    private static final Instant T0 = Instant.parse("2026-11-20T11:45:03Z");

    private static RobinhoodBrokerCloseDto close(
            String suffix, String symbol, String qty, String pnl, Instant at) {
        return new RobinhoodBrokerCloseDto(
                at, suffix, "Acct", symbol, "sell", new BigDecimal(qty), new BigDecimal(pnl), false,
                null, null, null, null, null, null);
    }

    private static LedgerFill fill(int i, String suffix, String underlying, String side, String qty, Instant at) {
        return new LedgerFill(i, suffix, underlying, side, at, new BigDecimal(qty));
    }

    @Test
    void closeIsFoldedIntoTheSellOnTheSameAccountAndSymbol() {
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(
                        fill(0, "3370", "MRVL", "buy", "756", T0.minusSeconds(3600)),
                        fill(1, "3370", "MRVL", "sell", "756", T0.plusSeconds(4)),
                        fill(2, "3550", "MRVL", "sell", "756", T0)),
                List.of(close("3370", "MRVL", "756", "-15379.64", T0)));
        assertEquals(0, new BigDecimal("-15379.64").compareTo(m.pnlByFill().get(1)));
        assertNull(m.pnlByFill().get(0));
        assertNull(m.pnlByFill().get(2));
        assertTrue(m.closes().get(0).matched());
    }

    @Test
    void severalClosesOnOneSellAreAdded() {
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(fill(0, "3370", "MRVL", "sell", "300", T0)),
                List.of(
                        close("3370", "MRVL", "100", "10.50", T0),
                        close("3370", "MRVL", "200", "-4.25", T0.plusSeconds(1))));
        assertEquals(0, new BigDecimal("6.25").compareTo(m.pnlByFill().get(0)));
    }

    @Test
    void closeWithNoListedFillStaysUnmatchedSoTotalsStillAddUp() {
        // An option that expired worthless has no fill at all.
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(fill(0, "3370", "MRVL", "sell", "9", T0.minusSeconds(86_400 * 3L))),
                List.of(close("3370", "MRVL", "9", "-9450", T0)));
        assertTrue(m.pnlByFill().isEmpty());
        assertFalse(m.closes().get(0).matched());
        assertEquals(0, new BigDecimal("-9450").compareTo(m.closes().get(0).realizedPnl()));
    }

    @Test
    void sidelessOptionFillOnlyMatchesOnEqualQuantityAndNeverABuy() {
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(
                        fill(0, "3370", "MRNA", "", "5", T0),
                        fill(1, "3370", "MRNA", "buy", "5", T0),
                        fill(2, "3370", "MRNA", "", "7", T0)),
                List.of(close("3370", "MRNA", "5", "1150", T0)));
        assertEquals(0, new BigDecimal("1150").compareTo(m.pnlByFill().get(0)));
        assertNull(m.pnlByFill().get(1));
        assertNull(m.pnlByFill().get(2));
    }

    @Test
    void optionLabelsMatchOnTheirUnderlyingTicker() {
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(fill(
                        0,
                        "3370",
                        RobinhoodExecutedTradesService.underlyingSymbol("MRNA $155 CALL 2026-09-25"),
                        "sell_to_close",
                        "5",
                        T0)),
                List.of(close("3370", "MRNA", "5", "1150", T0)));
        assertEquals(0, new BigDecimal("1150").compareTo(m.pnlByFill().get(0)));
    }

    @Test
    void closeOutsideTheTimeWindowIsNotMatched() {
        BrokerMatch m = RobinhoodExecutedTradesService.matchCloses(
                List.of(fill(0, "3370", "NVDA", "sell", "60", T0)),
                List.of(close("3370", "NVDA", "60", "-490.2", T0.plusSeconds(3600))));
        assertTrue(m.pnlByFill().isEmpty());
        assertFalse(m.closes().get(0).matched());
    }

    @Test
    void parsesSidecarResponseAndSumsTheClosings() throws Exception {
        var root = new ObjectMapper().readTree("""
                {"year":2026,"warnings":[],"accounts":[
                  {"suffix":"3370","label":"Individual","reconciled":true,
                   "window_total":"-9940.2","window_rate":"0.0078853355777021","window_closing_trades":2,"closes":[
                    {"timestamp":"2026-11-27T14:36:01Z","symbol":"NVDA","side":"sell","quantity":"60","realized":"-490.2"},
                    {"timestamp":"2026-09-04T20:00:00Z","symbol":"MRVL","side":"","quantity":"9","realized":"-9450"}]},
                  {"suffix":"8696","label":"Ammu","reconciled":true,"closes":[
                    {"timestamp":"2026-08-03T15:00:00Z","symbol":"AAPL","side":"sell","quantity":"1","realized":"12.5"}]}]}
                """);
        RobinhoodBrokerPnlDto dto = RobinhoodBrokerPnlTradesService.parse(root, Instant.parse("2026-11-29T00:00:00Z"));
        assertTrue(dto.available());
        assertTrue(dto.reconciled());
        assertEquals(3, dto.closings());
        assertEquals(0, new BigDecimal("-9927.70").compareTo(dto.total()));
        // oldest first
        assertEquals("AAPL", dto.closes().get(0).symbol());
        var individual = dto.accounts().get(0);
        assertEquals("3370", individual.accountSuffix());
        assertEquals(0, new BigDecimal("-9940.20").compareTo(individual.windowTotal()));
        assertEquals(0, new BigDecimal("0.0078853355777021").compareTo(individual.windowRate()));
        assertEquals(2, individual.windowClosings());
        assertNull(dto.accounts().get(1).windowRate());
    }

    @Test
    void emptyResponseIsUnavailableNotZero() {
        var dto = RobinhoodBrokerPnlTradesService.parse(
                new ObjectMapper().createObjectNode(), Instant.parse("2026-11-29T00:00:00Z"));
        assertFalse(dto.available());
        assertFalse(dto.warnings().isEmpty());
    }

    @Test
    void unavailableBrokerLeavesNoBrokerFiguresAndKeepsFifoForOtherPanels() {
        var fills = List.of(new RobinhoodExecutedTradeDto(
                "MRVL", "sell", "limit", new BigDecimal("10"), new BigDecimal("140"), new BigDecimal("1400"),
                "filled", T0, "3370", "Individual", new BigDecimal("999.99"), new BigDecimal("5.0"), null, null, null));
        var base = new RobinhoodExecutedTradesDto(2026, "n", List.of(), List.of("MRVL"), fills, null);
        var out = RobinhoodExecutedTradesService.withBroker(
                base,
                new RobinhoodBrokerPnlDto(false, T0, BigDecimal.ZERO, 0, false, List.of("down"), List.of(), List.of()));
        assertNull(out.trades().get(0).brokerRealizedPnl());
        assertEquals(0, new BigDecimal("999.99").compareTo(out.trades().get(0).realizedPnl()));
        assertFalse(out.broker().available());
        assertTrue(out.note().contains("could not be loaded"));
    }

    @Test
    void availableBrokerSetsBrokerPnlAndLeavesTheFifoEstimateAlone() {
        var fills = List.of(new RobinhoodExecutedTradeDto(
                "MRVL", "sell", "limit", new BigDecimal("756"), new BigDecimal("132.5"), new BigDecimal("100170"),
                "filled", T0, "3370", "Individual", new BigDecimal("1.00"), new BigDecimal("0.1"), null, null, null));
        var base = new RobinhoodExecutedTradesDto(2026, "n", List.of(), List.of("MRVL"), fills, null);
        var broker = new RobinhoodBrokerPnlDto(
                true, T0, new BigDecimal("-15379.64"), 1, true, List.of(),
                List.of(close("3370", "MRVL", "756", "-15379.64", T0)),
                List.of());
        var out = RobinhoodExecutedTradesService.withBroker(base, broker);
        assertEquals(0, new BigDecimal("1.00").compareTo(out.trades().get(0).realizedPnl()));
        assertEquals(0, new BigDecimal("-15379.64").compareTo(out.trades().get(0).brokerRealizedPnl()));
        assertTrue(out.broker().closes().get(0).matched());
    }

    @Test
    void failureReasonNamesTheRealCauseInsteadOfAGenericMessage() {
        String reason = RobinhoodBrokerPnlTradesService.describeFailure(new IllegalStateException(
                "Robinhood Agentic sidecar failed (HTTP 503): {\"detail\":\"pnl_trades_service is not installed in this image\"}"));
        assertTrue(reason.contains("HTTP 503"));
        assertTrue(reason.contains("not installed in this image"));
    }

    @Test
    void failureReasonIsTrimmedAndNeverEmpty() {
        assertEquals("NullPointerException", RobinhoodBrokerPnlTradesService.describeFailure(new NullPointerException()));
        String longReason = RobinhoodBrokerPnlTradesService.describeFailure(new RuntimeException("x".repeat(1000)));
        assertTrue(longReason.length() <= 301);
    }

    @Test
    void failedOrderSyncIsShownAtTheFrontOfTheNote() {
        var base = new RobinhoodExecutedTradesDto(2026, "Filled buys and sells.", List.of(), List.of(), List.of(), null);
        var out = RobinhoodExecutedTradesService.withSyncNotes(
                base, List.of("Live sync failed (timeout) — showing last cached snapshot."));
        assertTrue(out.note().startsWith("Latest orders were not pulled: Live sync failed (timeout)"));
        assertTrue(out.note().endsWith("Filled buys and sells."));
    }

    @Test
    void successfulOrderSyncLeavesTheNoteAlone() {
        var base = new RobinhoodExecutedTradesDto(2026, "Filled buys and sells.", List.of(), List.of(), List.of(), null);
        assertEquals(base, RobinhoodExecutedTradesService.withSyncNotes(base, List.of("Synced 3 accounts, 12 orders.")));
        assertEquals(base, RobinhoodExecutedTradesService.withSyncNotes(base, List.of()));
    }

    @Test
    void parseKeepsPriceAndAssetTypeFromTheSidecar() throws Exception {
        var root = new ObjectMapper().readTree("""
                {"accounts":[{"suffix":"3370","label":"Individual","reconciled":true,"closes":[
                  {"timestamp":"2026-11-30T19:14:17Z","symbol":"ANT","side":"sell","quantity":"3",
                   "price":"1190","realized":"-510","asset_type":"option"},
                  {"timestamp":"2026-12-01T04:17:25Z","symbol":"ANT","side":"sell","quantity":"240",
                   "price":"104.2","realized":"1119.99","asset_type":"stock"},
                  {"timestamp":"2026-11-20T11:45:03Z","symbol":"MRVL","side":"sell","quantity":"1",
                   "price":"200","realized":"5"}]}]}
                """);
        var dto = RobinhoodBrokerPnlTradesService.parse(root, Instant.parse("2026-12-01T05:00:00Z"));
        var byQty = dto.closes().stream().collect(java.util.stream.Collectors.toMap(
                c -> c.quantity().toPlainString(), c -> c));
        assertEquals("option", byQty.get("3").assetType());
        assertEquals("stock", byQty.get("240").assetType());
        assertNull(byQty.get("1").assetType());
        assertEquals(0, new BigDecimal("1190").compareTo(byQty.get("3").price()));
    }

    @Test
    void matchedCloseGetsTheBuyDatesOfItsFillAndAFallbackAssetType() {
        Instant bought = T0.minusSeconds(86_400L * 9);
        var fills = List.of(new RobinhoodExecutedTradeDto(
                "MRNA $220 CALL 2026-12-18", "sell", "limit", new BigDecimal("2"), new BigDecimal("8"),
                new BigDecimal("1600"), "filled", T0, "3370", "Individual", null, null, null, bought, bought));
        var enriched = RobinhoodExecutedTradesService.withFillDetail(
                close("3370", "MRNA", "2", "300", T0), 0, fills);
        assertEquals(bought, enriched.firstBuyAt());
        assertEquals("option", enriched.assetType());
        assertEquals("MRNA $220 CALL 2026-12-18", enriched.fillSymbol());
        assertEquals("limit", enriched.orderType());
        var untouched = close("3370", "MRNA", "2", "300", T0);
        assertEquals(untouched, RobinhoodExecutedTradesService.withFillDetail(untouched, -1, fills));
    }
}
