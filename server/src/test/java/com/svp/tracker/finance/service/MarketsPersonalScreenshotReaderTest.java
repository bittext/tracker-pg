package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class MarketsPersonalScreenshotReaderTest {

    @Test
    void chaseCheckingUsesAvailableBalanceNotTheMonthChange() {
        String text =
                """
                Bank accounts
                TOTAL CHECKING (0404)
                $3,354.40
                Available balance
                +$0.00
                Deposits this month
                -$0.00
                Withdrawals this month
                Rewards
                285
                """;

        MarketsPersonalScreenshotReader.Reading reading = MarketsPersonalScreenshotReader.parse(text, "RECEIVABLE");

        assertEquals(0, new BigDecimal("3354.40").compareTo(reading.balance()));
        assertTrue(reading.contents().contains("3,354.40"));
    }

    @Test
    void creditCardUsesCurrentBalanceNotAvailableCredit() {
        String text =
                """
                Current balance
                $842.16
                Available credit
                $4,157.84
                Minimum payment
                $35.00
                """;

        MarketsPersonalScreenshotReader.Reading reading = MarketsPersonalScreenshotReader.parse(text, "PAYABLE");

        assertEquals(0, new BigDecimal("842.16").compareTo(reading.balance()));
    }
}
