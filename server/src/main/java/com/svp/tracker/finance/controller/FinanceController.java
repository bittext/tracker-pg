package com.svp.tracker.finance.controller;

import com.svp.tracker.config.FinanceProperties;
import com.svp.tracker.finance.dto.BreakoutCandidatesDto;
import com.svp.tracker.finance.dto.RobinhoodMarginHistoryDto;
import com.svp.tracker.finance.dto.RobinhoodMarginRatioDto;
import com.svp.tracker.finance.dto.RobinhoodMarginRatioSaveRequestDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingSaveRequestDto;
import com.svp.tracker.finance.dto.FinanceCrawlSnapshotDto;
import com.svp.tracker.finance.dto.MarketOverviewDto;
import com.svp.tracker.finance.dto.OptionsBacktestRequestDto;
import com.svp.tracker.finance.dto.OptionsBacktestResultDto;
import com.svp.tracker.finance.dto.RobinhoodCsvDirectoryImportDto;
import com.svp.tracker.finance.dto.RobinhoodCsvImportResultDto;
import com.svp.tracker.finance.dto.RobinhoodCsvSavedImportDto;
import com.svp.tracker.finance.dto.RobinhoodCsvUploadStatusDto;
import com.svp.tracker.finance.dto.RobinhoodAccountStatusDto;
import com.svp.tracker.finance.dto.RobinhoodAccountTrackerDto;
import com.svp.tracker.finance.dto.RobinhoodStocksSummaryDto;
import com.svp.tracker.finance.dto.RobinhoodTransactionsDto;
import com.svp.tracker.finance.dto.StockNewsDto;
import com.svp.tracker.finance.dto.Surge52WeekHighsDto;
import com.svp.tracker.finance.service.BreakoutScanService;
import com.svp.tracker.finance.service.FinanceCrawlService;
import com.svp.tracker.finance.service.MarketOverviewService;
import com.svp.tracker.finance.service.OptionsBacktestService;
import com.svp.tracker.finance.dto.RobinhoodRhAccountsTrackDto;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto;
import com.svp.tracker.finance.service.RobinhoodWeeklyProgressService;
import com.svp.tracker.finance.service.RobinhoodAccountTrackerService;
import com.svp.tracker.finance.service.RobinhoodRhAccountsTrackService;
import com.svp.tracker.finance.dto.RobinhoodOwnershipHistoryDto;
import com.svp.tracker.finance.dto.RobinhoodRhCryptoCaptureResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhCryptoTrackerReportDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyCaptureResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyDayNoteResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyDayNoteUpsertDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyManualCaptureDeleteResultDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailySnapshotDetailDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerReportDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTrackerRefreshHintDto;
import com.svp.tracker.finance.dto.RobinhoodExecutedTradesDto;
import com.svp.tracker.finance.dto.RobinhoodQuarterlyStatementsDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodBalancesDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingsReportDto;
import com.svp.tracker.finance.dto.RobinhoodYtdCheckDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAccountAlertSaveRequestDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAccountAlertsDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAlertEventDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAlertTestResultDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAiInsightDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAiInsightRequestDto;
import com.svp.tracker.finance.dto.RhDailyTrackerAiInsightStatusDto;
import com.svp.tracker.finance.dto.RobinhoodIndividualMarginPeekResultDto;
import com.svp.tracker.finance.dto.RobinhoodIndividualMarginWatchDto;
import com.svp.tracker.finance.service.RobinhoodIndividualMarginWatchService;
import com.svp.tracker.finance.service.RobinhoodMarginHistoryService;
import com.svp.tracker.finance.service.RobinhoodYtdCheckService;
import com.svp.tracker.finance.service.RobinhoodOwnershipHistoryService;
import com.svp.tracker.finance.service.RobinhoodRhCryptoTrackerService;
import com.svp.tracker.finance.service.RobinhoodRhDailyTrackerAlertService;
import com.svp.tracker.finance.service.RhDailyTrackerAiInsightService;
import com.svp.tracker.finance.service.RobinhoodRhDailyTrackerService;
import com.svp.tracker.finance.service.RobinhoodAgenticService;
import com.svp.tracker.finance.service.RobinhoodExecutedTradesService;
import com.svp.tracker.finance.service.RobinhoodQuarterlyStatementsService;
import com.svp.tracker.finance.service.RobinhoodRhPeriodBalancesService;
import com.svp.tracker.finance.service.RobinhoodRhPeriodHoldingsService;
import com.svp.tracker.finance.service.RobinhoodCsvImportService;
import com.svp.tracker.finance.service.RobinhoodFinanceService;
import com.svp.tracker.finance.service.StockNewsService;
import com.svp.tracker.finance.service.Surge52WeekHighsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import java.time.Instant;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import java.nio.file.Path;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping({"/api/finance/robinhood", "/api/markets"})
@RequiredArgsConstructor
@Slf4j
public class FinanceController {

    private final RobinhoodFinanceService robinhoodFinanceService;
    private final RobinhoodCsvImportService robinhoodCsvImportService;
    private final StockNewsService stockNewsService;
    private final Surge52WeekHighsService surge52WeekHighsService;
    private final FinanceCrawlService financeCrawlService;
    private final BreakoutScanService breakoutScanService;
    private final MarketOverviewService marketOverviewService;
    private final RobinhoodAccountTrackerService accountTrackerService;
    private final RobinhoodRhAccountsTrackService rhAccountsTrackService;
    private final RobinhoodRhDailyTrackerService rhDailyTrackerService;
    private final RobinhoodRhPeriodBalancesService rhPeriodBalancesService;
    private final RobinhoodRhPeriodHoldingsService rhPeriodHoldingsService;
    private final RobinhoodQuarterlyStatementsService rhQuarterlyStatementsService;
    private final RobinhoodExecutedTradesService rhExecutedTradesService;
    private final RobinhoodWeeklyProgressService rhWeeklyProgressService;
    private final RobinhoodAgenticService rhAgenticService;
    private final RobinhoodRhCryptoTrackerService rhCryptoTrackerService;
    private final RobinhoodOwnershipHistoryService ownershipHistoryService;
    private final RobinhoodRhDailyTrackerAlertService rhDailyTrackerAlertService;
    private final RhDailyTrackerAiInsightService rhDailyTrackerAiInsightService;
    private final RobinhoodIndividualMarginWatchService rhIndividualMarginWatchService;
    private final RobinhoodMarginHistoryService rhMarginHistoryService;
    private final RobinhoodYtdCheckService rhYtdCheckService;
    private final FinanceProperties financeProperties;
    private final OptionsBacktestService optionsBacktestService;

    /**
     * Rows from the configured table, optional {@code year} / {@code month} filter on {@code
     * tracker.finance.transaction-date-column}, capped.
     */
    @GetMapping("/transactions")
    public RobinhoodTransactionsDto transactions(
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month,
            @RequestParam(name = "symbol", required = false) String symbol) {
        validateQuery(year, month);
        log.info("GET /api/finance/robinhood/transactions year={} month={} symbol={}", year, month, symbol);
        try {
            return robinhoodFinanceService.fetchTransactions(year, month, symbol);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /** Distinct values from {@code tracker.finance.stock-symbol-column} (e.g. instrument), ordered, capped. */
    @GetMapping("/symbols")
    public List<String> stockSymbols() {
        log.info("GET /api/finance/robinhood/symbols");
        try {
            return robinhoodFinanceService.fetchDistinctStockSymbols();
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Buy/sell rollups by instrument + contract (description) for a calendar year (financial year), optional
     * instrument filter. Skips non-trade codes (ACH, etc.); matches BTO/Buy and STC/Sell.
     */
    @GetMapping("/account-status")
    public RobinhoodAccountStatusDto accountStatus() {
        log.info("GET /api/finance/robinhood/account-status");
        try {
            return robinhoodFinanceService.fetchAccountStatus();
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Individual NBIS ledger (CSV since cutoff) and Agentic portfolio vs {@code ^GSPC} since tracking start.
     */
    @GetMapping("/account-tracker")
    public RobinhoodAccountTrackerDto accountTracker() {
        log.info("GET /api/finance/robinhood/account-tracker");
        try {
            return accountTrackerService.buildTracker();
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /** All Robinhood accounts: CSV cash flows + synced holdings since Apr 5 2026. */
    @GetMapping("/rh-accounts-track")
    public RobinhoodRhAccountsTrackDto rhAccountsTrack(
            @RequestParam(name = "sync", defaultValue = "true") boolean sync) {
        log.info("GET /api/finance/robinhood/rh-accounts-track sync={}", sync);
        try {
            return rhAccountsTrackService.build(sync);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /** Daily 9 PM Central account snapshots for Reports → Robinhood Daily Tracker. */
    @GetMapping("/daily-tracker")
    public RobinhoodRhDailyTrackerReportDto dailyTracker(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "month", required = false) Integer month,
            @RequestParam(name = "months", required = false) List<Integer> months) {
        validateYear(year);
        List<Integer> resolvedMonths = resolveDailyTrackerMonths(month, months);
        for (int m : resolvedMonths) {
            if (m < 1 || m > 12) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "each month must be 1–12");
            }
        }
        log.info("GET /api/finance/robinhood/daily-tracker year={} months={}", year, resolvedMonths);
        return rhDailyTrackerService.buildReport(year, resolvedMonths);
    }

    /** Month-start / month-end and yearly balances per Daily Tracker account (9 PM CT closes). */
    @GetMapping("/daily-tracker/period-balances")
    public RobinhoodRhPeriodBalancesDto dailyTrackerPeriodBalances(@RequestParam(name = "year") int year) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/daily-tracker/period-balances year={}", year);
        return rhPeriodBalancesService.build(year);
    }

    /** Holdings of every tracked account at 12 midnight Central on each month start and year start. Missing starts are N/A. */
    @GetMapping("/holdings-snapshots")
    public RobinhoodRhPeriodHoldingsReportDto holdingsSnapshots(@RequestParam(name = "year") int year) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/holdings-snapshots year={}", year);
        return rhPeriodHoldingsService.load(year);
    }

    /** Quarterly income, performance and cash flow statements for the tracked Robinhood accounts. */
    @GetMapping("/quarterly-statements")
    public RobinhoodQuarterlyStatementsDto quarterlyStatements(@RequestParam(name = "year") int year) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/quarterly-statements year={}", year);
        return rhQuarterlyStatementsService.build(year);
    }

    /** Filled Robinhood buys and sells for the year, newest first (synced Agentic orders). */
    @GetMapping("/executed-trades")
    public RobinhoodExecutedTradesDto executedTrades(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "refresh", required = false, defaultValue = "false") boolean refresh) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/executed-trades year={} refresh={}", year, refresh);
        // The fills come from synced orders, so Refresh pulls the latest orders from Robinhood first;
        // otherwise a trade placed since the last sync would be missing from the list.
        List<String> syncNotes = refresh ? rhAgenticService.syncLatestForAccountsTrack() : List.of();
        RobinhoodExecutedTradesDto live =
                rhExecutedTradesService.attachBroker(rhExecutedTradesService.build(year), refresh);
        return RobinhoodExecutedTradesService.withSyncNotes(live, syncNotes);
    }

    /** Realized stocks and options by week and month beside S&P 500, NASDAQ 100 and semiconductor moves. */
    @GetMapping("/weekly-progress")
    public RobinhoodWeeklyProgressDto weeklyProgress(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "refresh", required = false, defaultValue = "false") boolean refresh) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/weekly-progress year={} refresh={}", year, refresh);
        return rhWeeklyProgressService.build(year, refresh);
    }

    /** Poll for new snapshots (scheduled cron or manual capture) without loading the full report. */
    @GetMapping("/daily-tracker/refresh-hint")
    public RobinhoodRhDailyTrackerRefreshHintDto dailyTrackerRefreshHint() {
        return rhDailyTrackerService.refreshHint();
    }

    /**
     * Equity share-count or option-contract history from Daily Tracker {@code holdings_json}.
     * Options default from 2026-06-28. Refreshes with the existing daily/hourly snapshot job.
     */
    @GetMapping("/ownership-history")
    public RobinhoodOwnershipHistoryDto ownershipHistory(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "assetKind", required = false) String assetKind,
            @RequestParam(name = "symbol", required = false) String symbol,
            @RequestParam(name = "contractKey", required = false) String contractKey,
            @RequestParam(name = "accountSuffix", required = false) String accountSuffix,
            @RequestParam(name = "captureKind", required = false) String captureKind) {
        validateYear(year);
        log.info(
                "GET /api/finance/robinhood/ownership-history year={} assetKind={} symbol={} contractKey={} accountSuffix={} captureKind={}",
                year,
                assetKind,
                symbol,
                contractKey,
                accountSuffix,
                captureKind);
        return ownershipHistoryService.build(assetKind, symbol, contractKey, year, accountSuffix, captureKind);
    }

    /** Crypto holdings timeline (separate from Daily Tracker). */
    @GetMapping("/crypto-tracker")
    public RobinhoodRhCryptoTrackerReportDto cryptoTracker(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "month", required = false) Integer month,
            @RequestParam(name = "months", required = false) List<Integer> months) {
        validateYear(year);
        List<Integer> resolvedMonths = resolveDailyTrackerMonths(month, months);
        for (int m : resolvedMonths) {
            if (m < 1 || m > 12) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "each month must be 1–12");
            }
        }
        log.info("GET /api/finance/robinhood/crypto-tracker year={} months={}", year, resolvedMonths);
        return rhCryptoTrackerService.buildReport(year, resolvedMonths);
    }

    @PostMapping("/crypto-tracker/capture")
    public RobinhoodRhCryptoCaptureResultDto cryptoTrackerCapture(
            @RequestParam(name = "sync", defaultValue = "true") boolean sync) {
        log.info("POST /api/finance/robinhood/crypto-tracker/capture sync={}", sync);
        return rhCryptoTrackerService.captureNow(sync);
    }

    private static List<Integer> resolveDailyTrackerMonths(Integer month, List<Integer> months) {
        if (months != null && !months.isEmpty()) {
            return months.stream().distinct().sorted().toList();
        }
        if (month != null) {
            return List.of(month);
        }
        return List.of();
    }

    /** Holdings + period cash flows for one daily snapshot (popup detail). */
    @GetMapping("/daily-tracker/snapshot")
    public RobinhoodRhDailySnapshotDetailDto dailyTrackerSnapshot(@RequestParam(name = "id") long id) {
        log.info("GET /api/finance/robinhood/daily-tracker/snapshot id={}", id);
        return rhDailyTrackerService.getSnapshotDetail(id);
    }

    /** Capture a daily snapshot now (optional live sync first). */
    @PostMapping("/daily-tracker/capture")
    public RobinhoodRhDailyCaptureResultDto dailyTrackerCapture(
            @RequestParam(name = "sync", defaultValue = "true") boolean sync) {
        log.info("POST /api/finance/robinhood/daily-tracker/capture sync={}", sync);
        return rhDailyTrackerService.captureNow(sync);
    }

    /** Delete one manual capture batch (all accounts at the same captured-at instant). */
    @DeleteMapping("/daily-tracker/manual-capture")
    public RobinhoodRhDailyManualCaptureDeleteResultDto dailyTrackerDeleteManualCapture(
            @RequestParam(name = "capturedAt") Instant capturedAt) {
        log.info("DELETE /api/finance/robinhood/daily-tracker/manual-capture capturedAt={}", capturedAt);
        return rhDailyTrackerService.deleteManualCapture(capturedAt);
    }

    /** Save or clear the 9 PM call-summary note for one calendar day. */
    @PutMapping("/daily-tracker/day-note")
    public RobinhoodRhDailyDayNoteResultDto dailyTrackerUpsertDayNote(
            @RequestBody RobinhoodRhDailyDayNoteUpsertDto body) {
        if (body == null || body.snapshotDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "snapshotDate is required");
        }
        log.info("PUT /api/finance/robinhood/daily-tracker/day-note date={}", body.snapshotDate());
        return rhDailyTrackerService.upsertDaySummaryNote(body.snapshotDate(), body.noteText());
    }

    /** Per-account spike email alert settings for Daily Tracker captures. */
    @GetMapping("/daily-tracker/alerts")
    public RhDailyTrackerAccountAlertsDto dailyTrackerAlerts() {
        log.info("GET /api/finance/robinhood/daily-tracker/alerts");
        return rhDailyTrackerAlertService.listCurrentUserAlerts();
    }

    @PutMapping("/daily-tracker/alerts")
    public RhDailyTrackerAccountAlertsDto dailyTrackerSaveAlerts(
            @RequestBody RhDailyTrackerAccountAlertSaveRequestDto body) {
        log.info("PUT /api/finance/robinhood/daily-tracker/alerts");
        return rhDailyTrackerAlertService.saveCurrentUserAlerts(body);
    }

    @GetMapping("/daily-tracker/alerts/events")
    public List<RhDailyTrackerAlertEventDto> dailyTrackerAlertEvents(
            @RequestParam(name = "limit", defaultValue = "20") int limit) {
        log.info("GET /api/finance/robinhood/daily-tracker/alerts/events limit={}", limit);
        return rhDailyTrackerAlertService.recentEvents(limit);
    }

    @PostMapping("/daily-tracker/alerts/test")
    public RhDailyTrackerAlertTestResultDto dailyTrackerAlertTest() {
        log.info("POST /api/finance/robinhood/daily-tracker/alerts/test");
        return rhDailyTrackerAlertService.sendTestEmail();
    }

    /** Individual ••••3370 margin debit, borrow % of equity book, and call-band standing. */
    @GetMapping("/margin-watch")
    public RobinhoodIndividualMarginWatchDto individualMarginWatch(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "sync", defaultValue = "false") boolean sync) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/margin-watch year={} sync={}", year, sync);
        return rhIndividualMarginWatchService.watch(year, sync);
    }

    @PostMapping("/margin-watch/peek")
    public RobinhoodIndividualMarginPeekResultDto individualMarginPeek() {
        log.info("POST /api/finance/robinhood/margin-watch/peek");
        return rhIndividualMarginWatchService.peekNow();
    }

    /** Daily margin picture rebuilt holding by holding, the per-stock ratios and Robinhood's own readings. */
    @GetMapping("/margin-watch/history")
    public RobinhoodMarginHistoryDto individualMarginHistory(@RequestParam(name = "year") int year) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/margin-watch/history year={}", year);
        return rhMarginHistoryService.history(year);
    }

    @PutMapping("/margin-watch/ratios")
    public RobinhoodMarginRatioDto saveMarginRatio(@RequestBody RobinhoodMarginRatioSaveRequestDto body) {
        log.info("PUT /api/finance/robinhood/margin-watch/ratios");
        try {
            return rhMarginHistoryService.saveRatio(body);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    @DeleteMapping("/margin-watch/ratios/{symbol}")
    public void deleteMarginRatio(@PathVariable("symbol") String symbol) {
        log.info("DELETE /api/finance/robinhood/margin-watch/ratios/{}", symbol);
        rhMarginHistoryService.deleteRatio(symbol);
    }

    @PostMapping("/margin-watch/readings")
    public RobinhoodMarginReadingDto saveMarginReading(@RequestBody RobinhoodMarginReadingSaveRequestDto body) {
        log.info("POST /api/finance/robinhood/margin-watch/readings");
        try {
            return rhMarginHistoryService.saveReading(body);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    @DeleteMapping("/margin-watch/readings/{id}")
    public void deleteMarginReading(@PathVariable("id") long id) {
        log.info("DELETE /api/finance/robinhood/margin-watch/readings/{}", id);
        rhMarginHistoryService.deleteReading(id);
    }

    /** Individual ••••3370 broker YTD realized vs open mark (same numbers as the Robinhood app). */
    @GetMapping("/ytd-check")
    public RobinhoodYtdCheckDto ytdCheck(@RequestParam(name = "year") int year) {
        validateYear(year);
        log.info("GET /api/finance/robinhood/ytd-check year={}", year);
        return rhYtdCheckService.load(year);
    }


    /** Whether Daily Tracker AI coaching is enabled and has an API key. */
    @GetMapping("/daily-tracker/ai-insights/status")
    public RhDailyTrackerAiInsightStatusDto dailyTrackerAiInsightStatus() {
        return rhDailyTrackerAiInsightService.status();
    }

    /**
     * On-demand LLM coaching from Daily Tracker activity (habits / account-value trajectory — not realized
     * P&amp;L). Cached per owner+period when facts are unchanged.
     */
    @PostMapping("/daily-tracker/ai-insights")
    public RhDailyTrackerAiInsightDto dailyTrackerAiInsights(@RequestBody RhDailyTrackerAiInsightRequestDto body) {
        log.info(
                "POST /api/finance/robinhood/daily-tracker/ai-insights scope={} year={} month={} force={}",
                body == null ? null : body.scope(),
                body == null ? null : body.year(),
                body == null ? null : body.month(),
                body == null ? null : body.forceRefresh());
        return rhDailyTrackerAiInsightService.generate(body);
    }

    @GetMapping("/stocks-summary")
    public RobinhoodStocksSummaryDto stocksSummary(
            @RequestParam(name = "year") int year,
            @RequestParam(name = "symbol", required = false) String symbol) {
        validateYear(year);
        if (financeProperties.transactionDateColumn().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Configure tracker.finance.transaction-date-column for stocks summary");
        }
        log.info("GET /api/finance/robinhood/stocks-summary year={} symbol={}", year, symbol);
        try {
            return robinhoodFinanceService.fetchStocksSummary(year, symbol);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Local-only Robinhood CSV import (no credential handling). Default is dry-run; pass {@code apply=true} to insert
     * into {@code tracker.finance.robinhood-table}.
     */
    @PostMapping("/import-csv")
    public RobinhoodCsvImportResultDto importCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "apply", required = false, defaultValue = "false") boolean apply) {
        log.info(
                "POST /api/finance/robinhood/import-csv apply={} filename={} size={}",
                apply,
                file != null ? file.getOriginalFilename() : null,
                file != null ? file.getSize() : null);
        try {
            return robinhoodCsvImportService.importCsv(file, apply);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Imports every {@code *.csv} in {@code tracker.finance.robinhood-csv-import-directory}. With {@code apply=true},
     * files that finish with no row-level errors are moved to {@code tracker.finance.robinhood-csv-uploaded-directory}.
     */
    @PostMapping("/import-csv-directory")
    public RobinhoodCsvDirectoryImportDto importCsvDirectory(
            @RequestParam(name = "apply", required = false, defaultValue = "false") boolean apply) {
        log.info("POST /api/finance/robinhood/import-csv-directory apply={}", apply);
        try {
            return robinhoodCsvImportService.importAllCsvFromConfiguredDirectory(apply);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Whether {@code tracker.finance.robinhood-csv-import-directory} is set (upload UI). {@code importDirectory} is the
     * normalized path when configured.
     */
    @GetMapping("/csv-import-upload-status")
    public RobinhoodCsvUploadStatusDto csvImportUploadStatus() {
        String raw = financeProperties.robinhoodCsvImportDirectory().trim();
        if (raw.isBlank()) {
            return new RobinhoodCsvUploadStatusDto(false, "");
        }
        try {
            return new RobinhoodCsvUploadStatusDto(true, Path.of(raw).toAbsolutePath().normalize().toString());
        } catch (Exception e) {
            return new RobinhoodCsvUploadStatusDto(true, raw);
        }
    }

    /**
     * Saves the uploaded CSV into {@code tracker.finance.robinhood-csv-import-directory}, then runs the same import as
     * {@link #importCsv}. On Ubuntu/Lightsail the directory is often mounted from {@code /home/ubuntu/robinhood/reports/import}.
     */
    @PostMapping("/import-csv-save-to-directory")
    public RobinhoodCsvSavedImportDto importCsvSaveToDirectory(
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "apply", required = false, defaultValue = "false") boolean apply) {
        log.info(
                "POST /api/finance/robinhood/import-csv-save-to-directory apply={} filename={} size={}",
                apply,
                file != null ? file.getOriginalFilename() : null,
                file != null ? file.getSize() : null);
        try {
            return robinhoodCsvImportService.saveUploadToImportDirectoryAndImport(file, apply);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /** Latest trusted finance headlines for a monitored stock symbol/instrument. */
    @GetMapping("/news")
    public StockNewsDto stockNews(
            @RequestParam(name = "symbol", required = false) String symbol,
            @RequestParam(name = "companyName", required = false) String companyName,
            @RequestParam(name = "limit", required = false) Integer limit) {
        log.info("GET /api/finance/robinhood/news symbol={} companyName={} limit={}", symbol, companyName, limit);
        try {
            return stockNewsService.fetchLatestNews(symbol, companyName, limit);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Single payload for the Finance “Crawler” tab: two topic headline blocks, a deeper symbol crawl for a fixed
     * watchlist, and major-index marks (SPY, QQQ, DIA, IWM) for session context.
     */
    @GetMapping("/crawl-snapshot")
    public FinanceCrawlSnapshotDto crawlSnapshot() {
        log.info("GET /api/finance/robinhood/crawl-snapshot");
        try {
            return financeCrawlService.buildSnapshot();
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage(), e);
        }
    }

    /** Symbols at the 52-week high (Yahoo quote), after scanning multiple Yahoo predefined screeners. */
    @GetMapping("/rising-52w-highs")
    public Surge52WeekHighsDto rising52WeekHighs(@RequestParam(name = "limit", required = false) Integer limit) {
        log.info("GET /api/finance/robinhood/rising-52w-highs limit={}", limit);
        try {
            return surge52WeekHighsService.fetchRecent52WeekHighRisers(limit);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Trading screeners: NASDAQ-listed names in a conventional USD mid-cap band (~$2B–$10B) from merged Yahoo screeners +
     * quote filters. Not investment advice.
     */
    @GetMapping("/nasdaq-mid-cap-screener")
    public Surge52WeekHighsDto nasdaqMidCapScreener(@RequestParam(name = "limit", required = false) Integer limit) {
        log.info("GET /api/finance/robinhood/nasdaq-mid-cap-screener limit={}", limit);
        try {
            return surge52WeekHighsService.fetchNasdaqMidCapScreen(limit);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Heuristic scan for stocks showing a technical “breakout setup” (resistance proximity, volume vs baseline, ATR
     * contraction, trend). Yahoo screeners + daily chart; not investment advice.
     */
    @GetMapping("/breakout-candidates")
    public BreakoutCandidatesDto breakoutCandidates(@RequestParam(name = "limit", required = false) Integer limit) {
        log.info("GET /api/finance/robinhood/breakout-candidates limit={}", limit);
        try {
            return breakoutScanService.scan(limit);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /**
     * Finance → Market tab: global + US futures, exchange composites, headline indexes, with day / MTD / YTD context
     * from Yahoo Finance (can be delayed). Not investment advice.
     */
    @GetMapping("/market-overview")
    public MarketOverviewDto marketOverview() {
        log.info("GET /api/finance/robinhood/market-overview");
        try {
            return marketOverviewService.load();
        } catch (Exception e) {
            log.warn("market-overview failed", e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not load market overview", e);
        }
    }

    /**
     * Markets Workspace → Backtest: long-call only on Yahoo underlying history.
     * Premiums are Black–Scholes proxies (realized vol as IV) — not live option chains. Not investment advice.
     */
    @PostMapping("/options-backtest")
    public OptionsBacktestResultDto optionsBacktest(@RequestBody(required = false) OptionsBacktestRequestDto body) {
        String symbol = body == null ? null : body.symbol();
        log.info("POST /api/markets/options-backtest symbol={}", symbol);
        try {
            return optionsBacktestService.run(body == null ? new OptionsBacktestRequestDto(null, null, null, null, null, null) : body);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage(), e);
        } catch (Exception e) {
            log.warn("options-backtest failed for {}", symbol, e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Options backtest failed", e);
        }
    }

    private static void validateYear(int year) {
        if (year < 1900 || year > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "year must be between 1900 and 2100");
        }
    }

    private void validateQuery(Integer year, Integer month) {
        if (month != null && year == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "year is required when month is set");
        }
        if (month != null && (month < 1 || month > 12)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "month must be 1–12");
        }
        if (year != null && (year < 1900 || year > 2100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "year must be between 1900 and 2100");
        }
        if (year != null && financeProperties.transactionDateColumn().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Configure tracker.finance.transaction-date-column (and transaction-date-quoted if using \"name\") "
                            + "to filter by year or month");
        }
    }
}
