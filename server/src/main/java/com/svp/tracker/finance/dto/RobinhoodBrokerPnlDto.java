package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Realized P&L pulled directly from Robinhood for the Trades ledger. When {@code available} is
 * false the ledger shows no gain/loss figures rather than estimating them.
 */
public record RobinhoodBrokerPnlDto(
        boolean available,
        Instant pulledAt,
        BigDecimal total,
        int closings,
        boolean reconciled,
        List<String> warnings,
        List<RobinhoodBrokerCloseDto> closes,
        List<RobinhoodBrokerAccountPnlDto> accounts) {}
