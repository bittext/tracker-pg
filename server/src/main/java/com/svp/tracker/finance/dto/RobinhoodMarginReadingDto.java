package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record RobinhoodMarginReadingDto(
        Long id,
        Instant readAt,
        BigDecimal portfolioValue,
        BigDecimal maintenanceRequirement,
        BigDecimal bufferAmount,
        BigDecimal bufferPercent,
        BigDecimal marginUsed,
        BigDecimal marginAvailable,
        BigDecimal predictionsValue,
        String note) {}
