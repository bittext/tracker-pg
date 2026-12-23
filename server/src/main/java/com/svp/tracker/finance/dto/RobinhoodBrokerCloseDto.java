package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * One closing trade from Robinhood's realized P&L hub. {@code matched} is true when it was folded
 * into a listed fill's {@code brokerRealizedPnl}; false closings (expirations, fills missing from
 * the sync) are listed separately so totals still equal Robinhood's.
 *
 * <p>{@code price} is Robinhood's execution price for the close (per share, or per contract in
 * dollars for options). {@code assetType} is {@code "stock"}, {@code "option"} or null when it
 * could not be told. {@code firstBuyAt}/{@code lastBuyAt} come from the matched fill's buys and are
 * null when no buy was found. {@code fillSymbol} (with strike and expiry for options) and
 * {@code orderType} come from the matched fill and are null when there was none.
 */
public record RobinhoodBrokerCloseDto(
        Instant executedAt,
        String accountSuffix,
        String accountLabel,
        String symbol,
        String side,
        BigDecimal quantity,
        BigDecimal realizedPnl,
        boolean matched,
        BigDecimal price,
        String assetType,
        Instant firstBuyAt,
        Instant lastBuyAt,
        String fillSymbol,
        String orderType) {}
