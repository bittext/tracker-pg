package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * One retirement account's money in and out for a year.
 *
 * <p>Everything you put in counts as a contribution, whether it came from an outside bank or from another of your
 * Robinhood accounts. What Robinhood adds on top (its IRA match) is kept apart and does not count toward the limit.
 *
 * @param annualLimit what you may contribute for the year: {@code standardLimit + catchUpLimit} (no income phase-out)
 * @param standardLimit the IRS limit for everyone
 * @param catchUpLimit the extra amount allowed at age 50 or older by the end of the year, zero otherwise
 * @param ageAtYearEnd your age on December 31 of the year, or null when no birth date is on file
 * @param contributions everything you put in: {@code contributionsFromOwnAccounts + contributionsFromOutside}
 * @param contributionsFromOwnAccounts the part that came from your other Robinhood accounts
 * @param contributionsFromOutside the part that came from banks and other outside accounts (or no source recorded)
 * @param robinhoodMatch what Robinhood contributed on top, such as the IRA match
 * @param remainingRoom {@code annualLimit - contributions}, never below zero
 * @param overLimit how far contributions are above the limit, zero when within it
 * @param transfersOut money moved out to your other Robinhood accounts
 * @param withdrawals money sent out to outside accounts
 * @param netAdded contributions plus the match, minus everything that went out
 */
public record RobinhoodRothContributionsDto(
        int year,
        String accountSuffix,
        String accountLabel,
        BigDecimal annualLimit,
        BigDecimal standardLimit,
        BigDecimal catchUpLimit,
        Integer ageAtYearEnd,
        BigDecimal contributions,
        BigDecimal contributionsFromOwnAccounts,
        BigDecimal contributionsFromOutside,
        BigDecimal robinhoodMatch,
        BigDecimal remainingRoom,
        BigDecimal overLimit,
        BigDecimal transfersOut,
        BigDecimal withdrawals,
        BigDecimal netAdded,
        List<Entry> entries) {

    /**
     * {@code kind} is CONTRIBUTION, ROBINHOOD_MATCH, TRANSFER_OUT or WITHDRAWAL. {@code fromOwnAccount} is true for a
     * contribution that came from another of your Robinhood accounts.
     */
    public record Entry(
            long id,
            LocalDate activityDate,
            String kind,
            String direction,
            BigDecimal amount,
            String counterparty,
            String note,
            boolean fromOwnAccount) {}
}
