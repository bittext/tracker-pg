package com.svp.tracker.finance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "robinhood_rh_period_holding_snapshot")
@Getter
@Setter
@NoArgsConstructor
public class RobinhoodRhPeriodHoldingSnapshot {

    public static final String KIND_MONTH = "MONTH";
    public static final String KIND_YEAR = "YEAR";
    public static final String BASIS_PRIOR_CLOSE = "PRIOR_CLOSE";
    public static final String BASIS_FIRST_AVAILABLE = "FIRST_AVAILABLE";
    public static final String BASIS_MIDNIGHT = "MIDNIGHT";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "period_kind", nullable = false, length = 8)
    private String periodKind;

    @Column(name = "period_start", nullable = false)
    private LocalDate periodStart;

    @Column(name = "account_suffix", nullable = false, length = 8)
    private String accountSuffix;

    @Column(name = "label", nullable = false, length = 128)
    private String label;

    @Column(name = "account_kind", nullable = false, length = 16)
    private String accountKind;

    @Column(name = "source_snapshot_id")
    private Long sourceSnapshotId;

    @Column(name = "source_snapshot_date", nullable = false)
    private LocalDate sourceSnapshotDate;

    @Column(name = "source_snapshot_at", nullable = false)
    private Instant sourceSnapshotAt;

    @Column(name = "opening_basis", nullable = false, length = 24)
    private String openingBasis;

    @Column(name = "total_account_value", nullable = false, precision = 19, scale = 2)
    private BigDecimal totalAccountValue;

    @Column(name = "cash_balance", nullable = false, precision = 19, scale = 2)
    private BigDecimal cashBalance;

    @Column(name = "equity_market_value", nullable = false, precision = 19, scale = 2)
    private BigDecimal equityMarketValue;

    @Column(name = "holdings_json", nullable = false, columnDefinition = "TEXT")
    private String holdingsJson = "[]";

    @Column(name = "captured_at", nullable = false)
    private Instant capturedAt;
}
