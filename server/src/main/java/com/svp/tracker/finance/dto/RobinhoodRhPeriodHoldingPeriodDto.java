package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RobinhoodRhPeriodHoldingPeriodDto(
        String periodKind,
        LocalDate periodStart,
        String title,
        String sourceNote,
        BigDecimal combinedValue,
        BigDecimal combinedCash,
        int holdingCount,
        boolean available,
        List<RobinhoodRhPeriodHoldingAccountDto> accounts) {}
