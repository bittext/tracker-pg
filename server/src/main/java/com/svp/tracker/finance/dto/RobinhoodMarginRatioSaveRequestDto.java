package com.svp.tracker.finance.dto;

import java.math.BigDecimal;

public record RobinhoodMarginRatioSaveRequestDto(String symbol, BigDecimal ratioPercent, String note) {}
