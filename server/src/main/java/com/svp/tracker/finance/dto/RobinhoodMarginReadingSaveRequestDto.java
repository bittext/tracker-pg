package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record RobinhoodMarginReadingSaveRequestDto(
        /** Defaults to now when omitted. */
        Instant readAt,
        BigDecimal portfolioValue,
        BigDecimal maintenanceRequirement,
        BigDecimal bufferAmount,
        BigDecimal bufferPercent,
        BigDecimal marginUsed,
        BigDecimal marginAvailable,
        BigDecimal predictionsValue,
        BigDecimal buyingPower,
        BigDecimal cashBuyingPower,
        BigDecimal cashBalance,
        BigDecimal totalMarketValue,
        String note) {}
