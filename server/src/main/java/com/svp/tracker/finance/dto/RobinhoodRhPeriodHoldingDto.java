package com.svp.tracker.finance.dto;

import java.math.BigDecimal;

/** One saved position inside a month-start or year-start holdings snapshot. */
public record RobinhoodRhPeriodHoldingDto(
        String name,
        String detail,
        String symbol,
        String positionType,
        BigDecimal quantity,
        BigDecimal averageBuyPrice,
        BigDecimal currentUnitPrice,
        BigDecimal marketValue,
        BigDecimal costBasis,
        BigDecimal unrealizedPnL) {}
