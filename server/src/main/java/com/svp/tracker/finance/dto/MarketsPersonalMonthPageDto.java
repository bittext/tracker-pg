package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.util.List;

public record MarketsPersonalMonthPageDto(
        int year,
        int month,
        BigDecimal receivablesTotal,
        BigDecimal payablesTotal,
        BigDecimal netPicture,
        BigDecimal priorNetPicture,
        BigDecimal netChange,
        int receivablesUpdated,
        int receivablesCount,
        int payablesUpdated,
        int payablesCount,
        List<MarketsPersonalAccountCardDto> receivables,
        List<MarketsPersonalAccountCardDto> payables,
        String report) {}
