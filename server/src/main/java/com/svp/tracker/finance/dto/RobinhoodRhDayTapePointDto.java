package com.svp.tracker.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * One hourly (or scheduled) pull on an account, with the cash/equity change and the holdings that moved
 * since the prior pull — fills, transfers, and mark changes that explain the value swing.
 */
public record RobinhoodRhDayTapePointDto(
        long snapshotId,
        Instant snapshotAt,
        String captureKind,
        BigDecimal totalAccountValue,
        BigDecimal cashBalance,
        BigDecimal equityMarketValue,
        BigDecimal valueChange,
        BigDecimal cashBalanceChange,
        BigDecimal equityMarketValueChange,
        List<RobinhoodRhDailyTradeDto> trades,
        /** Qty hops and mark moves that matter for the value change (largest first). */
        List<RobinhoodRhDailySnapshotHoldingDto> holdingMoves,
        List<RobinhoodRhCashFlowEventDto> flows) {}
