package com.svp.tracker.finance.dto;

import java.util.List;

/** Model odds for BTC contracts that settle on the price at a set ET time. Odds from volatility, not a forecast. */
public record RhPredictOddsDto(
        double spot,
        String settleTimeEt,
        double hoursToSettle,
        double sigmaHourPct,
        double oneSigmaMoveUsd,
        int samplesEmpirical,
        List<RhPredictOddsContractDto> contracts,
        String note) {}
