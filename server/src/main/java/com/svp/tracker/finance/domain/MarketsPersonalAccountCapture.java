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
@Table(name = "markets_personal_account_capture")
@Getter
@Setter
@NoArgsConstructor
public class MarketsPersonalAccountCapture {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "as_of", nullable = false)
    private LocalDate asOf;

    @Column(precision = 19, scale = 2)
    private BigDecimal balance;

    @Column(name = "pay_by")
    private LocalDate payBy;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contents = "";

    @Column(name = "screenshot_key", columnDefinition = "TEXT")
    private String screenshotKey;

    @Column(name = "screenshot_content_type", columnDefinition = "TEXT")
    private String screenshotContentType;

    @Column(name = "screenshot_filename", columnDefinition = "TEXT")
    private String screenshotFilename;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
