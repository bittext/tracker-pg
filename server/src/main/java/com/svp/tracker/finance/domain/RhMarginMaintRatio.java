package com.svp.tracker.finance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Maintenance ratio Robinhood applies to one stock in the Individual account (for example SNDK 30%). */
@Entity
@Table(name = "rh_margin_maint_ratio")
@Getter
@Setter
@NoArgsConstructor
public class RhMarginMaintRatio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "account_suffix", nullable = false, length = 8)
    private String accountSuffix = "3370";

    @Column(name = "symbol", nullable = false, length = 32)
    private String symbol;

    @Column(name = "ratio_percent", nullable = false, precision = 6, scale = 2)
    private BigDecimal ratioPercent;

    @Column(name = "source", nullable = false, length = 16)
    private String source = "ENTERED";

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
