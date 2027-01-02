package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MarketsPersonalMonthWriteDto(BigDecimal balance, LocalDate asOf, String contents, LocalDate payBy) {}
