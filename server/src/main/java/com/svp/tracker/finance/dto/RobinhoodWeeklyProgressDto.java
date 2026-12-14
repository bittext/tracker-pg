package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Realized stocks and options by week and by month, beside how the S&P 500, NASDAQ 100 and semiconductors
 * (SMH) moved. Realized results come from Robinhood's closing trades, so open positions are not included.
 */
public record RobinhoodWeeklyProgressDto(
        boolean available, int year, List<String> warnings, List<Period> weeks, List<Period> months) {

    /**
     * One week (start is its Monday) or one month (start is its first day). The market figures are percent
     * moves: last close in the period against the last close before it; null when there was no trading.
     */
    public record Period(
            LocalDate start,
            Double spx,
            Double ndx,
            Double smh,
            boolean partial,
            List<AccountPnl> accounts) {}

    /**
     * What happened in the period for one account: realized stocks and options, realized prediction-market
     * contracts, and how much the paper gain or loss on open positions moved ({@code openChange}; null when
     * there was no earlier close to compare with).
     */
    public record AccountPnl(
            String accountSuffix, BigDecimal stocks, BigDecimal options, BigDecimal predictions, BigDecimal openChange) {}
}
