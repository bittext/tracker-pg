package com.svp.tracker.finance.dto;

import java.math.BigDecimal;

/** One holding's share of the maintenance requirement: value × ratio. */
public record RobinhoodMarginPositionLineDto(
        String symbol,
        /** STOCK or OPTION. */
        String kind,
        BigDecimal quantity,
        BigDecimal price,
        BigDecimal value,
        BigDecimal ratioPercent,
        /** True when no ratio was entered for this symbol and the default was used. */
        boolean ratioIsDefault,
        BigDecimal requirement) {}
