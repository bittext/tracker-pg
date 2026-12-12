package com.svp.tracker.finance.service;

import com.svp.tracker.finance.dto.RhPredictOddsContractDto;
import com.svp.tracker.finance.dto.RhPredictOddsDto;
import com.svp.tracker.finance.dto.RhPredictOddsRequest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Prices BTC "price at 5 PM ET" Predict contracts. Read-only: never places an order. */
@Service
@RequiredArgsConstructor
@Slf4j
public class RhPredictOddsService {

    static final int MAX_CONTRACTS = 12;

    private final RhPredictOddsFeed feed;

    public RhPredictOddsDto load(RhPredictOddsRequest request) {
        return load(request, Instant.now());
    }

    RhPredictOddsDto load(RhPredictOddsRequest request, Instant now) {
        if (request == null || request.contracts() == null || request.contracts().isEmpty()) {
            throw bad("Add at least one contract.");
        }
        if (request.contracts().size() > MAX_CONTRACTS) {
            throw bad("At most " + MAX_CONTRACTS + " contracts at a time.");
        }
        if (request.settleHourEt() < 0 || request.settleHourEt() > 23) {
            throw bad("Settle hour must be 0 to 23.");
        }
        ZonedDateTime settle = RhPredictOddsMath.nextSettle(now, request.settleDate(), request.settleHourEt());
        double hours = Duration.between(now, settle.toInstant()).toMillis() / 3_600_000.0;
        if (hours <= 0) {
            throw bad("That settle time has already passed.");
        }

        List<Double> closes;
        double spot;
        try {
            closes = feed.hourlyCloses();
            spot = feed.spot();
        } catch (RuntimeException ex) {
            log.warn("Predict odds price feed failed: {}", ex.toString());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "BTC price feed is unavailable. Try again shortly.");
        }

        try {
            RhPredictOddsMath.Model model = RhPredictOddsMath.buildModel(closes, hours, spot, request.volMultiplier());
            double fee = request.feeCents() / 100.0;
            double minEdge = request.minEdgeCents() / 100.0;
            List<RhPredictOddsContractDto> rows = new ArrayList<>();
            for (RhPredictOddsRequest.Contract c : request.contracts()) {
                rows.add(price(model, c, fee, minEdge, request));
            }
            return new RhPredictOddsDto(
                    RhPredictOddsMath.round(model.spot(), 2),
                    settle.toOffsetDateTime().toString(),
                    RhPredictOddsMath.round(hours, 2),
                    RhPredictOddsMath.round(model.sigmaHour() * 100, 3),
                    Math.round(model.spot() * model.sigmaHorizon()),
                    model.empirical().length,
                    rows,
                    "Odds from recent volatility, not a forecast. Skip anything inside the minimum edge.");
        } catch (IllegalArgumentException ex) {
            throw bad(ex.getMessage());
        }
    }

    private static RhPredictOddsContractDto price(
            RhPredictOddsMath.Model model,
            RhPredictOddsRequest.Contract c,
            double fee,
            double minEdge,
            RhPredictOddsRequest request) {
        RhPredictOddsMath.Prob prob = RhPredictOddsMath.probability(model, c.kind(), c.strike(), c.low(), c.high());
        RhPredictOddsMath.Assessment a = RhPredictOddsMath.assess(
                prob.pYes(),
                cents(c.yesPriceCents()),
                cents(c.noPriceCents()),
                fee,
                minEdge,
                request.bankroll(),
                request.maxFraction());
        return new RhPredictOddsContractDto(
                c.kind().toLowerCase(),
                c.strike(),
                c.low(),
                c.high(),
                RhPredictOddsMath.round(prob.pYes(), 4),
                RhPredictOddsMath.round(prob.pNormal(), 4),
                prob.pEmpirical() == null ? null : RhPredictOddsMath.round(prob.pEmpirical(), 4),
                a.fairYesCents(),
                a.fairNoCents(),
                c.yesPriceCents(),
                c.noPriceCents(),
                a.evYes(),
                a.evNo(),
                a.verdict(),
                a.bestEv(),
                a.kellyFraction(),
                a.stake(),
                a.contracts());
    }

    private static Double cents(Double value) {
        return value == null ? null : value / 100.0;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
