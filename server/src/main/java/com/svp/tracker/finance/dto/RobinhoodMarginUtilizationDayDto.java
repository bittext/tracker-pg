package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * How the Individual account's total market value splits, the way Robinhood's margin page lists it:
 * equity, margin used, and Predictions beside them. Equity plus margin used equals the total.
 */
public record RobinhoodMarginUtilizationDayDto(
        LocalDate date,
        Instant capturedAt,
        /** Everything held, before what is owed: Robinhood's "Total market value". */
        BigDecimal totalMarketValue,
        BigDecimal equity,
        /** Net money Predict has taken from the account; zero or negative. Null when no reading anchors it. */
        BigDecimal predictions,
        BigDecimal marginUsed,
        BigDecimal equityPercent,
        BigDecimal marginPercent,
        /** Predictions as a share of the total, without a sign, as Robinhood shows it. */
        BigDecimal predictionsPercent,
        /** ROBINHOOD when a typed-in reading sits within hours of the capture; otherwise ESTIMATED. */
        String source) {}
