package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.dto.RhMarginSnapshotMoneyRow;
import com.svp.tracker.finance.dto.RhScheduledTotalRow;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RobinhoodRhDailySnapshotRepository extends JpaRepository<RobinhoodRhDailySnapshot, Long> {

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
            long ownerUserId, LocalDate from, LocalDate to);

    Optional<RobinhoodRhDailySnapshot> findByOwnerUserIdAndSnapshotDateAndAccountSuffixAndCaptureKind(
            long ownerUserId, LocalDate snapshotDate, String accountSuffix, String captureKind);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndAccountSuffixAndSnapshotDateOrderBySnapshotAtAsc(
            long ownerUserId, String accountSuffix, LocalDate snapshotDate);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdAndAccountSuffixAndCaptureKindOrderBySnapshotDateDesc(
            long ownerUserId, String accountSuffix, String captureKind);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdAndAccountSuffixAndCaptureKindAndSnapshotDateLessThanOrderBySnapshotDateDesc(
            long ownerUserId, String accountSuffix, String captureKind, LocalDate beforeDate);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdAndAccountSuffixAndCaptureKindAndSnapshotDateLessThanEqualOrderBySnapshotDateDesc(
            long ownerUserId, String accountSuffix, String captureKind, LocalDate asOfDate);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdAndAccountSuffixAndSnapshotAtLessThanOrderBySnapshotAtDesc(
            long ownerUserId, String accountSuffix, Instant beforeAt);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndAccountSuffixAndCaptureKindAndSnapshotDateBetweenOrderBySnapshotDateAsc(
            long ownerUserId, String accountSuffix, String captureKind, LocalDate from, LocalDate to);

    Optional<RobinhoodRhDailySnapshot> findByIdAndOwnerUserId(long id, long ownerUserId);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndAccountSuffixAndSnapshotAtAndCaptureKind(
            long ownerUserId, String accountSuffix, Instant snapshotAt, String captureKind);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndSnapshotAtAndCaptureKind(
            long ownerUserId, Instant snapshotAt, String captureKind);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdOrderBySnapshotAtDescIdDesc(long ownerUserId);

    Optional<RobinhoodRhDailySnapshot> findTopByOwnerUserIdAndAccountSuffixOrderBySnapshotAtDescIdDesc(
            long ownerUserId, String accountSuffix);

    @Query("SELECT COUNT(s) FROM RobinhoodRhDailySnapshot s WHERE s.ownerUserId = :ownerUserId")
    long countByOwnerUserId(@Param("ownerUserId") long ownerUserId);

    /** Scheduled close totals only — avoids loading holdings_json / trades_json for lookback ranges. */
    @Query(
            """
            SELECT new com.svp.tracker.finance.dto.RhScheduledTotalRow(
                s.snapshotDate, s.accountSuffix, s.totalAccountValue)
            FROM RobinhoodRhDailySnapshot s
            WHERE s.ownerUserId = :ownerUserId
              AND s.snapshotDate BETWEEN :from AND :to
              AND s.captureKind = 'SCHEDULED'
            ORDER BY s.snapshotDate DESC, s.accountSuffix ASC
            """)
    List<RhScheduledTotalRow> findScheduledTotalsBetween(
            @Param("ownerUserId") long ownerUserId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);

    /** Scheduled closes with their holdings, for working out how open positions' paper gains moved. */
    @Query(
            """
            SELECT s.snapshotDate AS snapshotDate, s.accountSuffix AS accountSuffix, s.holdingsJson AS holdingsJson
            FROM RobinhoodRhDailySnapshot s
            WHERE s.ownerUserId = :ownerUserId
              AND s.snapshotDate BETWEEN :from AND :to
              AND s.captureKind = 'SCHEDULED'
            ORDER BY s.snapshotDate ASC
            """)
    List<HoldingsRow> findScheduledHoldingsBetween(
            @Param("ownerUserId") long ownerUserId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** One scheduled close's holdings. */
    interface HoldingsRow {
        LocalDate getSnapshotDate();

        String getAccountSuffix();

        String getHoldingsJson();
    }

    /** Scheduled close totals for one account suffix, ascending by date (slap-point series). */
    @Query(
            """
            SELECT new com.svp.tracker.finance.dto.RhScheduledTotalRow(
                s.snapshotDate, s.accountSuffix, s.totalAccountValue)
            FROM RobinhoodRhDailySnapshot s
            WHERE s.ownerUserId = :ownerUserId
              AND s.accountSuffix = :accountSuffix
              AND s.captureKind = 'SCHEDULED'
            ORDER BY s.snapshotDate ASC
            """)
    List<RhScheduledTotalRow> findScheduledTotalsForSuffixAsc(
            @Param("ownerUserId") long ownerUserId, @Param("accountSuffix") String accountSuffix);

    /** Scheduled close totals for every account, ascending by date (first-million live net). */
    @Query(
            """
            SELECT new com.svp.tracker.finance.dto.RhScheduledTotalRow(
                s.snapshotDate, s.accountSuffix, s.totalAccountValue)
            FROM RobinhoodRhDailySnapshot s
            WHERE s.ownerUserId = :ownerUserId
              AND s.captureKind = 'SCHEDULED'
            ORDER BY s.snapshotDate ASC, s.accountSuffix ASC
            """)
    List<RhScheduledTotalRow> findScheduledTotalsAsc(@Param("ownerUserId") long ownerUserId);

    /**
     * Latest capture per account (hourly, manual, or 9 PM close) for open-period endings. One ordered pass over
     * idx_rh_daily_snapshot_owner_suffix_at; a correlated MAX() per row was far slower on thousands of rows.
     */
    @Query(
            value =
                    """
                    SELECT DISTINCT ON (account_suffix) snapshot_date, account_suffix, total_account_value
                    FROM robinhood_rh_daily_snapshot
                    WHERE owner_user_id = :ownerUserId
                    ORDER BY account_suffix, snapshot_at DESC
                    """,
            nativeQuery = true)
    List<Object[]> findLatestTotalsBySuffixRaw(@Param("ownerUserId") long ownerUserId);

    default List<RhScheduledTotalRow> findLatestTotalsBySuffix(long ownerUserId) {
        return findLatestTotalsBySuffixRaw(ownerUserId).stream()
                .map(r -> new RhScheduledTotalRow(
                        r[0] instanceof java.sql.Date d ? d.toLocalDate() : (LocalDate) r[0],
                        (String) r[1],
                        r[2] instanceof java.math.BigDecimal b ? b : new java.math.BigDecimal(r[2].toString())))
                .toList();
    }

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndSnapshotDateAndCaptureKind(
            long ownerUserId, LocalDate snapshotDate, String captureKind);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndCaptureKindOrderBySnapshotDateAscSnapshotAtAsc(
            long ownerUserId, String captureKind);

    List<RobinhoodRhDailySnapshot> findByOwnerUserIdAndSnapshotDateInOrderBySnapshotAtAsc(
            long ownerUserId, Collection<LocalDate> snapshotDates);

    /** Scheduled closes for one suffix without holdings / trades JSON. */
    @Query(
            """
            SELECT new com.svp.tracker.finance.dto.RhMarginSnapshotMoneyRow(
                s.snapshotAt, s.snapshotDate, s.captureKind, s.cashBalance, s.equityMarketValue, s.totalAccountValue)
            FROM RobinhoodRhDailySnapshot s
            WHERE s.ownerUserId = :ownerUserId
              AND s.accountSuffix = :accountSuffix
              AND s.captureKind = 'SCHEDULED'
              AND s.snapshotDate BETWEEN :from AND :to
            ORDER BY s.snapshotAt ASC
            """)
    List<RhMarginSnapshotMoneyRow> findScheduledMoneyForSuffixBetween(
            @Param("ownerUserId") long ownerUserId,
            @Param("accountSuffix") String accountSuffix,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);
}
