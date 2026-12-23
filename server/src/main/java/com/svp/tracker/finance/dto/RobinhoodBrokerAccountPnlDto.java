package com.svp.tracker.finance.dto;

import java.math.BigDecimal;

/**
 * Robinhood's own realized figures for one account over the pull's window. {@code windowRate} is
 * Robinhood's realized return as a fraction (0.0079 = 0.79%); null when Robinhood did not send it.
 */
public record RobinhoodBrokerAccountPnlDto(
        String accountSuffix,
        String accountLabel,
        BigDecimal windowTotal,
        BigDecimal windowRate,
        int windowClosings,
        boolean reconciled) {}
