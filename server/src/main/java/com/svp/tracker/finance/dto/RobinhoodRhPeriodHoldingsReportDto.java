package com.svp.tracker.finance.dto;

import java.time.LocalDate;
import java.util.List;

/** GET /api/finance/robinhood/holdings-snapshots */
public record RobinhoodRhPeriodHoldingsReportDto(
        int year,
        LocalDate firstSnapshotDate,
        String note,
        RobinhoodRhPeriodHoldingPeriodDto yearStart,
        List<RobinhoodRhPeriodHoldingPeriodDto> months) {}
