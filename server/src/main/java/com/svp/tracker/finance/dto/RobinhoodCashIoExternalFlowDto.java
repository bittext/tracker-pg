package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Money that crossed the edge of your Robinhood accounts in a period: sent out to banks and other outside
 * accounts, and brought in from them. Moves between your own Robinhood accounts are left out of both.
 *
 * @param month null for the whole year
 * @param accountSuffix null for every account
 * @param takenOut total sent to banks and outside accounts
 * @param putIn total received from banks and outside accounts
 * @param netTakenOut {@code takenOut - putIn}; negative when more came in than went out
 * @param ownAccountTransfers total moved between your own accounts (informational, not counted above)
 * @param unrecordedDestinationCount outputs with no destination saved; they are counted as taken out
 */
public record RobinhoodCashIoExternalFlowDto(
        int year,
        Integer month,
        String accountSuffix,
        BigDecimal takenOut,
        BigDecimal putIn,
        BigDecimal netTakenOut,
        BigDecimal ownAccountTransfers,
        int takenOutCount,
        int unrecordedDestinationCount,
        List<Destination> destinations) {

    /** Where the taken-out money went, largest first. */
    public record Destination(String name, BigDecimal amount, int count) {}
}
