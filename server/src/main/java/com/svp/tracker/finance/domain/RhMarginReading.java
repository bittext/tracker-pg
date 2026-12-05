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

/** Figures typed in from Robinhood's margin page, kept to check and tune the app's own estimate. */
@Entity
@Table(name = "rh_margin_reading")
@Getter
@Setter
@NoArgsConstructor
public class RhMarginReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "account_suffix", nullable = false, length = 8)
    private String accountSuffix = "3370";

    @Column(name = "read_at", nullable = false)
    private Instant readAt;

    @Column(name = "portfolio_value", precision = 19, scale = 2)
    private BigDecimal portfolioValue;

    @Column(name = "maintenance_requirement", precision = 19, scale = 2)
    private BigDecimal maintenanceRequirement;

    @Column(name = "buffer_amount", precision = 19, scale = 2)
    private BigDecimal bufferAmount;

    @Column(name = "buffer_percent", precision = 8, scale = 2)
    private BigDecimal bufferPercent;

    @Column(name = "margin_used", precision = 19, scale = 2)
    private BigDecimal marginUsed;

    @Column(name = "margin_available", precision = 19, scale = 2)
    private BigDecimal marginAvailable;

    /** Predictions (event contracts) balance shown beside Equity and Margin used; may be negative. */
    @Column(name = "predictions_value", precision = 19, scale = 2)
    private BigDecimal predictionsValue;

    /** Buying power as Robinhood shows it: about four times the excess equity. */
    @Column(name = "buying_power", precision = 19, scale = 2)
    private BigDecimal buyingPower;

    /** Options, futures and crypto buying power: the excess equity itself, with no margin multiplier. */
    @Column(name = "cash_buying_power", precision = 19, scale = 2)
    private BigDecimal cashBuyingPower;

    /** Cash balance; negative when money is borrowed. */
    @Column(name = "cash_balance", precision = 19, scale = 2)
    private BigDecimal cashBalance;

    /** Robinhood's "Total margin" / total market value at the reading: equity plus margin used. */
    @Column(name = "total_market_value", precision = 19, scale = 2)
    private BigDecimal totalMarketValue;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
