package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * One closing trade from Robinhood's realized P&L hub. {@code matched} is true when it was folded
 * into a listed fill's {@code brokerRealizedPnl}; false closings (expirations, fills missing from
 * the sync) are listed separately so totals still equal Robinhood's.
 */
public record RobinhoodBrokerCloseDto(
        Instant executedAt,
        String accountSuffix,
        String accountLabel,
        String symbol,
        String side,
        BigDecimal quantity,
        BigDecimal realizedPnl,
        boolean matched) {}
