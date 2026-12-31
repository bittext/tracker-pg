package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RobinhoodRhPeriodHoldingAccountDto(
        String accountSuffix,
        String label,
        String accountKind,
        LocalDate sourceDate,
        String openingBasis,
        String sourceNote,
        BigDecimal totalAccountValue,
        BigDecimal cashBalance,
        BigDecimal equityMarketValue,
        BigDecimal holdingsMarketValue,
        List<RobinhoodRhPeriodHoldingDto> holdings) {}
