package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.util.List;

/** GET /api/finance/robinhood/margin-watch/history */
public record RobinhoodMarginHistoryDto(
        int year,
        String accountLabel,
        BigDecimal defaultStockRatioPercent,
        BigDecimal defaultOptionRatioPercent,
        List<RobinhoodMarginRatioDto> ratios,
        List<RobinhoodMarginReadingDto> readings,
        /** Oldest first: one daily close per day, then the latest capture. */
        List<RobinhoodMarginHistoryPointDto> points,
        List<String> notes) {}
