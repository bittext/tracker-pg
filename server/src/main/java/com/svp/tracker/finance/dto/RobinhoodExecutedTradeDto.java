package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

/** One filled Robinhood buy or sell from the Agentic synced-order history. */
public record RobinhoodExecutedTradeDto(
        String symbol,
        String side,
        String orderType,
        BigDecimal quantity,
        BigDecimal averagePrice,
        BigDecimal notional,
        String state,
        Instant executedAt,
        String accountSuffix,
        String accountLabel,
        BigDecimal realizedPnl,
        BigDecimal realizedPnlPercent,
        /** Robinhood's realized P&L for the closing trade(s) matched to this fill; null if none. */
        BigDecimal brokerRealizedPnl,
        /** Oldest buy this sell was matched against (FIFO over synced buys); null when none found. */
        Instant firstBuyAt,
        /** Newest buy this sell was matched against; equals firstBuyAt for a single buy. */
        Instant lastBuyAt) {}
