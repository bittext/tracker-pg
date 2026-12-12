package com.svp.tracker.finance.dto;

/** One priced contract. Edge and sizing fields are null until a market price is given. */
public record RhPredictOddsContractDto(
        String kind,
        Double strike,
        Double low,
        Double high,
        double pYes,
        double pNormal,
        Double pEmpirical,
        double fairYesCents,
        double fairNoCents,
        Double yesPriceCents,
        Double noPriceCents,
        Double evYes,
        Double evNo,
        String verdict,
        Double bestEv,
        Double kellyQuarterFraction,
        Double suggestedStake,
        Integer suggestedContracts) {}
