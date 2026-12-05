package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record RobinhoodMarginRatioDto(
        String symbol, BigDecimal ratioPercent, String source, String note, Instant updatedAt) {}
