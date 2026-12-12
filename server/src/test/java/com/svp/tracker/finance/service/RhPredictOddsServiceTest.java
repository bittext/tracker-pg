package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.svp.tracker.finance.dto.RhPredictOddsDto;
import com.svp.tracker.finance.dto.RhPredictOddsRequest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class RhPredictOddsServiceTest {

    private static final Instant FRI_11PM_ET = Instant.parse("2026-12-12T04:00:00Z");

    static List<Double> closes(int n, double sigma, long seed) {
        Random rng = new Random(seed);
        double price = 47000;
        List<Double> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            price *= Math.exp(rng.nextGaussian() * sigma);
            out.add(price);
        }
        return out;
    }

    static RhPredictOddsFeed feed(List<Double> closes, double spot) {
        return new RhPredictOddsFeed() {
            @Override
            public List<Double> hourlyCloses() {
                return closes;
            }

            @Override
            public double spot() {
                return spot;
            }
        };
    }

    static RhPredictOddsRequest request(RhPredictOddsRequest.Contract... contracts) {
        return new RhPredictOddsRequest(List.of(contracts), null, 17, 0, 5, null, 0.02, 1);
    }

    static RhPredictOddsRequest.Contract above(double strike, Double yes) {
        return new RhPredictOddsRequest.Contract("above", strike, null, null, yes, null);
    }

    // --- settle time ---

    @Test
    void settlesNextFivePmEasternAfterFivePm() {
        ZonedDateTime settle = RhPredictOddsMath.nextSettle(FRI_11PM_ET, null, 17);
        assertEquals(12, settle.getDayOfMonth());
        assertEquals(17, settle.getHour());
        assertEquals(-5 * 3600, settle.getOffset().getTotalSeconds());
    }

    @Test
    void settlesSameDayBeforeFivePm() {
        ZonedDateTime settle = RhPredictOddsMath.nextSettle(Instant.parse("2026-12-12T15:00:00Z"), null, 17);
        assertEquals(12, settle.getDayOfMonth());
    }

    @Test
    void settleDateOverrides() {
        ZonedDateTime settle = RhPredictOddsMath.nextSettle(FRI_11PM_ET, LocalDate.of(2026, 12, 14), 17);
        assertEquals(14, settle.getDayOfMonth());
    }

    // --- probability ---

    @Test
    void erfMatchesKnownValues() {
        assertEquals(0.0, RhPredictOddsMath.erf(0), 1e-7);
        assertEquals(0.8427007929, RhPredictOddsMath.erf(1), 2e-7);
        assertEquals(-0.8427007929, RhPredictOddsMath.erf(-1), 2e-7);
        assertEquals(0.5, RhPredictOddsMath.normalCdf(0), 1e-7);
    }

    @Test
    void spotStrikeIsNearCoinFlip() {
        List<Double> c = closes(300, 0.004, 7);
        RhPredictOddsMath.Model m = RhPredictOddsMath.buildModel(c, 18, c.get(c.size() - 1), 1);
        double p = RhPredictOddsMath.probability(m, "above", m.spot(), null, null).pYes();
        assertEquals(0.5, p, 0.08);
    }

    @Test
    void aboveAndBelowSumToOne() {
        List<Double> c = closes(300, 0.004, 7);
        RhPredictOddsMath.Model m = RhPredictOddsMath.buildModel(c, 18, null, 1);
        double k = m.spot() * 1.01;
        double a = RhPredictOddsMath.probability(m, "above", k, null, null).pYes();
        double b = RhPredictOddsMath.probability(m, "below", k, null, null).pYes();
        assertEquals(1.0, a + b, 1e-9);
    }

    @Test
    void probabilityFallsAsStrikeRises() {
        List<Double> c = closes(300, 0.004, 7);
        RhPredictOddsMath.Model m = RhPredictOddsMath.buildModel(c, 18, null, 1);
        double lo = RhPredictOddsMath.probability(m, "above", m.spot() * 0.97, null, null).pYes();
        double mid = RhPredictOddsMath.probability(m, "above", m.spot(), null, null).pYes();
        double hi = RhPredictOddsMath.probability(m, "above", m.spot() * 1.03, null, null).pYes();
        assertTrue(lo > mid && mid > hi);
    }

    @Test
    void betweenEqualsDifferenceOfAbove() {
        List<Double> c = closes(300, 0.004, 7);
        RhPredictOddsMath.Model m = RhPredictOddsMath.buildModel(c, 18, null, 1);
        double lo = m.spot() * 0.99;
        double hi = m.spot() * 1.01;
        double between = RhPredictOddsMath.probability(m, "between", null, lo, hi).pYes();
        double diff = RhPredictOddsMath.probability(m, "above", lo, null, null).pYes()
                - RhPredictOddsMath.probability(m, "above", hi, null, null).pYes();
        assertEquals(diff, between, 1e-9);
    }

    @Test
    void rejectsBadModelInputs() {
        List<Double> c = closes(300, 0.004, 7);
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.buildModel(c.subList(0, 5), 10, null, 1));
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.buildModel(c, 0, null, 1));
        RhPredictOddsMath.Model m = RhPredictOddsMath.buildModel(c, 10, null, 1);
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.probability(m, "above", null, null, null));
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.probability(m, "between", null, 10.0, 5.0));
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.probability(m, "sideways", 1.0, null, null));
    }

    // --- verdict and sizing ---

    @Test
    void buysYesWhenPriceIsBelowOdds() {
        RhPredictOddsMath.Assessment a = RhPredictOddsMath.assess(0.45, 0.30, null, 0, 0.05, 1000.0, 0.02);
        assertEquals("BUY_YES", a.verdict());
        assertTrue(a.stake() <= 20.0);
    }

    @Test
    void buysNoWhenYesIsRich() {
        assertEquals("BUY_NO", RhPredictOddsMath.assess(0.20, 0.35, null, 0, 0.05, null, 0.02).verdict());
    }

    @Test
    void skipsInsideEdgeAndFees() {
        assertEquals("SKIP", RhPredictOddsMath.assess(0.50, 0.48, null, 0, 0.05, null, 0.02).verdict());
        assertEquals("SKIP", RhPredictOddsMath.assess(0.50, 0.44, null, 0.02, 0.05, null, 0.02).verdict());
    }

    @Test
    void noMarketPriceMeansFairValueOnly() {
        RhPredictOddsMath.Assessment a = RhPredictOddsMath.assess(0.5, null, null, 0, 0.05, null, 0.02);
        assertNull(a.verdict());
        assertEquals(50.0, a.fairYesCents(), 1e-9);
    }

    @Test
    void rejectsPricesOutsideOneToNinetyNineCents() {
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.assess(0.5, 1.2, null, 0, 0.05, null, 0.02));
        assertThrows(IllegalArgumentException.class, () -> RhPredictOddsMath.assess(0.5, 0.0, null, 0, 0.05, null, 0.02));
    }

    // --- request parsing ---

    @Test
    void parsesCompactContracts() {
        RhPredictOddsRequest.Contract a = RhPredictOddsRequest.parseContract("above:48,000:30");
        assertEquals("above", a.kind());
        assertEquals(48000.0, a.strike());
        assertEquals(30.0, a.yesPriceCents());
        assertNull(a.noPriceCents());

        RhPredictOddsRequest.Contract b = RhPredictOddsRequest.parseContract("between:46800-48000:35:66");
        assertEquals(46800.0, b.low());
        assertEquals(48000.0, b.high());
        assertEquals(66.0, b.noPriceCents());

        assertNull(RhPredictOddsRequest.parseContract("below:46500").yesPriceCents());
        assertNull(RhPredictOddsRequest.parseContract("below:46500:").yesPriceCents());
    }

    @Test
    void rejectsMalformedContracts() {
        for (String bad : new String[] {null, "", "above", "sideways:1", "above:abc", "between:5", "between:1-2-3", "above:-5", "a:1:2:3:4"}) {
            assertThrows(IllegalArgumentException.class, () -> RhPredictOddsRequest.parseContract(bad), String.valueOf(bad));
        }
    }

    // --- service ---

    @Test
    void pricesContractsAgainstTheFeed() {
        RhPredictOddsService service = new RhPredictOddsService(feed(closes(300, 0.004, 7), 47419));
        RhPredictOddsDto out = service.load(request(above(48000, 20.0), above(46000, null)), FRI_11PM_ET);

        assertEquals(47419.0, out.spot());
        assertEquals(18.0, out.hoursToSettle(), 0.01);
        assertTrue(out.settleTimeEt().endsWith("-05:00"), out.settleTimeEt());
        assertEquals(2, out.contracts().size());
        assertNotNull(out.contracts().get(0).verdict());
        assertNull(out.contracts().get(1).verdict());
        assertTrue(out.contracts().get(1).pYes() > out.contracts().get(0).pYes());
    }

    @Test
    void emptyOrOversizedRequestsAreBadRequests() {
        RhPredictOddsService service = new RhPredictOddsService(feed(closes(300, 0.004, 7), 47419));
        ResponseStatusException empty = assertThrows(
                ResponseStatusException.class,
                () -> service.load(new RhPredictOddsRequest(List.of(), null, 17, 0, 5, null, 0.02, 1), FRI_11PM_ET));
        assertEquals(HttpStatus.BAD_REQUEST, empty.getStatusCode());

        List<RhPredictOddsRequest.Contract> many = new ArrayList<>();
        for (int i = 0; i < RhPredictOddsService.MAX_CONTRACTS + 1; i++) {
            many.add(above(48000, null));
        }
        assertThrows(
                ResponseStatusException.class,
                () -> service.load(new RhPredictOddsRequest(many, null, 17, 0, 5, null, 0.02, 1), FRI_11PM_ET));
    }

    @Test
    void badStrikeOrPriceIsBadRequest() {
        RhPredictOddsService service = new RhPredictOddsService(feed(closes(300, 0.004, 7), 47419));
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class, () -> service.load(request(above(48000, 150.0)), FRI_11PM_ET));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void feedFailureIsBadGateway() {
        RhPredictOddsFeed broken = new RhPredictOddsFeed() {
            @Override
            public List<Double> hourlyCloses() {
                throw new IllegalStateException("down");
            }

            @Override
            public double spot() {
                return 0;
            }
        };
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> new RhPredictOddsService(broken).load(request(above(48000, null)), FRI_11PM_ET));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatusCode());
    }

    @Test
    void pastSettleDateIsBadRequest() {
        RhPredictOddsService service = new RhPredictOddsService(feed(closes(300, 0.004, 7), 47419));
        RhPredictOddsRequest past = new RhPredictOddsRequest(
                List.of(above(48000, null)), LocalDate.of(2026, 12, 1), 17, 0, 5, null, 0.02, 1);
        assertThrows(ResponseStatusException.class, () -> service.load(past, FRI_11PM_ET));
    }
}
