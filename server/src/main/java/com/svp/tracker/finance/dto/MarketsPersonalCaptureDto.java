package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MarketsPersonalCaptureDto(
        LocalDate asOf,
        BigDecimal balance,
        String contents,
        boolean hasScreenshot,
        String screenshotFilename,
        LocalDate payBy) {}
