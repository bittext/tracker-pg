package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record MarketsPersonalAccountCardDto(
        long id,
        String side,
        String kind,
        String name,
        String institution,
        String last4,
        String notes,
        BigDecimal balance,
        BigDecimal priorBalance,
        BigDecimal change,
        LocalDate asOf,
        String contents,
        boolean hasScreenshot,
        String screenshotFilename,
        LocalDate payBy,
        List<MarketsPersonalCaptureDto> history) {}
