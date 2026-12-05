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
    void depositsFromOutsideAccountsAreContributions() {
        assertEquals(
                RobinhoodRothContributionsService.CONTRIBUTION,
                RobinhoodRothContributionsService.classify(row("IN", "500", BANK), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.CONTRIBUTION,
                RobinhoodRothContributionsService.classify(row("IN", "500", "Chase"), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.CONTRIBUTION,
                RobinhoodRothContributionsService.classify(row("IN", "500", null), "2835", LABELS));
    }

    @Test
    void movesBetweenYourOwnAccountsAreTransfers() {
        assertEquals(
                RobinhoodRothContributionsService.TRANSFER_IN,
                RobinhoodRothContributionsService.classify(row("IN", "1000", "Individual ••••3370"), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.TRANSFER_IN,
                RobinhoodRothContributionsService.classify(row("IN", "1000", "Robinhood account ••••3370"), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.TRANSFER_IN,
                RobinhoodRothContributionsService.classify(row("IN", "1000", "Another Robinhood account"), "2835", LABELS));
        assertEquals(
                RobinhoodRothContributionsService.TRANSFER_OUT,
                RobinhoodRothContributionsService.classify(row("OUT", "200", "Individual ••••3370"), "2835", LABELS));
    }

    @Test
    void outputsToOutsideAccountsAreWithdrawals() {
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
    void summaryTotalsSplitContributionsFromTransfersAndTrackRoomAgainstTheLimit() {
        var rows = List.of(
                row("IN", "3000", BANK),
                row("IN", "1500", BANK),
                row("IN", "2000", "Individual ••••3370"),
                row("OUT", "400", "Individual ••••3370"),
                row("OUT", "100", BANK));
        RobinhoodRothContributionsDto dto =
                RobinhoodRothContributionsService.build(2026, "2835", "Roth IRA ••••2835", rows, LABELS);
        assertEquals(new BigDecimal("7500.00"), dto.annualLimit());
        assertEquals(new BigDecimal("4500.00"), dto.contributions());
        assertEquals(new BigDecimal("3000.00"), dto.remainingRoom());
        assertEquals(new BigDecimal("0.00"), dto.overLimit());
        assertEquals(new BigDecimal("2000.00"), dto.transfersIn());
        assertEquals(new BigDecimal("400.00"), dto.transfersOut());
        assertEquals(new BigDecimal("100.00"), dto.withdrawals());
        assertEquals(new BigDecimal("6000.00"), dto.netAdded());
        assertEquals(5, dto.entries().size());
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
