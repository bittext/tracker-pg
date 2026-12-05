package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The margin picture at one capture: totals plus the per-holding breakdown behind the requirement. */
public record RobinhoodMarginHistoryPointDto(
        Instant capturedAt,
        LocalDate snapshotDate,
        String captureKind,
        BigDecimal portfolioValue,
        BigDecimal equityValue,
        /** Margin used: the negative cash balance as a positive number. */
        BigDecimal marginUsed,
        BigDecimal maintenanceRequirement,
        BigDecimal bufferAmount,
        BigDecimal bufferPercent,
        String riskStatus,
        String riskLabel,
        List<RobinhoodMarginPositionLineDto> lines) {}
