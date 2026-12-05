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
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS);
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
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS);
        assertEquals(new BigDecimal("500.00"), dto.remainingRoom());
        assertEquals(new BigDecimal("0.00"), dto.overLimit());
    }

    @Test
    void contributionsAboveTheLimitAreFlagged() {
        var rows = List.of(row("IN", "8000", BANK));
        RobinhoodRothContributionsDto dto =
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS);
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
