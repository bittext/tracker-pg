package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * One retirement account's money in and out for a year, split into what counts toward the annual contribution
 * limit (deposits from outside accounts) and what does not (moves between your own Robinhood accounts, and
 * withdrawals).
 *
 * @param annualLimit standard IRS limit for the year (no catch-up amount, no income phase-out)
 * @param contributions deposits from outside accounts, which count toward the limit
 * @param remainingRoom {@code annualLimit - contributions}, never below zero
 * @param overLimit how far contributions are above the limit, zero when within it
 * @param transfersIn money moved in from your other Robinhood accounts
 * @param transfersOut money moved out to your other Robinhood accounts
 * @param withdrawals money sent out to outside accounts
 * @param netAdded everything in minus everything out
 */
public record RobinhoodRothContributionsDto(
        int year,
        String accountSuffix,
        String accountLabel,
        BigDecimal annualLimit,
        BigDecimal contributions,
        BigDecimal remainingRoom,
        BigDecimal overLimit,
        BigDecimal transfersIn,
        BigDecimal transfersOut,
        BigDecimal withdrawals,
        BigDecimal netAdded,
        List<Entry> entries) {

    /** {@code kind} is CONTRIBUTION, TRANSFER_IN, TRANSFER_OUT or WITHDRAWAL. */
    public record Entry(
            long id,
            LocalDate activityDate,
            String kind,
            String direction,
            BigDecimal amount,
            String counterparty,
            String note) {}
}
