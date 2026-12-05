package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.dto.RobinhoodRothContributionsDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RobinhoodRothContributionsTest {

    private static final String BANK = "Robinhood Coastal Banking ••••6310";
    private static final Map<String, String> LABELS = Map.of(
            "2835", "Roth IRA ••••2835", "3370", "Individual ••••3370");

    @Test
    void everythingYouPutInIsAContributionWhereverItCameFrom() {
        for (String source : new String[] {BANK, "Chase", null, "Individual ••••3370", "Robinhood account ••••3370", "Another Robinhood account"}) {
            assertEquals(
                    RobinhoodRothContributionsService.CONTRIBUTION,
                    RobinhoodRothContributionsService.classify(row("IN", "500", source), "2835", LABELS),
                    String.valueOf(source));
        }
    }

    @Test
    void whatRobinhoodAddsOnTopIsKeptApart() {
        assertEquals(
                RobinhoodRothContributionsService.ROBINHOOD_MATCH,
                RobinhoodRothContributionsService.classify(row("IN", "50", "Robinhood IRA match"), "2835", LABELS));
        var noted = row("IN", "50", null);
        noted.setNote("IRA Match 1%");
        assertEquals(
                RobinhoodRothContributionsService.ROBINHOOD_MATCH,
                RobinhoodRothContributionsService.classify(noted, "2835", LABELS));
        assertFalse(RobinhoodRothContributionsService.isRobinhoodMatch(row("OUT", "50", "Robinhood IRA match")));
    }

    @Test
    void moneyLeavingToYourOwnAccountsIsATransferOutAndToOutsideAccountsAWithdrawal() {
        assertEquals(
                RobinhoodRothContributionsService.TRANSFER_OUT,
                RobinhoodRothContributionsService.classify(row("OUT", "200", "Individual ••••3370"), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.WITHDRAWAL,
                RobinhoodRothContributionsService.classify(row("OUT", "200", BANK), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.WITHDRAWAL,
                RobinhoodRothContributionsService.classify(row("OUT", "200", null), "2835", LABELS));
    }

    @Test
    void aBankWithMaskedNumberIsNotOneOfYourAccounts() {
        assertFalse(RobinhoodRothContributionsService.isOwnAccount(BANK, "2835", LABELS));
        assertTrue(RobinhoodRothContributionsService.isOwnAccount("Roth IRA", "3370", LABELS));
    }

    @Test
    void summaryCountsTransfersFromYourAccountsAsContributionsAndShowsTheMatchSeparately() {
        var rows = List.of(
                row("IN", "585.77", null),
                row("IN", "5000", "Robinhood account ••••3370"),
                row("IN", "56", "Robinhood IRA match"),
                row("OUT", "400", "Individual ••••3370"),
                row("OUT", "100", BANK));
        RobinhoodRothContributionsDto dto =
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS, null);
        assertEquals(new BigDecimal("7500.00"), dto.annualLimit());
        assertEquals(new BigDecimal("5585.77"), dto.contributions());
        assertEquals(new BigDecimal("5000.00"), dto.contributionsFromOwnAccounts());
        assertEquals(new BigDecimal("585.77"), dto.contributionsFromOutside());
        assertEquals(new BigDecimal("56.00"), dto.robinhoodMatch());
        assertEquals(new BigDecimal("1914.23"), dto.remainingRoom());
        assertEquals(new BigDecimal("0.00"), dto.overLimit());
        assertEquals(new BigDecimal("400.00"), dto.transfersOut());
        assertEquals(new BigDecimal("100.00"), dto.withdrawals());
        assertEquals(new BigDecimal("5141.77"), dto.netAdded());
        assertEquals(5, dto.entries().size());
        assertTrue(dto.entries().get(1).fromOwnAccount());
        assertFalse(dto.entries().get(0).fromOwnAccount());
    }

    @Test
    void theMatchDoesNotUseUpContributionRoom() {
        var rows = List.of(row("IN", "7000", BANK), row("IN", "500", "Robinhood IRA match"));
        RobinhoodRothContributionsDto dto =
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS, null);
        assertEquals(new BigDecimal("500.00"), dto.remainingRoom());
        assertEquals(new BigDecimal("0.00"), dto.overLimit());
    }

    @Test
    void contributionsAboveTheLimitAreFlagged() {
        var rows = List.of(row("IN", "8000", BANK));
        RobinhoodRothContributionsDto dto =
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS, null);
        assertEquals(new BigDecimal("0.00"), dto.remainingRoom());
        assertEquals(new BigDecimal("500.00"), dto.overLimit());
    }

    @Test
    void limitFollowsTheYearAndFallsBackToTheLatestKnown() {
        assertEquals(new BigDecimal("7000"), RobinhoodRothContributionsService.annualLimit(2024));
        assertEquals(new BigDecimal("7500"), RobinhoodRothContributionsService.annualLimit(2026));
        assertEquals(new BigDecimal("7500"), RobinhoodRothContributionsService.annualLimit(2030));
        assertEquals(new BigDecimal("6000"), RobinhoodRothContributionsService.annualLimit(2019));
    }

    @Test
    void catchUpAppliesOnceYouTurnFiftyByTheEndOfTheYear() {
        var rows = List.of(row("IN", "7600", null));
        // Turns 50 on Dec 31, 2026: still counts for 2026.
        RobinhoodRothContributionsDto at50 = RobinhoodRothContributionsService.build(
                2026, "2835", "Roth IRA ••••2835", rows, LABELS, LocalDate.of(1976, 12, 31));
        assertEquals(50, at50.ageAtYearEnd());
        assertEquals(new BigDecimal("7500.00"), at50.standardLimit());
        assertEquals(new BigDecimal("1100.00"), at50.catchUpLimit());
        assertEquals(new BigDecimal("8600.00"), at50.annualLimit());
        assertEquals(new BigDecimal("1000.00"), at50.remainingRoom());
        assertEquals(new BigDecimal("0.00"), at50.overLimit());
        // Turns 50 on Jan 1, 2027: still 49 at the end of 2026.
        RobinhoodRothContributionsDto at49 = RobinhoodRothContributionsService.build(
                2026, "2835", "Roth IRA ••••2835", rows, LABELS, LocalDate.of(1977, 1, 1));
        assertEquals(49, at49.ageAtYearEnd());
        assertEquals(new BigDecimal("0.00"), at49.catchUpLimit());
        assertEquals(new BigDecimal("7500.00"), at49.annualLimit());
        assertEquals(new BigDecimal("100.00"), at49.overLimit());
    }

    @Test
    void noBirthDateMeansNoCatchUp() {
        assertEquals(null, RobinhoodRothContributionsService.ageAtYearEnd(null, 2026));
        assertEquals(BigDecimal.ZERO, RobinhoodRothContributionsService.catchUpLimit(2026, null));
        assertEquals(new BigDecimal("1000"), RobinhoodRothContributionsService.catchUpLimit(2025, 60));
        assertEquals(new BigDecimal("1100"), RobinhoodRothContributionsService.catchUpLimit(2027, 60));
    }

    private static RobinhoodAccountCashIo row(String direction, String amount, String counterparty) {
        var r = new RobinhoodAccountCashIo();
        r.setAccountSuffix("2835");
        r.setActivityDate(LocalDate.of(2026, 3, 10));
        r.setDirection(direction);
        r.setAmount(new BigDecimal(amount));
        r.setCounterparty(counterparty);
        return r;
    }
}
