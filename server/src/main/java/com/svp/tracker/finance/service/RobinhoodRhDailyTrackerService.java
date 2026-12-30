package com.svp.tracker.finance.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.auth.repository.AppUserRepository;
import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.config.RobinhoodAgenticProperties;
import com.svp.tracker.config.RobinhoodRhDailyTrackerProperties;
import com.svp.tracker.finance.domain.RhDailyTrackerAlertEvent;
import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.domain.RobinhoodAgenticSyncedOrder;
import com.svp.tracker.finance.domain.RobinhoodRhDailyCaptureKind;
import com.svp.tracker.finance.domain.RobinhoodRhDailyDayNote;
import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.dto.RhDailyTrackerSnapshotAlertDto;
import com.svp.tracker.finance.dto.RhScheduledTotalRow;
import com.svp.tracker.finance.dto.RobinhoodRhAccountSummaryDto;
import com.svp.tracker.finance.dto.RobinhoodRhAccountsTrackDto;
import com.svp.tracker.finance.dto.RobinhoodRhCashFlowEventDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyCaptureResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyDayNoteResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyManualCaptureDeleteResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailySnapshotDetailDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailySnapshotHoldingDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerAccountCellDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerAccountColumnDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerHoldingBriefDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerDayDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerManualCaptureAccountDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerManualCaptureDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerPriorPullAccountDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerPriorPullDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerRefreshHintDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerReportDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTradeDto;
import com.svp.tracker.finance.dto.RobinhoodRhDayTapePointDto;
import com.svp.tracker.finance.dto.RobinhoodRhHoldingDto;
import com.svp.tracker.finance.dto.TradingJournalCalendarDayDto;
import com.svp.tracker.finance.repository.RhDailyTrackerAlertEventRepository;
import com.svp.tracker.finance.repository.RobinhoodAccountCashIoRepository;
import com.svp.tracker.finance.repository.RobinhoodAgenticConnectionRepository;
import com.svp.tracker.finance.repository.RobinhoodAgenticSyncedOrderRepository;
import com.svp.tracker.finance.repository.RobinhoodRhDailyDayNoteRepository;
import com.svp.tracker.finance.repository.RobinhoodRhDailySnapshotRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Daily Robinhood account snapshots for Reports → Daily Tracker (official close 9 PM Central). */
@Service
@RequiredArgsConstructor
@Slf4j
public class RobinhoodRhDailyTrackerService {

    /** Only this user's Daily Tracker runs the nightly scheduled capture and 9 PM UI labels. */
    public static final String SCHEDULED_CAPTURE_OWNER_USERNAME =
            RobinhoodAccountTrackerConfigService.FULL_DAILY_TRACKER_OWNER_USERNAME;

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");
    private static final DateTimeFormatter MANUAL_TIME =
            DateTimeFormatter.ofPattern("h:mm a").withZone(CENTRAL);
    private static final long DAY_WRAP_CACHE_TTL_MS = 120_000L;

    private final CurrentUserService currentUser;
    private final AppUserRepository appUserRepository;
    private final RobinhoodRhAccountsTrackService rhAccountsTrackService;
    private final RobinhoodAgenticService agenticService;
    private final RobinhoodAgenticConnectionRepository connectionRepository;
    private final RobinhoodAgenticSyncedOrderRepository syncedOrderRepository;
    private final RobinhoodRhDailySnapshotRepository snapshotRepository;
    private final RobinhoodAccountCashIoRepository cashIoRepository;
    private final RobinhoodRhDailyDayNoteRepository dayNoteRepository;
    private final RhDailyTrackerAlertEventRepository alertEventRepository;
    private final RobinhoodAccountTrackerConfigService accountTrackerConfigService;
    private final Sp500DailyBenchmarkService sp500DailyBenchmarkService;
    private final RobinhoodAgenticProperties agenticProps;
    private final RobinhoodRhDailyTrackerProperties dailyTrackerProps;
    private final ObjectProvider<RobinhoodRhDailyTrackerService> selfProvider;
    private final ObjectProvider<RobinhoodRhDailyTrackerAlertService> alertServiceProvider;
    private final ObjectProvider<RobinhoodIndividualMarginWatchService> marginWatchProvider;
    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
    private final ConcurrentHashMap<WrapCacheKey, CachedWrap> dayWrapCache = new ConcurrentHashMap<>();

    private record WrapCacheKey(long ownerUserId, LocalDate snapshotDate) {}

    private record CachedWrap(RobinhoodRhDailyTrackerDayDto wrap, long cachedAtMs) {}

    /** Whether nightly scheduled snapshots and 9 PM schedule copy apply to this owner. */
    public boolean isScheduledCaptureOwner(long ownerUserId) {
        return appUserRepository
                .findById(ownerUserId)
                .map(u -> SCHEDULED_CAPTURE_OWNER_USERNAME.equalsIgnoreCase(u.getUsername().trim()))
                .orElse(false);
    }

    /** How long a built report is reused; a capture or note edit clears it sooner. */
    private static final java.time.Duration REPORT_CACHE_TTL = java.time.Duration.ofSeconds(60);

    private record CachedReport(Instant at, java.util.concurrent.CompletableFuture<RobinhoodRhDailyTrackerReportDto> result) {}

    private final java.util.concurrent.ConcurrentHashMap<String, CachedReport> reportCache =
            new java.util.concurrent.ConcurrentHashMap<>();

    /**
     * Builds from every snapshot of the year (thousands of rows with holdings JSON), which takes seconds of
     * database and CPU time. Every page, account view and 60-second refresh asks for it, so identical requests
     * share one build: a request that arrives while the same report is being built, or within
     * {@link #REPORT_CACHE_TTL} of it, gets that result instead of starting another. Captures and note edits
     * clear the cache. The build itself runs without a surrounding transaction, so it does not hold a pooled
     * database connection while it works.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RobinhoodRhDailyTrackerReportDto buildReport(int year, List<Integer> months) {
        long ownerUserId = currentUser.requireUserId();
        String key = ownerUserId + ":" + year + ":"
                + (months == null ? List.<Integer>of() : months.stream().sorted().toList());
        Instant now = Instant.now();
        boolean[] mine = {false};
        CachedReport entry = reportCache.compute(key, (k, old) -> {
            if (old != null
                    && (!old.result().isDone()
                            || (!old.result().isCompletedExceptionally()
                                    && old.at().plus(REPORT_CACHE_TTL).isAfter(now)))) {
                return old;
            }
            mine[0] = true;
            return new CachedReport(now, new java.util.concurrent.CompletableFuture<>());
        });
        if (mine[0]) {
            try {
                entry.result().complete(buildReportInternal(year, months));
            } catch (RuntimeException | Error e) {
                reportCache.remove(key, entry);
                entry.result().completeExceptionally(e);
                throw e;
            } finally {
                priorIndexCache.remove();
            }
        }
        try {
            return entry.result().join();
        } catch (java.util.concurrent.CompletionException e) {
            if (e.getCause() instanceof RuntimeException re) {
                throw re;
            }
            throw e;
        }
    }

    /** A logged deposit or withdrawal changes the flows a report shows, so cached reports are dropped. */
    @org.springframework.transaction.event.TransactionalEventListener(fallbackExecution = true)
    public void onReportDataChanged(RobinhoodReportDataChangedEvent event) {
        reportCache.clear();
    }

    /** Drops cached reports once the surrounding transaction commits, so none is rebuilt from old data. */
    private void invalidateReportCache() {
        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCompletion(int status) {
                            reportCache.clear();
                        }
                    });
        } else {
            reportCache.clear();
        }
    }

    private RobinhoodRhDailyTrackerReportDto buildReportInternal(int year, List<Integer> months) {
        long ownerUserId = currentUser.requireUserId();
        boolean scheduledOwner = isScheduledCaptureOwner(ownerUserId);
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate yearEnd = LocalDate.of(year, 12, 31);
        Set<Integer> monthFilter = months == null || months.isEmpty() ? null : new HashSet<>(months);
        SnapshotQueryWindow window = snapshotQueryWindow(year, monthFilter);
        List<RobinhoodRhDailySnapshot> allYearRows = loadSnapshotWindow(ownerUserId, yearStart, window);
        log.info(
                "daily-tracker report year={} months={} snapshotWindow={}..{} rows={}",
                year,
                monthFilter == null ? "all" : monthFilter,
                window.start(),
                window.end(),
                allYearRows.size());

        List<RobinhoodRhDailySnapshot> scheduledYearRows = scheduledOnly(allYearRows);
        List<RobinhoodRhDailySnapshot> intradayYearRows = intradayOnly(allYearRows);
        List<RobinhoodRhDailySnapshot> manualYearRows = manualOnly(allYearRows);

        Set<Long> snapshotIds = new HashSet<>();
        for (RobinhoodRhDailySnapshot row : allYearRows) {
            snapshotIds.add(row.getId());
        }
        Map<Long, RhDailyTrackerAlertEvent> alertsBySnapshotId =
                loadSpikeAlertsBySnapshotId(ownerUserId, snapshotIds);

        List<RobinhoodRhDailySnapshot> scheduledRows = scheduledYearRows.stream()
                .filter(r -> matchesMonthFilter(r.getSnapshotDate(), monthFilter))
                .toList();
        List<RobinhoodRhDailySnapshot> intradayRows = intradayYearRows.stream()
                .filter(r -> matchesMonthFilter(r.getSnapshotDate(), monthFilter))
                .toList();
        List<RobinhoodRhDailySnapshot> manualRows = manualYearRows.stream()
                .filter(r -> matchesMonthFilter(r.getSnapshotDate(), monthFilter))
                .toList();

        LinkedHashSet<String> suffixOrder = new LinkedHashSet<>();
        Map<String, RobinhoodRhDailyTrackerAccountColumnDto> columnBySuffix = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : allYearRows) {
            if (!matchesMonthFilter(row.getSnapshotDate(), monthFilter)) {
                continue;
            }
            suffixOrder.add(row.getAccountSuffix());
            columnBySuffix.putIfAbsent(
                    row.getAccountSuffix(),
                    accountColumn(row));
        }

        Map<LocalDate, List<RobinhoodRhDailySnapshot>> scheduledByDate = new TreeMap<>(Comparator.reverseOrder());
        for (RobinhoodRhDailySnapshot row : scheduledRows) {
            scheduledByDate.computeIfAbsent(row.getSnapshotDate(), k -> new ArrayList<>()).add(row);
        }

        Map<LocalDate, List<RobinhoodRhDailySnapshot>> manualByDate = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : manualRows) {
            manualByDate.computeIfAbsent(row.getSnapshotDate(), k -> new ArrayList<>()).add(row);
        }

        Map<LocalDate, List<RobinhoodRhDailySnapshot>> intradayByDate = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : intradayRows) {
            intradayByDate.computeIfAbsent(row.getSnapshotDate(), k -> new ArrayList<>()).add(row);
        }

        Set<LocalDate> dayDates = new TreeSet<>(Comparator.reverseOrder());
        dayDates.addAll(scheduledByDate.keySet());
        dayDates.addAll(intradayByDate.keySet());
        dayDates.addAll(manualByDate.keySet());

        Map<LocalDate, List<RobinhoodRhDailySnapshot>> yearScheduledByDate = new TreeMap<>();
        for (RobinhoodRhDailySnapshot row : scheduledYearRows) {
            yearScheduledByDate.computeIfAbsent(row.getSnapshotDate(), k -> new ArrayList<>()).add(row);
        }
        TreeSet<LocalDate> allYearScheduledDates = new TreeSet<>(yearScheduledByDate.keySet());
        Map<LocalDate, BigDecimal> yearCombinedTotalByScheduledDate = new LinkedHashMap<>();
        Map<LocalDate, Map<String, BigDecimal>> yearAccountTotalByScheduledDate = new LinkedHashMap<>();
        for (LocalDate scheduledDate : allYearScheduledDates) {
            BigDecimal combined = BigDecimal.ZERO;
            Map<String, BigDecimal> bySuffix = new LinkedHashMap<>();
            for (RobinhoodRhDailySnapshot row : yearScheduledByDate.get(scheduledDate)) {
                BigDecimal total = nullToZero(row.getTotalAccountValue());
                combined = combined.add(total);
                bySuffix.put(row.getAccountSuffix(), total);
            }
            yearCombinedTotalByScheduledDate.put(scheduledDate, combined);
            yearAccountTotalByScheduledDate.put(scheduledDate, bySuffix);
        }

        TreeSet<LocalDate> scheduledDates = new TreeSet<>(scheduledByDate.keySet());
        Map<LocalDate, BigDecimal> combinedTotalByScheduledDate = new LinkedHashMap<>();
        Map<LocalDate, Map<String, BigDecimal>> accountTotalByScheduledDate = new LinkedHashMap<>();
        for (LocalDate scheduledDate : scheduledDates) {
            BigDecimal combined = BigDecimal.ZERO;
            Map<String, BigDecimal> bySuffix = new LinkedHashMap<>();
            for (RobinhoodRhDailySnapshot row : scheduledByDate.get(scheduledDate)) {
                BigDecimal total = nullToZero(row.getTotalAccountValue());
                combined = combined.add(total);
                bySuffix.put(row.getAccountSuffix(), total);
            }
            combinedTotalByScheduledDate.put(scheduledDate, combined);
            accountTotalByScheduledDate.put(scheduledDate, bySuffix);
        }

        Map<String, List<RobinhoodAccountCashIo>> cashIoBySuffix =
                loadCashIoBySuffix(ownerUserId, window.start().minusDays(3), window.end());

        Map<LocalDate, String> summaryNotesByDate = new LinkedHashMap<>();
        for (RobinhoodRhDailyDayNote noteRow :
                dayNoteRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDesc(
                        ownerUserId, window.monthStart(), window.end())) {
            if (!matchesMonthFilter(noteRow.getSnapshotDate(), monthFilter)) {
                continue;
            }
            if (noteRow.getNoteText() != null && !noteRow.getNoteText().isBlank()) {
                summaryNotesByDate.put(noteRow.getSnapshotDate(), noteRow.getNoteText().trim());
            }
        }

        List<RobinhoodAgenticSyncedOrder> ownerOrders = List.of();
        for (LocalDate dayDate : dayDates) {
            if (needsSyncedOrderFallback(
                    scheduledByDate.getOrDefault(dayDate, List.of()),
                    intradayByDate.getOrDefault(dayDate, List.of()),
                    manualByDate.getOrDefault(dayDate, List.of()))) {
                ownerOrders = syncedOrderRepository.findByOwnerUserIdOrderByUpdatedAtRhDescCreatedAtRhDesc(ownerUserId);
                break;
            }
        }

        List<RobinhoodRhDailyTrackerDayDto> days = new ArrayList<>();
        for (LocalDate dayDate : dayDates) {
            List<RobinhoodRhDailySnapshot> dayScheduled =
                    scheduledByDate.getOrDefault(dayDate, List.of());
            dayScheduled = new ArrayList<>(dayScheduled);
            dayScheduled.sort(Comparator.comparing(RobinhoodRhDailySnapshot::getAccountSuffix));

            Instant snapshotAt = dayScheduled.stream()
                    .map(RobinhoodRhDailySnapshot::getSnapshotAt)
                    .max(Instant::compareTo)
                    .orElse(null);

            BigDecimal combinedTotal = BigDecimal.ZERO;
            BigDecimal combinedAdded = BigDecimal.ZERO;
            BigDecimal combinedRemoved = BigDecimal.ZERO;
            BigDecimal combinedValueChange = BigDecimal.ZERO;
            List<RobinhoodRhDailyTrackerAccountCellDto> cells = new ArrayList<>();

            RobinhoodRhDailyTrackerPriorPullDto priorPull = buildPriorPullBeforeDay(dayDate, allYearRows);
            boolean hasPriorPull = priorPull != null;
            LocalDate previousScheduledDate = allYearScheduledDates.lower(dayDate);
            Map<String, BigDecimal> previousAccountTotals =
                    previousScheduledDate == null
                            ? Map.of()
                            : yearAccountTotalByScheduledDate.getOrDefault(previousScheduledDate, Map.of());

            Map<String, RobinhoodRhDailySnapshot> previousScheduledRows = previousScheduledDate == null
                    ? Map.of()
                    : indexBySuffix(yearScheduledByDate.getOrDefault(previousScheduledDate, List.of()));
            for (RobinhoodRhDailySnapshot row : dayScheduled) {
                RobinhoodRhDailySnapshot priorScheduled = previousScheduledRows.get(row.getAccountSuffix());
                List<RobinhoodRhDailyTradeDto> rowTrades = resolveTradesForSnapshot(row, ownerOrders);
                RobinhoodRhDailyTrackerAccountCellDto cell = buildScheduledAccountCell(
                        row,
                        priorScheduled,
                        previousAccountTotals.get(row.getAccountSuffix()),
                        rowTrades,
                        positionsChangedFromPrior(ownerUserId, row, allYearRows),
                        spikeAlertFor(alertsBySnapshotId, row.getId()),
                        cashIoBySuffix);
                combinedTotal = combinedTotal.add(nullToZero(cell.totalAccountValue()));
                combinedAdded = combinedAdded.add(nullToZero(cell.periodAdded()));
                combinedRemoved = combinedRemoved.add(nullToZero(cell.periodRemoved()));
                combinedValueChange = combinedValueChange.add(nullToZero(cell.periodValueChange()));
                cells.add(cell);
            }

            List<RobinhoodRhDailyTradeDto> dayTrades = buildDayTrades(
                    dayDate,
                    dayScheduled,
                    intradayByDate.getOrDefault(dayDate, List.of()),
                    manualByDate.getOrDefault(dayDate, List.of()),
                    previousScheduledDate,
                    ownerOrders,
                    columnBySuffix);

            boolean hasPreviousScheduledSnapshot =
                    previousScheduledDate != null && !dayScheduled.isEmpty();
            BigDecimal combinedTotalChangeFromPrevious = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            if (hasPreviousScheduledSnapshot) {
                combinedTotalChangeFromPrevious = scaleMoney(combinedTotal.subtract(
                        yearCombinedTotalByScheduledDate.getOrDefault(previousScheduledDate, BigDecimal.ZERO)));
            }

            List<RobinhoodRhDailyTrackerManualCaptureDto> intradayCaptures =
                    buildCapturesGroupedByInstant(
                            ownerUserId,
                            intradayByDate.getOrDefault(dayDate, List.of()),
                            allYearRows,
                            alertsBySnapshotId);
            List<RobinhoodRhDailyTrackerManualCaptureDto> manualCaptures =
                    buildCapturesGroupedByInstant(
                            ownerUserId,
                            manualByDate.getOrDefault(dayDate, List.of()),
                            allYearRows,
                            alertsBySnapshotId);

            days.add(new RobinhoodRhDailyTrackerDayDto(
                    dayDate,
                    snapshotAt,
                    !dayScheduled.isEmpty(),
                    scaleMoney(combinedTotal),
                    combinedTotalChangeFromPrevious,
                    hasPreviousScheduledSnapshot,
                    scaleMoney(combinedAdded),
                    scaleMoney(combinedRemoved),
                    scaleMoney(combinedValueChange),
                    priorPull,
                    hasPriorPull,
                    cells,
                    intradayCaptures,
                    manualCaptures,
                    dayTrades,
                    summaryNotesByDate.getOrDefault(dayDate, "")));
        }

        List<RobinhoodRhDailySnapshot> monthScheduledRows = scheduledYearRows.stream()
                .filter(r -> matchesMonthFilter(r.getSnapshotDate(), monthFilter))
                .toList();

        BigDecimal monthCombinedTotal = latestCombinedTotal(monthScheduledRows);
        BigDecimal monthCombinedChange = combinedChange(monthScheduledRows);
        List<RhScheduledTotalRow> yearScheduledTotals = visibleScheduledTotals(
                ownerUserId, snapshotRepository.findScheduledTotalsBetween(ownerUserId, yearStart, yearEnd));
        BigDecimal yearCombinedTotal = latestCombinedFromTotals(yearScheduledTotals);
        BigDecimal yearCombinedChange = combinedChangeFromTotals(yearScheduledTotals);

        List<String> notes = new ArrayList<>();
        boolean dailyTrackerEnabled = accountTrackerConfigService.isDailyTrackerEnabled(ownerUserId);
        String username = appUserRepository
                .findById(ownerUserId)
                .map(u -> RobinhoodRhDailyTrackerAccountPolicy.normalizeUsername(u.getUsername()))
                .orElse("");

        if (!dailyTrackerEnabled) {
            notes.add(
                    "Daily Tracker is not enabled for your account. Only spulickal (pulickal-agentic) and nisha (nisha-agentic) are configured by default.");
            notes.add("Other users see no data until an administrator adds your username under tracker.finance.rh-daily-tracker.additional-owner-suffixes.");
        } else if (RobinhoodRhDailyTrackerAccountPolicy.SPULICKAL_USERNAME.equals(username)) {
            if (dailyTrackerProps.snapshotSchedulerActive()) {
                notes.add(
                        "Automatic capture runs "
                                + dailyTrackerProps.autoCaptureScheduleLabel()
                                + " for pulickal-agentic accounts (syncs holdings first).");
            } else {
                notes.add(
                        "Automatic daily capture is disabled — use Capture now or enable the scheduler in server config.");
            }
            notes.add(
                    "pulickal-agentic Daily Tracker: ••••3550 (Agentic, tradable), ••••3370 (default individual), ••••4123 (managed), ••••8696 (Ammu’s Acc — linked, not agentic-tradable), ••••2835 (Roth IRA).");
            notes.add("Excluded from Daily Tracker: ••••0440 (Short Term Idv).");
            notes.add(
                    "Each day shows the scheduled 9 PM CT snapshot plus hourly pulls under Capture pulse.");
            notes.add("Period flows on scheduled rows are cash movements since the previous 9 PM CT snapshot.");
            notes.add("After the 9 PM CT close, later hourly captures stay on the timeline but do not replace the day total.");
            if (days.isEmpty()) {
                notes.add(
                        "No snapshots yet — wait for the hourly job or click Capture now after connecting pulickal-agentic.");
            }
        } else if (RobinhoodRhDailyTrackerAccountPolicy.NISHA_USERNAME.equals(username)) {
            notes.add("nisha-agentic only — Daily Tracker: ••••4190 (default), ••••7581 (Agentic). Pulickal-agentic accounts are never shown.");
            notes.add("Use Capture now after syncing holdings from your nisha-agentic profile.");
            notes.add("Each day shows captures for that calendar date. Add call-summary notes in the expanded day panel.");
            notes.add("Period flows are cash movements since the previous snapshot on that account.");
            if (days.isEmpty()) {
                notes.add("No snapshots yet — connect nisha-agentic, sync, then click Capture now.");
            }
        } else {
            notes.add("Daily Tracker shows only the account suffixes configured for your username in server config.");
            notes.add("Use Capture now after connecting your Robinhood Agentic sync and syncing holdings.");
            notes.add("Each day shows captures for that calendar date. Add call-summary notes in the expanded day panel.");
            notes.add("Period flows are cash movements since the previous snapshot on that account.");
            if (days.isEmpty()) {
                notes.add("No snapshots yet — connect Agentic Trading, sync, then click Capture now.");
            }
        }

        boolean autoCaptureScheduled = scheduledOwner && dailyTrackerProps.snapshotSchedulerActive();
        Integer singleMonth = months != null && months.size() == 1 ? months.get(0) : null;
        List<Integer> responseMonths = months == null ? List.of() : List.copyOf(months);
        return new RobinhoodRhDailyTrackerReportDto(
                year,
                singleMonth,
                responseMonths,
                monthCombinedTotal,
                monthCombinedChange,
                yearCombinedTotal,
                yearCombinedChange,
                autoCaptureScheduled,
                autoCaptureScheduled ? dailyTrackerProps.autoCaptureScheduleLabel() : "",
                suffixOrder.stream().map(columnBySuffix::get).filter(Objects::nonNull).toList(),
                days,
                sp500DailyBenchmarkService.alignedCloses(scheduledDates),
                notes);
    }

    @Transactional(readOnly = true)
    public RobinhoodRhDailySnapshotDetailDto getSnapshotDetail(long snapshotId) {
        long ownerUserId = currentUser.requireUserId();
        RobinhoodRhDailySnapshot row = snapshotRepository
                .findByIdAndOwnerUserId(snapshotId, ownerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Snapshot not found"));
        if (isHiddenAccount(ownerUserId, row.getAccountSuffix())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Snapshot not found");
        }
        RobinhoodRhDailySnapshot prior = RobinhoodRhDailySnapshotCompare.findPriorSnapshot(
                        snapshotRepository, ownerUserId, row.getAccountSuffix(), row.getSnapshotAt())
                .orElse(null);
        return toDetailDto(row, skipIncomplete(prior));
    }

    /**
     * Holdings only for a snapshot — used by Trading Journal so day open does not reload flows/trades
     * or the full synced-order table via {@link #getSnapshotDetail}.
     */
    @Transactional(readOnly = true)
    public SnapshotHoldings holdingsForSnapshot(long snapshotId) {
        long ownerUserId = currentUser.requireUserId();
        RobinhoodRhDailySnapshot row = snapshotRepository
                .findByIdAndOwnerUserId(snapshotId, ownerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Snapshot not found"));
        if (isHiddenAccount(ownerUserId, row.getAccountSuffix())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Snapshot not found");
        }
        String label = RobinhoodRhDailyTrackerAccountPolicy.displayLabel(row.getAccountSuffix());
        List<RobinhoodRhHoldingDto> holdings = RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                readJson(row.getHoldingsJson(), new TypeReference<>() {}));
        return new SnapshotHoldings(row.getAccountSuffix(), label, holdings == null ? List.of() : holdings);
    }

    public record SnapshotHoldings(String accountSuffix, String label, List<RobinhoodRhHoldingDto> holdings) {}

    /** Latest stored snapshot id/at for UI polling after scheduled or manual captures. */
    @Transactional(readOnly = true)
    public RobinhoodRhDailyTrackerRefreshHintDto refreshHint() {
        long ownerUserId = currentUser.requireUserId();
        return refreshHintForOwner(ownerUserId);
    }

    @Transactional(readOnly = true)
    public RobinhoodRhDailyTrackerRefreshHintDto refreshHintForOwner(long ownerUserId) {
        return snapshotRepository
                .findTopByOwnerUserIdOrderBySnapshotAtDescIdDesc(ownerUserId)
                .map(row -> new RobinhoodRhDailyTrackerRefreshHintDto(
                        row.getSnapshotAt(), row.getId(), row.getCaptureKind()))
                .orElseGet(() -> new RobinhoodRhDailyTrackerRefreshHintDto(null, 0L, ""));
    }

    /** Single-day wrap for Trading Journal — avoids rebuilding a full month Daily Tracker report. */
    @Transactional(readOnly = true)
    public RobinhoodRhDailyTrackerDayDto dayWrap(LocalDate snapshotDate) {
        if (snapshotDate == null) {
            return null;
        }
        long ownerUserId = currentUser.requireUserId();
        WrapCacheKey cacheKey = new WrapCacheKey(ownerUserId, snapshotDate);
        CachedWrap cached = dayWrapCache.get(cacheKey);
        long now = System.currentTimeMillis();
        if (cached != null && now - cached.cachedAtMs() < DAY_WRAP_CACHE_TTL_MS) {
            return cached.wrap();
        }

        List<RobinhoodRhDailySnapshot> dayRows = visibleSnapshots(
                ownerUserId,
                snapshotRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
                        ownerUserId, snapshotDate, snapshotDate));
        if (dayRows.isEmpty()) {
            dayWrapCache.put(cacheKey, new CachedWrap(null, now));
            return null;
        }

        List<RobinhoodRhDailySnapshot> dayScheduled = new ArrayList<>(scheduledOnly(dayRows));
        dayScheduled.sort(Comparator.comparing(RobinhoodRhDailySnapshot::getAccountSuffix));
        List<RobinhoodRhDailySnapshot> dayIntraday = intradayOnly(dayRows);
        List<RobinhoodRhDailySnapshot> dayManual = manualOnly(dayRows);

        LocalDate lookbackFrom = snapshotDate.minusDays(45);
        List<RhScheduledTotalRow> priorScheduledRows = visibleScheduledTotals(
                ownerUserId,
                snapshotRepository.findScheduledTotalsBetween(ownerUserId, lookbackFrom, snapshotDate.minusDays(1)));
        TreeMap<LocalDate, List<RhScheduledTotalRow>> priorByDate = new TreeMap<>();
        for (RhScheduledTotalRow row : priorScheduledRows) {
            priorByDate.computeIfAbsent(row.snapshotDate(), k -> new ArrayList<>()).add(row);
        }
        LocalDate previousScheduledDate = priorByDate.isEmpty() ? null : priorByDate.lastKey();
        Map<String, BigDecimal> previousAccountTotals = new LinkedHashMap<>();
        BigDecimal previousCombined = BigDecimal.ZERO;
        if (previousScheduledDate != null) {
            for (RhScheduledTotalRow row : priorByDate.get(previousScheduledDate)) {
                BigDecimal total = nullToZero(row.totalAccountValue());
                previousAccountTotals.put(row.accountSuffix(), total);
                previousCombined = previousCombined.add(total);
            }
        }

        List<RobinhoodAgenticSyncedOrder> ownerOrders = List.of();
        if (needsSyncedOrderFallback(dayScheduled, dayIntraday, dayManual)) {
            ownerOrders = syncedOrderRepository.findByOwnerUserIdOrderByUpdatedAtRhDescCreatedAtRhDesc(ownerUserId);
        }
        Map<String, List<RobinhoodAccountCashIo>> cashIoBySuffix =
                loadCashIoBySuffix(ownerUserId, snapshotDate.minusDays(10), snapshotDate);
        Map<String, RobinhoodRhDailySnapshot> previousScheduledRows = previousScheduledDate == null
                ? Map.of()
                : indexBySuffix(scheduledOnly(visibleSnapshots(
                        ownerUserId,
                        snapshotRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
                                ownerUserId, previousScheduledDate, previousScheduledDate))));

        Instant snapshotAt = dayScheduled.stream()
                .map(RobinhoodRhDailySnapshot::getSnapshotAt)
                .filter(Objects::nonNull)
                .max(Instant::compareTo)
                .orElse(null);

        BigDecimal combinedTotal = BigDecimal.ZERO;
        BigDecimal combinedAdded = BigDecimal.ZERO;
        BigDecimal combinedRemoved = BigDecimal.ZERO;
        BigDecimal combinedValueChange = BigDecimal.ZERO;
        List<RobinhoodRhDailyTrackerAccountCellDto> cells = new ArrayList<>();
        LinkedHashMap<String, RobinhoodRhDailyTrackerAccountColumnDto> columnBySuffix = new LinkedHashMap<>();

        for (RobinhoodRhDailySnapshot row : dayScheduled) {
            columnBySuffix.putIfAbsent(row.getAccountSuffix(), accountColumn(row));
            List<RobinhoodRhDailyTradeDto> rowTrades = resolveTradesForSnapshot(row, ownerOrders);
            RobinhoodRhDailyTrackerAccountCellDto cell = buildScheduledAccountCell(
                    row,
                    previousScheduledRows.get(row.getAccountSuffix()),
                    previousAccountTotals.get(row.getAccountSuffix()),
                    rowTrades,
                    false,
                    RhDailyTrackerSnapshotAlertDto.none(),
                    cashIoBySuffix);
            combinedTotal = combinedTotal.add(nullToZero(cell.totalAccountValue()));
            combinedAdded = combinedAdded.add(nullToZero(cell.periodAdded()));
            combinedRemoved = combinedRemoved.add(nullToZero(cell.periodRemoved()));
            combinedValueChange = combinedValueChange.add(nullToZero(cell.periodValueChange()));
            cells.add(cell);
        }

        for (RobinhoodRhDailySnapshot row : dayRows) {
            columnBySuffix.putIfAbsent(row.getAccountSuffix(), accountColumn(row));
        }

        List<RobinhoodRhDailyTradeDto> dayTrades = buildDayTrades(
                snapshotDate,
                dayScheduled,
                dayIntraday,
                dayManual,
                previousScheduledDate,
                ownerOrders,
                columnBySuffix);

        boolean hasPreviousScheduledSnapshot = previousScheduledDate != null && !dayScheduled.isEmpty();
        BigDecimal combinedTotalChangeFromPrevious = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        if (hasPreviousScheduledSnapshot) {
            combinedTotalChangeFromPrevious = scaleMoney(combinedTotal.subtract(previousCombined));
        }

        String summaryNote = dayNoteRepository
                .findByOwnerUserIdAndSnapshotDate(ownerUserId, snapshotDate)
                .map(RobinhoodRhDailyDayNote::getNoteText)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .orElse("");

        RobinhoodRhDailyTrackerDayDto wrap = new RobinhoodRhDailyTrackerDayDto(
                snapshotDate,
                snapshotAt,
                !dayScheduled.isEmpty(),
                scaleMoney(combinedTotal),
                combinedTotalChangeFromPrevious,
                hasPreviousScheduledSnapshot,
                scaleMoney(combinedAdded),
                scaleMoney(combinedRemoved),
                scaleMoney(combinedValueChange),
                null,
                false,
                cells,
                List.of(),
                List.of(),
                dayTrades,
                summaryNote);
        dayWrapCache.put(cacheKey, new CachedWrap(wrap, now));
        return wrap;
    }

    /**
     * Lightweight month series of combined Δ vs prior scheduled 9 PM CT close — for Trading Journal
     * calendar heatmap (avoids full {@link #buildReport}).
     */
    @Transactional(readOnly = true)
    public List<TradingJournalCalendarDayDto> monthCloseChanges(int year, int month) {
        if (month < 1 || month > 12) {
            return List.of();
        }
        YearMonth ym = YearMonth.of(year, month);
        return closeChangesBetween(ym.atDay(1), ym.atEndOfMonth());
    }

    /** Full-year prior-close Δ series for Trading Journal “All months” year grid. */
    @Transactional(readOnly = true)
    public List<TradingJournalCalendarDayDto> yearCloseChanges(int year) {
        return closeChangesBetween(LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
    }

    private List<TradingJournalCalendarDayDto> closeChangesBetween(LocalDate rangeStart, LocalDate rangeEnd) {
        if (rangeStart == null || rangeEnd == null || rangeEnd.isBefore(rangeStart)) {
            return List.of();
        }
        long ownerUserId = currentUser.requireUserId();
        LocalDate lookbackFrom = rangeStart.minusDays(45);

        List<RhScheduledTotalRow> scheduledRows = visibleScheduledTotals(
                ownerUserId, snapshotRepository.findScheduledTotalsBetween(ownerUserId, lookbackFrom, rangeEnd));

        TreeMap<LocalDate, BigDecimal> combinedByDate = new TreeMap<>();
        for (RhScheduledTotalRow row : scheduledRows) {
            combinedByDate.merge(row.snapshotDate(), nullToZero(row.totalAccountValue()), BigDecimal::add);
        }
        if (combinedByDate.isEmpty()) {
            return List.of();
        }

        List<TradingJournalCalendarDayDto> out = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : combinedByDate.entrySet()) {
            LocalDate date = entry.getKey();
            if (date.isBefore(rangeStart) || date.isAfter(rangeEnd)) {
                continue;
            }
            LocalDate previous = combinedByDate.lowerKey(date);
            boolean hasPrevious = previous != null;
            BigDecimal change = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            if (hasPrevious) {
                change = scaleMoney(entry.getValue().subtract(combinedByDate.get(previous)));
            }
            out.add(new TradingJournalCalendarDayDto(date, change, hasPrevious));
        }
        return out;
    }

    private boolean needsSyncedOrderFallback(
            List<RobinhoodRhDailySnapshot> dayScheduled,
            List<RobinhoodRhDailySnapshot> dayIntraday,
            List<RobinhoodRhDailySnapshot> dayManual) {
        if (!tradesFromSnapshots(dayScheduled, List.of()).isEmpty()) {
            return false;
        }
        List<RobinhoodRhDailySnapshot> pointInTime = new ArrayList<>(dayIntraday.size() + dayManual.size());
        pointInTime.addAll(dayIntraday);
        pointInTime.addAll(dayManual);
        return tradesFromLatestCapturePerAccount(pointInTime, List.of()).isEmpty();
    }

    @Transactional
    public RobinhoodRhDailyDayNoteResultDto upsertDaySummaryNote(LocalDate snapshotDate, String noteText) {
        invalidateReportCache();
        long ownerUserId = currentUser.requireUserId();
        String trimmed = noteText == null ? "" : noteText.trim();
        Optional<RobinhoodRhDailyDayNote> existing =
                dayNoteRepository.findByOwnerUserIdAndSnapshotDate(ownerUserId, snapshotDate);
        if (trimmed.isEmpty()) {
            existing.ifPresent(dayNoteRepository::delete);
            return new RobinhoodRhDailyDayNoteResultDto(snapshotDate, "", "Summary note cleared.");
        }
        Instant now = Instant.now();
        RobinhoodRhDailyDayNote row = existing.orElseGet(RobinhoodRhDailyDayNote::new);
        if (row.getCreatedAt() == null) {
            row.setCreatedAt(now);
        }
        row.setOwnerUserId(ownerUserId);
        row.setSnapshotDate(snapshotDate);
        row.setNoteText(trimmed);
        row.setUpdatedAt(now);
        dayNoteRepository.save(row);
        return new RobinhoodRhDailyDayNoteResultDto(snapshotDate, trimmed, "Summary note saved.");
    }

    @Transactional
    public RobinhoodRhDailyManualCaptureDeleteResultDto deleteManualCapture(Instant capturedAt) {
        invalidateReportCache();
        long ownerUserId = currentUser.requireUserId();
        List<RobinhoodRhDailySnapshot> rows = snapshotRepository.findByOwnerUserIdAndSnapshotAtAndCaptureKind(
                ownerUserId, capturedAt, RobinhoodRhDailyCaptureKind.MANUAL);
        List<RobinhoodRhDailySnapshot> visible = rows.stream()
                .filter(r -> !isHiddenAccount(ownerUserId, r.getAccountSuffix()))
                .toList();
        if (visible.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Manual capture not found");
        }
        snapshotRepository.deleteAll(visible);
        String message = "Deleted manual capture at "
                + MANUAL_TIME.format(capturedAt)
                + " Central ("
                + visible.size()
                + " account"
                + (visible.size() == 1 ? "" : "s")
                + ").";
        log.info("RH manual capture delete for user {} at {}: {}", ownerUserId, capturedAt, message);
        return new RobinhoodRhDailyManualCaptureDeleteResultDto(true, visible.size(), message);
    }

    public RobinhoodRhDailyCaptureResultDto captureNow(boolean syncLatest) {
        long ownerUserId = currentUser.requireUserId();
        boolean syncSkipped = false;
        if (syncLatest && agenticProps.serviceConfigured() && agenticProps.enabled()) {
            syncSkipped = connectionRepository
                    .findByOwnerUserId(ownerUserId)
                    .map(conn -> !agenticService.syncConnectionBestEffort(conn))
                    .orElse(false);
        }
        RobinhoodRhDailyCaptureResultDto result = selfProvider
                .getObject()
                .captureManualSnapshotsForOwner(ownerUserId, Instant.now());
        if (!syncSkipped) {
            return result;
        }
        String note = " Live sync skipped — robinhood-agent sidecar unreachable; captured cached holdings.";
        return new RobinhoodRhDailyCaptureResultDto(
                result.ok(), result.capturedAt(), result.accountsCaptured(), result.message() + note);
    }

    /** Called by scheduled job — no HTTP user context. */
    public RobinhoodRhDailyCaptureResultDto captureIntradaySnapshotsForOwner(long ownerUserId, Instant snapshotAt) {
        return captureForOwner(ownerUserId, snapshotAt, RobinhoodRhDailyCaptureKind.INTRADAY, false);
    }

    /** Called by scheduled job — no HTTP user context. */
    public RobinhoodRhDailyCaptureResultDto captureScheduledSnapshotsForOwner(long ownerUserId, Instant snapshotAt) {
        return captureForOwner(ownerUserId, snapshotAt, RobinhoodRhDailyCaptureKind.SCHEDULED, false);
    }

    public RobinhoodRhDailyCaptureResultDto captureManualSnapshotsForOwner(long ownerUserId, Instant snapshotAt) {
        return captureForOwner(ownerUserId, snapshotAt, RobinhoodRhDailyCaptureKind.MANUAL, true);
    }

    private RobinhoodRhDailyCaptureResultDto captureForOwner(
            long ownerUserId, Instant snapshotAt, String captureKind, boolean syncLatest) {
        if (!accountTrackerConfigService.isDailyTrackerEnabled(ownerUserId)) {
            return new RobinhoodRhDailyCaptureResultDto(
                    false,
                    snapshotAt,
                    0,
                    "Daily Tracker is not enabled for your account.");
        }
        // Build (and sync with the Robinhood sidecar) without holding a database connection, then save in a
        // short transaction of its own.
        RobinhoodRhAccountsTrackDto track = rhAccountsTrackService.buildForOwner(ownerUserId, syncLatest);
        return selfProvider.getObject().saveCapture(ownerUserId, snapshotAt, captureKind, track);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public RobinhoodRhDailyCaptureResultDto saveCapture(
            long ownerUserId, Instant snapshotAt, String captureKind, RobinhoodRhAccountsTrackDto track) {
        invalidateReportCache();
        LocalDate snapshotDate = snapshotAt.atZone(CENTRAL).toLocalDate();
        Instant now = Instant.now();
        int captured = 0;
        boolean pointInTime = isPointInTimeCaptureKind(captureKind);
        List<RobinhoodRhDailySnapshot> savedSnapshots = new ArrayList<>();
        List<RobinhoodAgenticSyncedOrder> ownerOrders =
                syncedOrderRepository.findByOwnerUserIdOrderByUpdatedAtRhDescCreatedAtRhDesc(ownerUserId);

        for (RobinhoodRhAccountSummaryDto acct : track.accounts()) {
            String suffix = acct.accountSuffix();
            if (suffix == null || suffix.isBlank() || isHiddenAccount(ownerUserId, suffix)) {
                continue;
            }

            Optional<RobinhoodRhDailySnapshot> prevOpt = pointInTime
                    ? snapshotRepository.findTopByOwnerUserIdAndAccountSuffixAndSnapshotAtLessThanOrderBySnapshotAtDesc(
                            ownerUserId, suffix, snapshotAt)
                    : snapshotRepository
                            .findTopByOwnerUserIdAndAccountSuffixAndCaptureKindAndSnapshotDateLessThanOrderBySnapshotDateDesc(
                                    ownerUserId, suffix, RobinhoodRhDailyCaptureKind.SCHEDULED, snapshotDate);

            LocalDate periodStartDate = prevOpt.map(RobinhoodRhDailySnapshot::getSnapshotDate).orElse(null);
            BigDecimal prevTotal = prevOpt
                    .map(RobinhoodRhDailySnapshot::getTotalAccountValue)
                    .orElse(nullToZero(acct.startingTotalValue()));

            // First snapshot for an account has no earlier close to measure from. Treat it as a baseline:
            // only transfers dated the snapshot day count, so lifetime history is not booked into one period.
            boolean baseline = prevOpt.isEmpty();
            List<RobinhoodRhCashFlowEventDto> periodFlows = flowsInPeriod(
                    acct.cashFlowEvents(), baseline ? snapshotDate.minusDays(1) : periodStartDate, snapshotDate);
            BigDecimal periodAdded = sumFlowAmounts(periodFlows, true);
            BigDecimal periodRemoved = sumFlowAmounts(periodFlows, false);

            BigDecimal currentTotal = nullToZero(acct.totalAccountValue());
            if (baseline) {
                prevTotal = currentTotal.subtract(periodAdded).add(periodRemoved);
            }
            BigDecimal valueChange =
                    currentTotal.subtract(prevTotal).subtract(periodAdded).add(periodRemoved);

            RobinhoodRhDailySnapshot snapshot = pointInTime
                    ? new RobinhoodRhDailySnapshot()
                    : snapshotRepository
                            .findByOwnerUserIdAndSnapshotDateAndAccountSuffixAndCaptureKind(
                                    ownerUserId, snapshotDate, suffix, RobinhoodRhDailyCaptureKind.SCHEDULED)
                            .orElseGet(RobinhoodRhDailySnapshot::new);

            snapshot.setOwnerUserId(ownerUserId);
            snapshot.setSnapshotAt(snapshotAt);
            snapshot.setSnapshotDate(snapshotDate);
            snapshot.setCaptureKind(captureKind);
            snapshot.setAccountSuffix(suffix);
            snapshot.setAccountNumber(acct.accountNumberMasked());
            snapshot.setLabel(acct.label());
            snapshot.setAccountKind(acct.accountKind());
            snapshot.setTotalAccountValue(scaleMoney(currentTotal));
            snapshot.setCashBalance(scaleMoney(nullToZero(acct.cashBalance())));
            snapshot.setEquityMarketValue(scaleMoney(nullToZero(acct.equityMarketValue())));
            snapshot.setPeriodAdded(scaleMoney(periodAdded));
            snapshot.setPeriodRemoved(scaleMoney(periodRemoved));
            snapshot.setPeriodValueChange(scaleMoney(valueChange));
            snapshot.setPeriodStartDate(periodStartDate);
            snapshot.setHoldingsJson(writeJson(acct.holdings()));
            snapshot.setFlowsJson(writeJson(periodFlows));
            snapshot.setTradesJson(writeJson(tradesInPeriod(ownerOrders, suffix, periodStartDate, snapshotDate)));
            if (snapshot.getCreatedAt() == null) {
                snapshot.setCreatedAt(now);
            }
            snapshotRepository.save(snapshot);
            savedSnapshots.add(snapshot);
            captured++;
        }

        if (captured > 0) {
            alertServiceProvider.getObject().evaluateAfterCapture(ownerUserId, savedSnapshots);
            marginWatchProvider.getObject().recordFromCapture(ownerUserId, snapshotAt, captureKind, track);
        }

        String message;
        if (captured == 0) {
            message = buildNoAccountsCaptureMessage(ownerUserId, track);
        } else if (RobinhoodRhDailyCaptureKind.MANUAL.equals(captureKind)) {
            message = "Saved manual capture at "
                    + MANUAL_TIME.format(snapshotAt)
                    + " Central ("
                    + captured
                    + " account"
                    + (captured == 1 ? "" : "s")
                    + ").";
            if (isScheduledCaptureOwner(ownerUserId)) {
                message += " The daily 9 PM CT row is unchanged.";
            }
        } else if (RobinhoodRhDailyCaptureKind.INTRADAY.equals(captureKind)) {
            message = "Saved hourly capture at "
                    + MANUAL_TIME.format(snapshotAt)
                    + " Central ("
                    + captured
                    + " account"
                    + (captured == 1 ? "" : "s")
                    + ").";
        } else {
            message = "Captured " + captured + " scheduled 9 PM CT snapshot(s) for " + snapshotDate + " (Central date).";
        }
        log.info("RH {} snapshot for user {}: {}", captureKind, ownerUserId, message);
        return new RobinhoodRhDailyCaptureResultDto(true, snapshotAt, captured, message);
    }

    private RobinhoodRhDailyTrackerPriorPullDto buildPriorPullBeforeDay(
            LocalDate dayDate, List<RobinhoodRhDailySnapshot> allYearRows) {
        Instant dayStart = dayDate.atStartOfDay(CENTRAL).toInstant();
        Map<Instant, List<RobinhoodRhDailySnapshot>> byInstant = new TreeMap<>(Comparator.reverseOrder());
        for (RobinhoodRhDailySnapshot row : allYearRows) {
            Instant at = row.getSnapshotAt();
            if (at == null || !at.isBefore(dayStart)) {
                continue;
            }
            byInstant.computeIfAbsent(at, k -> new ArrayList<>()).add(row);
        }
        if (byInstant.isEmpty()) {
            return null;
        }
        List<RobinhoodRhDailySnapshot> batch = new ArrayList<>(byInstant.values().iterator().next());
        batch.sort(Comparator.comparing(RobinhoodRhDailySnapshot::getAccountSuffix));
        BigDecimal combined = BigDecimal.ZERO;
        List<RobinhoodRhDailyTrackerPriorPullAccountDto> accounts = new ArrayList<>();
        for (RobinhoodRhDailySnapshot row : batch) {
            combined = combined.add(nullToZero(row.getTotalAccountValue()));
            accounts.add(new RobinhoodRhDailyTrackerPriorPullAccountDto(
                    row.getAccountSuffix(), scaleMoney(row.getTotalAccountValue())));
        }
        RobinhoodRhDailySnapshot sample = batch.get(0);
        return new RobinhoodRhDailyTrackerPriorPullDto(
                sample.getSnapshotDate(),
                sample.getSnapshotAt(),
                sample.getCaptureKind(),
                scaleMoney(combined),
                List.copyOf(accounts));
    }

    private List<RobinhoodRhDailyTrackerManualCaptureDto> buildCapturesGroupedByInstant(
            long ownerUserId,
            List<RobinhoodRhDailySnapshot> dayRows,
            List<RobinhoodRhDailySnapshot> allYearRows,
            Map<Long, RhDailyTrackerAlertEvent> alertsBySnapshotId) {
        if (dayRows.isEmpty()) {
            return List.of();
        }
        Map<Instant, List<RobinhoodRhDailySnapshot>> byInstant = new TreeMap<>(Comparator.reverseOrder());
        for (RobinhoodRhDailySnapshot row : dayRows) {
            byInstant.computeIfAbsent(row.getSnapshotAt(), k -> new ArrayList<>()).add(row);
        }

        List<RobinhoodRhDailyTrackerManualCaptureDto> out = new ArrayList<>();
        for (Map.Entry<Instant, List<RobinhoodRhDailySnapshot>> entry : byInstant.entrySet()) {
            List<RobinhoodRhDailySnapshot> batch = entry.getValue();
            batch.sort(Comparator.comparing(RobinhoodRhDailySnapshot::getAccountSuffix));
            BigDecimal combined = batch.stream()
                    .map(RobinhoodRhDailySnapshot::getTotalAccountValue)
                    .map(RobinhoodRhDailyTrackerService::nullToZero)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            List<RobinhoodRhDailyTrackerManualCaptureAccountDto> accounts = batch.stream()
                    .map(r -> new RobinhoodRhDailyTrackerManualCaptureAccountDto(
                            r.getId(),
                            r.getAccountSuffix(),
                            r.getLabel(),
                            scaleMoney(r.getTotalAccountValue()),
                            positionsChangedFromPrior(ownerUserId, r, allYearRows),
                            spikeAlertFor(alertsBySnapshotId, r.getId())))
                    .toList();
            out.add(new RobinhoodRhDailyTrackerManualCaptureDto(entry.getKey(), scaleMoney(combined), accounts));
        }
        return out;
    }

    private RobinhoodRhDailySnapshotDetailDto toDetailDto(
            RobinhoodRhDailySnapshot row, RobinhoodRhDailySnapshot prior) {
        // A snapshot is a point-in-time record: show the prices captured at snapshot time.
        // Re-pricing with live quotes here would corrupt historical rows and diverge from the
        // stored equity/total values, so the holdings JSON is deserialized as-is then legacy
        // option rows are normalized to per-share without live re-pricing.
        List<RobinhoodRhHoldingDto> holdings =
                RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                        readJson(row.getHoldingsJson(), new TypeReference<>() {}));
        List<RobinhoodRhHoldingDto> priorHoldings = prior == null
                ? null
                : RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                        readJson(prior.getHoldingsJson(), new TypeReference<>() {}));
        List<RobinhoodRhDailySnapshotHoldingDto> holdingsWithDeltas =
                RobinhoodRhDailySnapshotCompare.holdingsWithPriorDeltas(holdings, priorHoldings);
        List<RobinhoodRhCashFlowEventDto> flows =
                overlayLoggedCashIo(row, readJson(row.getFlowsJson(), new TypeReference<>() {}));
        BigDecimal periodAdded = sumFlowAmounts(flows, true);
        BigDecimal periodRemoved = sumFlowAmounts(flows, false);
        List<RobinhoodAgenticSyncedOrder> ownerOrders =
                syncedOrderRepository.findByOwnerUserIdOrderByUpdatedAtRhDescCreatedAtRhDesc(row.getOwnerUserId());
        List<RobinhoodRhDailyTradeDto> trades = resolveTradesForSnapshot(row, ownerOrders);
        boolean hasPrior = prior != null;
        BigDecimal periodValueChange = hasPrior
                ? scaleMoney(nullToZero(row.getTotalAccountValue())
                        .subtract(nullToZero(prior.getTotalAccountValue()))
                        .subtract(periodAdded)
                        .add(periodRemoved))
                : scaleMoney(row.getPeriodValueChange());
        return new RobinhoodRhDailySnapshotDetailDto(
                row.getId(),
                row.getSnapshotDate(),
                row.getSnapshotAt(),
                row.getCaptureKind(),
                row.getPeriodStartDate(),
                row.getAccountSuffix(),
                row.getLabel(),
                row.getAccountKind(),
                scaleMoney(row.getTotalAccountValue()),
                scaleMoney(row.getCashBalance()),
                scaleMoney(row.getEquityMarketValue()),
                hasPrior
                        ? RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                                row.getTotalAccountValue(), prior.getTotalAccountValue())
                        : null,
                hasPrior
                        ? RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                                row.getCashBalance(), prior.getCashBalance())
                        : null,
                hasPrior
                        ? RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                                row.getEquityMarketValue(), prior.getEquityMarketValue())
                        : null,
                hasPrior ? prior.getSnapshotAt() : null,
                scaleMoney(periodAdded),
                scaleMoney(periodRemoved),
                periodValueChange,
                holdingsWithDeltas,
                flows,
                trades,
                buildDayTape(row, trades));
    }

    private List<RobinhoodRhDayTapePointDto> buildDayTape(
            RobinhoodRhDailySnapshot focus, List<RobinhoodRhDailyTradeDto> dayTrades) {
        if (focus.getOwnerUserId() == null || focus.getAccountSuffix() == null || focus.getSnapshotDate() == null) {
            return List.of();
        }
        List<RobinhoodRhDailySnapshot> dayRows = snapshotRepository
                .findByOwnerUserIdAndAccountSuffixAndSnapshotDateOrderBySnapshotAtAsc(
                        focus.getOwnerUserId(), focus.getAccountSuffix(), focus.getSnapshotDate())
                .stream()
                .filter(r -> !isIncompleteCapture(r))
                .toList();
        if (dayRows.isEmpty()) {
            return List.of();
        }
        Instant firstAt = dayRows.get(0).getSnapshotAt();
        RobinhoodRhDailySnapshot prior = firstAt == null
                ? null
                : skipIncomplete(snapshotRepository
                        .findTopByOwnerUserIdAndAccountSuffixAndSnapshotAtLessThanOrderBySnapshotAtDesc(
                                focus.getOwnerUserId(), focus.getAccountSuffix(), firstAt)
                        .orElse(null));
        List<RobinhoodRhDailyTradeDto> trades = dayTrades == null ? List.of() : dayTrades;
        boolean hasScheduled = dayRows.stream()
                .anyMatch(r -> RobinhoodRhDailyCaptureKind.SCHEDULED.equals(r.getCaptureKind()));
        List<RobinhoodRhCashFlowEventDto> dayLoggedFlows = overlayLoggedCashIo(
                focus, List.of());
        List<RobinhoodRhDayTapePointDto> out = new ArrayList<>();
        for (int i = 0; i < dayRows.size(); i++) {
            RobinhoodRhDailySnapshot row = dayRows.get(i);
            Instant from = prior == null ? null : prior.getSnapshotAt();
            Instant to = row.getSnapshotAt();
            List<RobinhoodRhDailyTradeDto> hourTrades = trades.stream()
                    .filter(t -> tradeInWindow(t.executedAt(), from, to))
                    .sorted(Comparator.comparing(
                            RobinhoodRhDailyTradeDto::executedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                    .toList();
            List<RobinhoodRhHoldingDto> holdings =
                    RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                            readJson(row.getHoldingsJson(), new TypeReference<>() {}));
            List<RobinhoodRhHoldingDto> priorHoldings = prior == null
                    ? null
                    : RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                            readJson(prior.getHoldingsJson(), new TypeReference<>() {}));
            List<RobinhoodRhDailySnapshotHoldingDto> moves = tapeHoldingMoves(
                    RobinhoodRhDailySnapshotCompare.holdingsWithPriorDeltas(holdings, priorHoldings));
            BigDecimal valueChange = prior == null
                    ? null
                    : RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                            row.getTotalAccountValue(), prior.getTotalAccountValue());
            BigDecimal cashChange = prior == null
                    ? null
                    : RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                            row.getCashBalance(), prior.getCashBalance());
            BigDecimal equityChange = prior == null
                    ? null
                    : RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                            row.getEquityMarketValue(), prior.getEquityMarketValue());
            List<RobinhoodRhCashFlowEventDto> hourFlows =
                    readJson(row.getFlowsJson(), new TypeReference<>() {});
            boolean attachDayFlows = RobinhoodRhDailyCaptureKind.SCHEDULED.equals(row.getCaptureKind())
                    || (!hasScheduled && i == dayRows.size() - 1);
            if (attachDayFlows) {
                hourFlows = mergeCashFlows(hourFlows, dayLoggedFlows);
            }
            out.add(new RobinhoodRhDayTapePointDto(
                    row.getId() == null ? 0L : row.getId(),
                    row.getSnapshotAt(),
                    row.getCaptureKind(),
                    scaleMoney(row.getTotalAccountValue()),
                    scaleMoney(row.getCashBalance()),
                    scaleMoney(row.getEquityMarketValue()),
                    valueChange,
                    cashChange,
                    equityChange,
                    hourTrades,
                    moves,
                    hourFlows == null ? List.of() : hourFlows));
            prior = row;
        }
        return out;
    }


    /** Steps back past captures that were stored without Robinhood's portfolio totals. */
    private RobinhoodRhDailySnapshot skipIncomplete(RobinhoodRhDailySnapshot prior) {
        RobinhoodRhDailySnapshot current = prior;
        for (int hops = 0; current != null && hops < 10 && isIncompleteCapture(current); hops++) {
            current = snapshotRepository
                    .findTopByOwnerUserIdAndAccountSuffixAndSnapshotAtLessThanOrderBySnapshotAtDesc(
                            current.getOwnerUserId(), current.getAccountSuffix(), current.getSnapshotAt())
                    .orElse(null);
        }
        return current;
    }

    private boolean isIncompleteCapture(RobinhoodRhDailySnapshot row) {
        if (RobinhoodRhDailyCaptureKind.SCHEDULED.equals(row.getCaptureKind())
                || row.getSnapshotAt() == null
                || !positionsOnly(row)) {
            return false;
        }
        return isIncompleteCapture(snapshotRepository.findByOwnerUserIdAndSnapshotAtAndCaptureKind(
                row.getOwnerUserId(), row.getSnapshotAt(), row.getCaptureKind()));
    }

    /**
     * A capture taken while Robinhood sent no portfolio totals: every account shows $0 cash and a total equal
     * to its positions. It would read as a sudden drop and rebound, so the day's timeline leaves it out.
     */
    static boolean isIncompleteCapture(List<RobinhoodRhDailySnapshot> capture) {
        return capture != null
                && capture.size() > 1
                && capture.stream().allMatch(RobinhoodRhDailyTrackerService::positionsOnly)
                && capture.stream().anyMatch(r -> nullToZero(r.getTotalAccountValue()).signum() != 0);
    }

    private static boolean positionsOnly(RobinhoodRhDailySnapshot row) {
        return nullToZero(row.getCashBalance()).signum() == 0
                && nullToZero(row.getTotalAccountValue()).compareTo(nullToZero(row.getEquityMarketValue())) == 0;
    }

    /** Holdings that explain an hour's swing: qty hops or mark moves of at least $1, largest first (cap 12). */
    static List<RobinhoodRhDailySnapshotHoldingDto> tapeHoldingMoves(List<RobinhoodRhDailySnapshotHoldingDto> deltas) {
        if (deltas == null || deltas.isEmpty()) {
            return List.of();
        }
        BigDecimal minQty = new BigDecimal("0.0000005");
        BigDecimal minValue = BigDecimal.ONE;
        return deltas.stream()
                .filter(h -> (h.quantityChange() != null && h.quantityChange().abs().compareTo(minQty) > 0)
                        || (h.marketValueChange() != null && h.marketValueChange().abs().compareTo(minValue) >= 0))
                .sorted(Comparator.comparing(
                        (RobinhoodRhDailySnapshotHoldingDto h) ->
                                h.marketValueChange() == null ? BigDecimal.ZERO : h.marketValueChange().abs(),
                        Comparator.reverseOrder()))
                .limit(12)
                .toList();
    }

    private static boolean tradeInWindow(Instant executedAt, Instant fromExclusive, Instant toInclusive) {
        if (executedAt == null || toInclusive == null) {
            return false;
        }
        if (fromExclusive != null && !executedAt.isAfter(fromExclusive)) {
            return false;
        }
        return !executedAt.isAfter(toInclusive);
    }

    /**
     * Trades for the expanded day panel. Prefer the official {@code SCHEDULED} (9 PM) snapshots; when those
     * are missing or empty, fall back to stored trades on intraday/manual captures, then live synced orders
     * for the period since the prior scheduled day.
     */
    List<RobinhoodRhDailyTradeDto> buildDayTrades(
            LocalDate dayDate,
            List<RobinhoodRhDailySnapshot> dayScheduled,
            List<RobinhoodRhDailySnapshot> dayIntraday,
            List<RobinhoodRhDailySnapshot> dayManual,
            LocalDate previousScheduledDate,
            List<RobinhoodAgenticSyncedOrder> ownerOrders,
            Map<String, RobinhoodRhDailyTrackerAccountColumnDto> columnBySuffix) {
        List<RobinhoodRhDailyTradeDto> fromScheduled = tradesFromSnapshots(dayScheduled, ownerOrders);
        if (!fromScheduled.isEmpty()) {
            return fromScheduled;
        }

        List<RobinhoodRhDailySnapshot> pointInTime = new ArrayList<>(dayIntraday.size() + dayManual.size());
        pointInTime.addAll(dayIntraday);
        pointInTime.addAll(dayManual);
        List<RobinhoodRhDailyTradeDto> fromCaptures = tradesFromLatestCapturePerAccount(pointInTime, ownerOrders);
        if (!fromCaptures.isEmpty()) {
            return fromCaptures;
        }

        List<RobinhoodRhDailyTradeDto> fromOrders = new ArrayList<>();
        for (RobinhoodRhDailyTrackerAccountColumnDto column : columnBySuffix.values()) {
            for (RobinhoodRhDailyTradeDto trade :
                    tradesInPeriod(ownerOrders, column.accountSuffix(), previousScheduledDate, dayDate)) {
                fromOrders.add(trade.withAccount(column.accountSuffix(), column.label()));
            }
        }
        return dedupeTrades(fromOrders);
    }

    private List<RobinhoodRhDailyTradeDto> tradesFromSnapshots(
            List<RobinhoodRhDailySnapshot> rows, List<RobinhoodAgenticSyncedOrder> ownerOrders) {
        List<RobinhoodRhDailyTradeDto> out = new ArrayList<>();
        for (RobinhoodRhDailySnapshot row : rows) {
            for (RobinhoodRhDailyTradeDto trade : resolveTradesForSnapshot(row, ownerOrders)) {
                out.add(trade.withAccount(row.getAccountSuffix(), row.getLabel()));
            }
        }
        return dedupeTrades(out);
    }

    private List<RobinhoodRhDailyTradeDto> tradesFromLatestCapturePerAccount(
            List<RobinhoodRhDailySnapshot> rows, List<RobinhoodAgenticSyncedOrder> ownerOrders) {
        if (rows.isEmpty()) {
            return List.of();
        }
        Map<String, RobinhoodRhDailySnapshot> latestBySuffix = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : rows) {
            latestBySuffix.merge(
                    row.getAccountSuffix(),
                    row,
                    (left, right) -> {
                        Instant leftAt = left.getSnapshotAt();
                        Instant rightAt = right.getSnapshotAt();
                        if (leftAt == null) {
                            return right;
                        }
                        if (rightAt == null) {
                            return left;
                        }
                        return rightAt.isAfter(leftAt) ? right : left;
                    });
        }
        return tradesFromSnapshots(new ArrayList<>(latestBySuffix.values()), ownerOrders);
    }

    private static List<RobinhoodRhDailyTradeDto> dedupeTrades(List<RobinhoodRhDailyTradeDto> trades) {
        Map<String, RobinhoodRhDailyTradeDto> unique = new LinkedHashMap<>();
        for (RobinhoodRhDailyTradeDto trade : trades) {
            String key = String.join(
                    "\u0000",
                    trade.accountSuffix() == null ? "" : trade.accountSuffix(),
                    trade.symbol() == null ? "" : trade.symbol(),
                    trade.side() == null ? "" : trade.side(),
                    trade.executedAt() == null ? "" : trade.executedAt().toString());
            unique.putIfAbsent(key, trade);
        }
        List<RobinhoodRhDailyTradeDto> out = new ArrayList<>(unique.values());
        out.sort(Comparator.comparing(
                RobinhoodRhDailyTradeDto::executedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return out;
    }

    private List<RobinhoodRhDailyTradeDto> resolveTradesForSnapshot(
            RobinhoodRhDailySnapshot row, List<RobinhoodAgenticSyncedOrder> ownerOrders) {
        List<RobinhoodRhDailyTradeDto> stored = readJson(row.getTradesJson(), new TypeReference<>() {});
        if (!stored.isEmpty()) {
            return stored;
        }
        return tradesInPeriod(ownerOrders, row.getAccountSuffix(), row.getPeriodStartDate(), row.getSnapshotDate());
    }

    /**
     * Executed trades for one account within the snapshot period (period start exclusive → snapshot date inclusive).
     * Only filled/executed orders count; open/queued/cancelled states are excluded.
     */
    private List<RobinhoodRhDailyTradeDto> tradesInPeriod(
            List<RobinhoodAgenticSyncedOrder> orders,
            String accountSuffix,
            LocalDate periodStartExclusive,
            LocalDate periodEndInclusive) {
        if (orders == null || orders.isEmpty() || accountSuffix == null) {
            return List.of();
        }
        String suffix = accountSuffix.trim();
        List<RobinhoodRhDailyTradeDto> out = new ArrayList<>();
        for (RobinhoodAgenticSyncedOrder order : orders) {
            if (!suffix.equals(lastFour(order.getAccountNumber()))) {
                continue;
            }
            if (!isExecutedTrade(order.getState())) {
                continue;
            }
            Instant executedAt = order.getUpdatedAtRh() != null ? order.getUpdatedAtRh() : order.getCreatedAtRh();
            if (executedAt == null) {
                continue;
            }
            LocalDate tradeDate = executedAt.atZone(CENTRAL).toLocalDate();
            if (periodStartExclusive != null && !tradeDate.isAfter(periodStartExclusive)) {
                continue;
            }
            if (tradeDate.isAfter(periodEndInclusive)) {
                continue;
            }
            out.add(new RobinhoodRhDailyTradeDto(
                    order.getSymbol(),
                    order.getSide(),
                    order.getOrderType(),
                    order.getQuantity(),
                    order.getAveragePrice(),
                    order.getLimitPrice(),
                    order.getState(),
                    executedAt));
        }
        out.sort(Comparator.comparing(
                RobinhoodRhDailyTradeDto::executedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return out;
    }

    private static boolean isExecutedTrade(String state) {
        if (state == null) {
            return false;
        }
        String s = state.trim().toLowerCase(Locale.ROOT);
        return s.equals("filled")
                || s.equals("partially_filled")
                || s.equals("completed")
                || s.equals("executed")
                || s.contains("fill");
    }

    private static String lastFour(String accountNumber) {
        if (accountNumber == null) {
            return null;
        }
        String digits = accountNumber.replaceAll("\\D", "");
        if (digits.length() < 4) {
            return null;
        }
        return digits.substring(digits.length() - 4);
    }

    private String buildNoAccountsCaptureMessage(long ownerUserId, RobinhoodRhAccountsTrackDto track) {
        if (connectionRepository.findByOwnerUserId(ownerUserId).isEmpty()) {
            return "No Agentic Trading connection — connect your Robinhood Agentic profile first, then Sync now and Capture now.";
        }
        Set<String> profileSuffixes = accountTrackerConfigService.dailyTrackerProfileSuffixes(ownerUserId);
        LinkedHashSet<String> syncedSuffixes = new LinkedHashSet<>();
        for (RobinhoodRhAccountSummaryDto acct : track.accounts()) {
            if (acct.accountSuffix() != null && !acct.accountSuffix().isBlank()) {
                syncedSuffixes.add(acct.accountSuffix().trim());
            }
        }
        if (syncedSuffixes.isEmpty()) {
            return "No synced Robinhood accounts yet — open Agentic Trading, click Sync now, then Capture now.";
        }
        if (!profileSuffixes.isEmpty()) {
            boolean anyProfileMatch = syncedSuffixes.stream().anyMatch(profileSuffixes::contains);
            if (!anyProfileMatch) {
                return "Synced accounts (••••"
                        + String.join(", ••••", syncedSuffixes)
                        + ") do not match your Daily Tracker profile (••••"
                        + String.join(", ••••", profileSuffixes)
                        + "). Reconnect the correct Agentic profile and Sync now.";
            }
        }
        return "No Daily Tracker accounts to snapshot — sync holdings from your Agentic profile, then try Capture now again.";
    }

    private List<RobinhoodRhDailySnapshot> visibleSnapshots(long ownerUserId, List<RobinhoodRhDailySnapshot> rows) {
        return rows.stream()
                .filter(r -> !isHiddenAccount(ownerUserId, r.getAccountSuffix()))
                .toList();
    }

    private List<RhScheduledTotalRow> visibleScheduledTotals(long ownerUserId, List<RhScheduledTotalRow> rows) {
        return rows.stream()
                .filter(r -> !isHiddenAccount(ownerUserId, r.accountSuffix()))
                .toList();
    }

    private boolean isHiddenAccount(long ownerUserId, String suffix) {
        return !isDailyTrackerAccount(ownerUserId, suffix);
    }

    private static RobinhoodRhDailyTrackerAccountColumnDto accountColumn(RobinhoodRhDailySnapshot row) {
        return new RobinhoodRhDailyTrackerAccountColumnDto(
                row.getAccountSuffix(),
                RobinhoodRhDailyTrackerAccountPolicy.displayLabel(row.getAccountSuffix()),
                row.getAccountKind());
    }

    /** See {@link RobinhoodAccountTrackerConfigService#isDailyTrackerSuffix}. */
    private boolean isDailyTrackerAccount(long ownerUserId, String suffix) {
        return accountTrackerConfigService.isDailyTrackerSuffix(ownerUserId, suffix);
    }

    private static List<RobinhoodRhDailySnapshot> scheduledOnly(List<RobinhoodRhDailySnapshot> rows) {
        return rows.stream()
                .filter(r -> RobinhoodRhDailyCaptureKind.SCHEDULED.equals(r.getCaptureKind()))
                .toList();
    }

    private static List<RobinhoodRhDailySnapshot> manualOnly(List<RobinhoodRhDailySnapshot> rows) {
        return rows.stream()
                .filter(r -> RobinhoodRhDailyCaptureKind.MANUAL.equals(r.getCaptureKind()))
                .toList();
    }

    private static List<RobinhoodRhDailySnapshot> intradayOnly(List<RobinhoodRhDailySnapshot> rows) {
        return rows.stream()
                .filter(r -> RobinhoodRhDailyCaptureKind.INTRADAY.equals(r.getCaptureKind()))
                .toList();
    }

    private static boolean isPointInTimeCaptureKind(String captureKind) {
        return RobinhoodRhDailyCaptureKind.MANUAL.equals(captureKind)
                || RobinhoodRhDailyCaptureKind.INTRADAY.equals(captureKind);
    }

    private Map<Long, RhDailyTrackerAlertEvent> loadSpikeAlertsBySnapshotId(
            long ownerUserId, Set<Long> snapshotIds) {
        if (snapshotIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, RhDailyTrackerAlertEvent> out = new HashMap<>();
        for (RhDailyTrackerAlertEvent event :
                alertEventRepository.findByOwnerUserIdAndSnapshotIdIn(ownerUserId, snapshotIds)) {
            if (event.getSnapshotId() == null || "TEST".equals(event.getTriggerReasons())) {
                continue;
            }
            out.putIfAbsent(event.getSnapshotId(), event);
        }
        return out;
    }

    private static RhDailyTrackerSnapshotAlertDto spikeAlertFor(
            Map<Long, RhDailyTrackerAlertEvent> alertsBySnapshotId, long snapshotId) {
        RhDailyTrackerAlertEvent event = alertsBySnapshotId.get(snapshotId);
        if (event == null) {
            return RhDailyTrackerSnapshotAlertDto.none();
        }
        return new RhDailyTrackerSnapshotAlertDto(
                true,
                event.getEmailStatus(),
                event.getTriggerReasons(),
                event.getDeltaDollars() == null ? null : scaleMoney(event.getDeltaDollars()),
                event.getDeltaPercent());
    }

    /**
     * Per-request index of the loaded rows: each account's rows by time (for the prior-capture lookup) and each
     * row's holdings quantities parsed once. Without it the report scanned every row for every row and parsed
     * the holdings JSON of both rows each time, which took tens of seconds for a year of hourly captures.
     */
    private static final class PriorIndex {
        final List<RobinhoodRhDailySnapshot> source;
        final Map<String, List<RobinhoodRhDailySnapshot>> bySuffix = new HashMap<>();
        final Map<Long, Map<String, BigDecimal>> quantities = new HashMap<>();

        PriorIndex(List<RobinhoodRhDailySnapshot> rows) {
            this.source = rows;
            for (RobinhoodRhDailySnapshot r : rows) {
                if (r.getSnapshotAt() != null && r.getAccountSuffix() != null) {
                    bySuffix.computeIfAbsent(r.getAccountSuffix(), k -> new ArrayList<>()).add(r);
                }
            }
            for (List<RobinhoodRhDailySnapshot> list : bySuffix.values()) {
                list.sort(Comparator.comparing(RobinhoodRhDailySnapshot::getSnapshotAt));
            }
        }

        /** Newest row of the account captured strictly before {@code before}; null when none. */
        RobinhoodRhDailySnapshot priorBefore(String suffix, Instant before) {
            List<RobinhoodRhDailySnapshot> list = bySuffix.get(suffix);
            if (list == null) {
                return null;
            }
            int lo = 0;
            int hi = list.size() - 1;
            RobinhoodRhDailySnapshot found = null;
            while (lo <= hi) {
                int mid = (lo + hi) >>> 1;
                if (list.get(mid).getSnapshotAt().isBefore(before)) {
                    found = list.get(mid);
                    lo = mid + 1;
                } else {
                    hi = mid - 1;
                }
            }
            return found;
        }

        Map<String, BigDecimal> quantitiesOf(RobinhoodRhDailySnapshot row) {
            Long id = row.getId();
            if (id == null) {
                return RobinhoodRhDailySnapshotCompare.holdingsQuantityByPositionKey(row);
            }
            return quantities.computeIfAbsent(id, k -> RobinhoodRhDailySnapshotCompare.holdingsQuantityByPositionKey(row));
        }
    }

    private final ThreadLocal<PriorIndex> priorIndexCache = new ThreadLocal<>();

    private PriorIndex priorIndex(List<RobinhoodRhDailySnapshot> allRows) {
        PriorIndex index = priorIndexCache.get();
        if (index == null || index.source != allRows) {
            index = new PriorIndex(allRows);
            priorIndexCache.set(index);
        }
        return index;
    }

    private boolean positionsChangedFromPrior(
            long ownerUserId, RobinhoodRhDailySnapshot current, List<RobinhoodRhDailySnapshot> allRows) {
        String suffix = current.getAccountSuffix();
        if (suffix == null
                || RobinhoodRhDailyTrackerAccountPolicy.POSITION_CHANGE_HIGHLIGHT_EXCLUDED_SUFFIX.equals(
                        suffix.trim())) {
            return false;
        }
        Instant at = current.getSnapshotAt();
        if (at == null) {
            return false;
        }
        PriorIndex index = priorIndex(allRows);
        RobinhoodRhDailySnapshot prior = index.priorBefore(suffix.trim(), at);
        if (prior == null) {
            return false;
        }
        return !index.quantitiesOf(prior).equals(index.quantitiesOf(current));
    }

    private RobinhoodRhDailyTrackerAccountCellDto buildScheduledAccountCell(
            RobinhoodRhDailySnapshot row,
            RobinhoodRhDailySnapshot priorScheduled,
            BigDecimal previousScheduledTotal,
            List<RobinhoodRhDailyTradeDto> rowTrades,
            boolean positionsChanged,
            RhDailyTrackerSnapshotAlertDto spike,
            Map<String, List<RobinhoodAccountCashIo>> cashIoBySuffix) {
        List<RobinhoodRhCashFlowEventDto> flows = overlayLoggedCashIo(
                row, readJson(row.getFlowsJson(), new TypeReference<>() {}), cashIoBySuffix);
        BigDecimal periodAdded = sumFlowAmounts(flows, true);
        BigDecimal periodRemoved = sumFlowAmounts(flows, false);
        BigDecimal priorTotal = previousScheduledTotal != null
                ? previousScheduledTotal
                : (priorScheduled == null ? null : priorScheduled.getTotalAccountValue());
        BigDecimal bookDelta = priorTotal == null
                ? null
                : nullToZero(row.getTotalAccountValue()).subtract(nullToZero(priorTotal));
        BigDecimal periodValueChange = bookDelta == null
                ? scaleMoney(row.getPeriodValueChange())
                : scaleMoney(bookDelta.subtract(periodAdded).add(periodRemoved));
        BigDecimal accountTotalChange = bookDelta == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : scaleMoney(bookDelta);
        boolean flowActivity = periodAdded.signum() != 0 || periodRemoved.signum() != 0 || !flows.isEmpty();
        return new RobinhoodRhDailyTrackerAccountCellDto(
                row.getId() == null ? 0L : row.getId(),
                row.getAccountSuffix(),
                scaleMoney(row.getTotalAccountValue()),
                accountTotalChange,
                scaleMoney(periodAdded),
                scaleMoney(periodRemoved),
                periodValueChange,
                flowActivity,
                rowTrades == null ? 0 : rowTrades.size(),
                positionsChanged,
                spike == null ? RhDailyTrackerSnapshotAlertDto.none() : spike,
                scaleMoney(row.getCashBalance()),
                scaleMoney(row.getEquityMarketValue()),
                priorScheduled == null
                        ? null
                        : RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                                row.getCashBalance(), priorScheduled.getCashBalance()),
                priorScheduled == null
                        ? null
                        : RobinhoodRhDailySnapshotCompare.signedMoneyDelta(
                                row.getEquityMarketValue(), priorScheduled.getEquityMarketValue()),
                flows,
                holdingBriefs(row, priorScheduled));
    }

    private List<RobinhoodRhDailyTrackerHoldingBriefDto> holdingBriefs(
            RobinhoodRhDailySnapshot row, RobinhoodRhDailySnapshot prior) {
        List<RobinhoodRhHoldingDto> holdings =
                RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                        readJson(row.getHoldingsJson(), new TypeReference<>() {}));
        List<RobinhoodRhHoldingDto> priorHoldings = prior == null
                ? null
                : RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(
                        readJson(prior.getHoldingsJson(), new TypeReference<>() {}));
        List<RobinhoodRhDailySnapshotHoldingDto> withDeltas =
                RobinhoodRhDailySnapshotCompare.holdingsWithPriorDeltas(holdings, priorHoldings);
        withDeltas.sort((a, b) -> {
            boolean aMoved = a.quantityChange() != null
                    && a.quantityChange().abs().compareTo(new BigDecimal("0.0000005")) > 0;
            boolean bMoved = b.quantityChange() != null
                    && b.quantityChange().abs().compareTo(new BigDecimal("0.0000005")) > 0;
            if (aMoved != bMoved) {
                return aMoved ? -1 : 1;
            }
            return nullToZero(b.holding() == null ? null : b.holding().marketValue())
                    .abs()
                    .compareTo(nullToZero(a.holding() == null ? null : a.holding().marketValue()).abs());
        });
        List<RobinhoodRhDailyTrackerHoldingBriefDto> out = new ArrayList<>();
        for (RobinhoodRhDailySnapshotHoldingDto item : withDeltas) {
            if (item.holding() == null) {
                continue;
            }
            out.add(new RobinhoodRhDailyTrackerHoldingBriefDto(
                    item.holding().symbol(),
                    item.holding().positionType(),
                    item.holding().quantity(),
                    scaleMoney(item.holding().marketValue()),
                    item.quantityChange(),
                    item.marketValueChange(),
                    item.exited()));
            if (out.size() >= 12) {
                break;
            }
        }
        return out;
    }

    private static Map<String, RobinhoodRhDailySnapshot> indexBySuffix(List<RobinhoodRhDailySnapshot> rows) {
        Map<String, RobinhoodRhDailySnapshot> out = new LinkedHashMap<>();
        if (rows == null) {
            return out;
        }
        for (RobinhoodRhDailySnapshot row : rows) {
            if (row.getAccountSuffix() != null) {
                out.putIfAbsent(row.getAccountSuffix(), row);
            }
        }
        return out;
    }

    private Map<String, List<RobinhoodAccountCashIo>> loadCashIoBySuffix(
            long ownerUserId, LocalDate from, LocalDate to) {
        Map<String, List<RobinhoodAccountCashIo>> out = new HashMap<>();
        for (RobinhoodAccountCashIo row :
                cashIoRepository.findByOwnerUserIdAndActivityDateBetweenOrderByActivityDateDescIdDesc(
                        ownerUserId, from, to)) {
            if (row.getAccountSuffix() == null || row.getAccountSuffix().isBlank()) {
                continue;
            }
            out.computeIfAbsent(row.getAccountSuffix().trim(), k -> new ArrayList<>()).add(row);
        }
        return out;
    }

    private List<RobinhoodRhCashFlowEventDto> overlayLoggedCashIo(
            RobinhoodRhDailySnapshot row, List<RobinhoodRhCashFlowEventDto> existing) {
        return overlayLoggedCashIo(row, existing, null);
    }

    private List<RobinhoodRhCashFlowEventDto> overlayLoggedCashIo(
            RobinhoodRhDailySnapshot row,
            List<RobinhoodRhCashFlowEventDto> existing,
            Map<String, List<RobinhoodAccountCashIo>> cashIoBySuffix) {
        List<RobinhoodRhCashFlowEventDto> extras = List.of();
        if (row.getAccountSuffix() != null && row.getSnapshotDate() != null) {
            LocalDate snapshotDate = row.getSnapshotDate();
            LocalDate periodStart = row.getPeriodStartDate();
            LocalDate fromInclusive = periodStart == null ? snapshotDate : periodStart.plusDays(1);
            if (fromInclusive.isAfter(snapshotDate)) {
                fromInclusive = snapshotDate;
            }
            final LocalDate periodFrom = fromInclusive;
            List<RobinhoodAccountCashIo> source;
            if (cashIoBySuffix != null) {
                source = cashIoBySuffix.getOrDefault(row.getAccountSuffix().trim(), List.of());
            } else if (row.getOwnerUserId() != null) {
                source = cashIoRepository
                        .findByOwnerUserIdAndAccountSuffixAndActivityDateBetweenOrderByActivityDateDescIdDesc(
                                row.getOwnerUserId(), row.getAccountSuffix(), periodFrom, snapshotDate);
            } else {
                source = List.of();
            }
            extras = source.stream()
                    .filter(extra -> extra.getActivityDate() != null
                            && !extra.getActivityDate().isBefore(periodFrom)
                            && !extra.getActivityDate().isAfter(snapshotDate))
                    .map(extra -> RobinhoodCashFlowClassifier.fromLoggedCashIo(
                            extra.getActivityDate(), extra.getDirection(), extra.getAmount(), extra.getNote()))
                    .toList();
        }
        return mergeCashFlows(existing, extras);
    }

    private static List<RobinhoodRhCashFlowEventDto> mergeCashFlows(
            List<RobinhoodRhCashFlowEventDto> existing, List<RobinhoodRhCashFlowEventDto> extras) {
        List<RobinhoodRhCashFlowEventDto> out = new ArrayList<>(existing == null ? List.of() : existing);
        if (extras != null) {
            for (RobinhoodRhCashFlowEventDto event : extras) {
                if (!alreadyHasCashFlow(out, event)) {
                    out.add(event);
                }
            }
        }
        out.sort(Comparator.comparing(
                RobinhoodRhCashFlowEventDto::activityDate, Comparator.nullsLast(Comparator.naturalOrder())));
        return out;
    }

    private static boolean alreadyHasCashFlow(
            List<RobinhoodRhCashFlowEventDto> list, RobinhoodRhCashFlowEventDto event) {
        for (RobinhoodRhCashFlowEventDto existing : list) {
            if (existing.activityDate() != null
                    && existing.activityDate().equals(event.activityDate())
                    && Objects.equals(existing.direction(), event.direction())
                    && nullToZero(existing.amount())
                                    .subtract(nullToZero(event.amount()))
                                    .abs()
                                    .compareTo(new BigDecimal("0.02"))
                            <= 0) {
                return true;
            }
        }
        return false;
    }

    private static List<RobinhoodRhCashFlowEventDto> flowsInPeriod(
            List<RobinhoodRhCashFlowEventDto> all, LocalDate periodStartExclusive, LocalDate periodEndInclusive) {
        if (all == null || all.isEmpty()) {
            return List.of();
        }
        List<RobinhoodRhCashFlowEventDto> out = new ArrayList<>();
        for (RobinhoodRhCashFlowEventDto event : all) {
            if ("STARTING_BALANCE".equals(event.flowCategory())) {
                continue;
            }
            if (event.activityDate() == null) {
                continue;
            }
            if (periodStartExclusive != null
                    && (event.activityDate().isBefore(periodStartExclusive)
                            || event.activityDate().equals(periodStartExclusive))) {
                continue;
            }
            if (event.activityDate().isAfter(periodEndInclusive)) {
                continue;
            }
            out.add(event);
        }
        return out;
    }

    private static BigDecimal sumFlowAmounts(List<RobinhoodRhCashFlowEventDto> flows, boolean added) {
        BigDecimal total = BigDecimal.ZERO;
        for (RobinhoodRhCashFlowEventDto flow : flows) {
            if ("IN".equals(flow.direction()) && added) {
                total = total.add(nullToZero(flow.amount()));
            } else if ("OUT".equals(flow.direction()) && !added) {
                total = total.add(nullToZero(flow.amount()));
            }
        }
        return total;
    }

    private static boolean matchesMonthFilter(LocalDate date, Set<Integer> monthFilter) {
        return monthFilter == null || monthFilter.contains(date.getMonthValue());
    }

    /** Full snapshot rows for selected months, plus a short lookback so day-1 deltas stay correct. */
    record SnapshotQueryWindow(LocalDate start, LocalDate end, LocalDate monthStart) {}

    static SnapshotQueryWindow snapshotQueryWindow(int year, Set<Integer> monthFilter) {
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate yearEnd = LocalDate.of(year, 12, 31);
        if (monthFilter == null || monthFilter.isEmpty() || monthFilter.size() == 12) {
            return new SnapshotQueryWindow(yearStart, yearEnd, yearStart);
        }
        int minM = monthFilter.stream().min(Integer::compareTo).orElse(1);
        int maxM = monthFilter.stream().max(Integer::compareTo).orElse(12);
        LocalDate monthStart = LocalDate.of(year, minM, 1);
        return new SnapshotQueryWindow(monthStart.minusDays(7), YearMonth.of(year, maxM).atEndOfMonth(), monthStart);
    }

    private List<RobinhoodRhDailySnapshot> loadSnapshotWindow(
            long ownerUserId, LocalDate yearStart, SnapshotQueryWindow window) {
        List<RobinhoodRhDailySnapshot> rows = new ArrayList<>(visibleSnapshots(
                ownerUserId,
                snapshotRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
                        ownerUserId, window.start(), window.end())));
        if (!window.monthStart().isAfter(yearStart)) {
            return rows;
        }
        LocalDate beforeMonth = window.monthStart().minusDays(1);
        List<RhScheduledTotalRow> priorTotals = visibleScheduledTotals(
                ownerUserId, snapshotRepository.findScheduledTotalsBetween(ownerUserId, yearStart, beforeMonth));
        if (priorTotals.isEmpty()) {
            return rows;
        }
        LocalDate priorScheduled = priorTotals.get(0).snapshotDate();
        if (!priorScheduled.isBefore(window.start())) {
            return rows;
        }
        List<RobinhoodRhDailySnapshot> priorDay = visibleSnapshots(
                ownerUserId,
                snapshotRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
                        ownerUserId, priorScheduled, priorScheduled));
        if (priorDay.isEmpty()) {
            return rows;
        }
        List<RobinhoodRhDailySnapshot> merged = new ArrayList<>(priorDay.size() + rows.size());
        merged.addAll(priorDay);
        merged.addAll(rows);
        return merged;
    }

    private static BigDecimal latestCombinedFromTotals(List<RhScheduledTotalRow> rows) {
        if (rows.isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        LocalDate latest = rows.stream()
                .map(RhScheduledTotalRow::snapshotDate)
                .max(LocalDate::compareTo)
                .orElse(null);
        if (latest == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal sum = rows.stream()
                .filter(r -> latest.equals(r.snapshotDate()))
                .map(RhScheduledTotalRow::totalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return scaleMoney(sum);
    }

    private static BigDecimal combinedChangeFromTotals(List<RhScheduledTotalRow> rows) {
        if (rows.isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        LocalDate earliest = rows.stream()
                .map(RhScheduledTotalRow::snapshotDate)
                .min(LocalDate::compareTo)
                .orElse(null);
        LocalDate latest = rows.stream()
                .map(RhScheduledTotalRow::snapshotDate)
                .max(LocalDate::compareTo)
                .orElse(null);
        if (earliest == null || latest == null || earliest.equals(latest)) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal start = rows.stream()
                .filter(r -> earliest.equals(r.snapshotDate()))
                .map(RhScheduledTotalRow::totalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal end = rows.stream()
                .filter(r -> latest.equals(r.snapshotDate()))
                .map(RhScheduledTotalRow::totalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return scaleMoney(end.subtract(start));
    }

    private static BigDecimal latestCombinedTotal(List<RobinhoodRhDailySnapshot> rows) {
        if (rows.isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        LocalDate latest = rows.stream()
                .map(RobinhoodRhDailySnapshot::getSnapshotDate)
                .max(LocalDate::compareTo)
                .orElse(null);
        if (latest == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal sum = rows.stream()
                .filter(r -> latest.equals(r.getSnapshotDate()))
                .map(RobinhoodRhDailySnapshot::getTotalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return scaleMoney(sum);
    }

    private static BigDecimal combinedChange(List<RobinhoodRhDailySnapshot> rows) {
        if (rows.isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        LocalDate earliest = rows.stream()
                .map(RobinhoodRhDailySnapshot::getSnapshotDate)
                .min(LocalDate::compareTo)
                .orElse(null);
        LocalDate latest = rows.stream()
                .map(RobinhoodRhDailySnapshot::getSnapshotDate)
                .max(LocalDate::compareTo)
                .orElse(null);
        if (earliest == null || latest == null || earliest.equals(latest)) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal start = rows.stream()
                .filter(r -> earliest.equals(r.getSnapshotDate()))
                .map(RobinhoodRhDailySnapshot::getTotalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal end = rows.stream()
                .filter(r -> latest.equals(r.getSnapshotDate()))
                .map(RobinhoodRhDailySnapshot::getTotalAccountValue)
                .map(RobinhoodRhDailyTrackerService::nullToZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return scaleMoney(end.subtract(start));
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value == null ? List.of() : value);
        } catch (Exception e) {
            log.warn("Could not serialize snapshot JSON: {}", e.getMessage());
            return "[]";
        }
    }

    private <T> List<T> readJson(String json, TypeReference<List<T>> type) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, type);
        } catch (Exception e) {
            log.warn("Could not parse snapshot JSON: {}", e.getMessage());
            return List.of();
        }
    }

    private static BigDecimal scaleMoney(BigDecimal v) {
        if (v == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return v.setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal nullToZero(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }
}
