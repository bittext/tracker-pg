package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.dto.RobinhoodCashIoExternalFlowDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RobinhoodCashIoExternalFlowTest {

    private static final Map<String, String> LABELS = Map.of(
            "3370", "Individual ••••3370", "2835", "Roth IRA ••••2835", "3550", "Agentic ••••3550");

    @Test
    void onlyMoneyLeavingForOutsideAccountsIsTakenOut() {
        var rows = List.of(
                row("3370", "OUT", "50000", "Chase"),
                row("3370", "OUT", "20000", "chase"),
                row("3370", "OUT", "1000", "Robinhood Coastal Banking ••••6310"),
                row("3370", "OUT", "7000", "Roth IRA ••••2835"),
                row("3550", "OUT", "300", "Individual ••••3370"),
                row("3370", "IN", "5000", "Chase"),
                row("3370", "IN", "2000", "Agentic ••••3550"));
        RobinhoodCashIoExternalFlowDto dto = RobinhoodCashIoExternalFlowService.build(2026, null, null, rows, LABELS);
        assertEquals(new BigDecimal("71000.00"), dto.takenOut());
        assertEquals(3, dto.takenOutCount());
        assertEquals(new BigDecimal("5000.00"), dto.putIn());
        assertEquals(new BigDecimal("66000.00"), dto.netTakenOut());
        assertEquals(new BigDecimal("7300.00"), dto.ownAccountTransfers());
    }

    @Test
    void destinationsAreGroupedIgnoringCaseAndSortedLargestFirst() {
        var rows = List.of(
                row("3370", "OUT", "100", "Robinhood Coastal Banking ••••6310"),
                row("3370", "OUT", "50000", "Chase"),
                row("3370", "OUT", "20000", "chase"));
        var dto = RobinhoodCashIoExternalFlowService.build(2026, null, null, rows, LABELS);
        assertEquals(2, dto.destinations().size());
        assertEquals("Chase", dto.destinations().get(0).name());
        assertEquals(new BigDecimal("70000.00"), dto.destinations().get(0).amount());
        assertEquals(2, dto.destinations().get(0).count());
    }

    @Test
    void outputsWithNoDestinationCountAsTakenOutAndAreFlagged() {
        var rows = List.of(row("3370", "OUT", "400", null), row("3370", "OUT", "100", "  "));
        var dto = RobinhoodCashIoExternalFlowService.build(2026, 3, "3370", rows, LABELS);
        assertEquals(new BigDecimal("500.00"), dto.takenOut());
        assertEquals(2, dto.unrecordedDestinationCount());
        assertEquals(RobinhoodCashIoExternalFlowService.NOT_RECORDED, dto.destinations().get(0).name());
    }

    @Test
    void moreComingInThanGoingOutGivesANegativeNet() {
        var rows = List.of(row("3370", "OUT", "100", "Chase"), row("3370", "IN", "900", "Chase"));
        var dto = RobinhoodCashIoExternalFlowService.build(2026, null, null, rows, LABELS);
        assertEquals(new BigDecimal("-800.00"), dto.netTakenOut());
    }

    @Test
    void robinhoodsMatchIsNotMoneyFromABank() {
        var rows = List.of(row("2835", "IN", "56", "Robinhood IRA match"), row("2835", "IN", "500", "Chase"));
        var dto = RobinhoodCashIoExternalFlowService.build(2026, null, null, rows, LABELS);
        assertEquals(new BigDecimal("500.00"), dto.putIn());
    }

    private static RobinhoodAccountCashIo row(String suffix, String direction, String amount, String counterparty) {
        var r = new RobinhoodAccountCashIo();
        r.setAccountSuffix(suffix);
        r.setActivityDate(LocalDate.of(2026, 3, 10));
        r.setDirection(direction);
        r.setAmount(new BigDecimal(amount));
        r.setCounterparty(counterparty);
        return r;
    }
}
