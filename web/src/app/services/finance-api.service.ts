import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  FinanceAlertEvaluationDto,
  FinanceAlertEventDto,
  FinanceCrawlSnapshotDto,
  FinanceNewsScanDto,
  FinanceNewsScanTickersRequestDto,
  FinanceNotificationSettingsDto,
  FinanceNotificationSettingsRequestDto,
  FinanceNotificationTestResultDto,
  FinanceStockAlertDto,
  FinanceStockAlertRequestDto,
  FinanceTax1040ReturnDto,
  FinanceTaxDeskIncomeItemDto,
  FinanceTaxDeskPageDto,
  FinanceTaxDeskPaymentDto,
  FinanceTaxDeskSettingsDto,
  MarketOverviewDto,
  RobinhoodAccountStatusDto,
  RobinhoodAccountTrackerDto,
  RobinhoodQuarterlyStatementsDto,
  RobinhoodRhAccountsTrackDto,
  RobinhoodRhDailyCaptureResultDto,
  RobinhoodRhDailyDayNoteResultDto,
  RobinhoodRhCryptoCaptureResultDto,
  RobinhoodRhCryptoTrackerReportDto,
  RobinhoodCryptoTradingCredentialsRequestDto,
  RobinhoodCryptoTradingStatusDto,
  RobinhoodCryptoTradingSyncResultDto,
  RobinhoodRhCryptoAutoTradeEvaluateDto,
  RobinhoodRhCryptoAutoTradeRunDto,
  RobinhoodRhCryptoAutoTradeSettingsDto,
  RobinhoodRhCryptoAutoTradeSettingsRequestDto,
  RobinhoodRhCryptoOrderDto,
  RobinhoodRhDailyManualCaptureDeleteResultDto,
  RobinhoodRhDailySnapshotDetailDto,
  RobinhoodRhDailyTrackerReportDto,
  RobinhoodRhDailyTrackerRefreshHintDto,
  RobinhoodExecutedTradesDto,
  RobinhoodWeeklyProgressDto,
  RobinhoodRhPeriodBalancesDto,
  RobinhoodOwnershipHistoryDto,
  RhDailyTrackerAiInsightDto,
  RhDailyTrackerAiInsightRequestDto,
  RhDailyTrackerAiInsightStatusDto,
  RhDailyTrackerAccountAlertSaveRequestDto,
  RhDailyTrackerAccountAlertsDto,
  RhDailyTrackerAlertEventDto,
  RhDailyTrackerAlertTestResultDto,
  RobinhoodIndividualMarginPeekResultDto,
  RobinhoodMarginHistoryDto,
  RobinhoodMarginRatioDto,
  RobinhoodMarginReadingDto,
  RobinhoodMarginReadingSaveRequestDto,
  RobinhoodIndividualMarginWatchDto,
  RobinhoodYtdCheckDto,
  RobinhoodRhPeriodHoldingsReportDto,
  RobinhoodCsvImportResultDto,
  RobinhoodStocksSummaryDto,
  RobinhoodTransactionsDto,
  StockNewsDto,
  Surge52WeekHighsDto,
  BreakoutCandidatesDto,
  OptionsBacktestRequestDto,
  OptionsBacktestResultDto,
  InvestmentThenNowRequestDto,
  InvestmentThenNowResultDto,
  InvestmentThenNowOverlayResponseDto,
  InvestmentThenNowOutlookDto,
  InvestmentThenNowOutlookRequestDto,
  RobinhoodCsvSavedImportDto,
  RobinhoodCsvUploadStatusDto,
  RobinhoodAgenticStatusDto,
  RobinhoodAgenticPositionsDto,
  RobinhoodAgenticSyncResultDto,
  RobinhoodAgenticSettingsDto,
  RobinhoodAgenticSyncedOrdersDto,
  RobinhoodAgenticOrderDto,
  RobinhoodAgenticOrdersDto,
  RobinhoodAgenticAutoTradeEvaluateDto,
  RobinhoodAgenticAutoTradeRunDto,
  BankingImportResultDto,
  BankingInstitutionDto,
  BankingInstitutionTypeDto,
  BankingLedgerDto,
  BankingLedgerRange,
  BankingPlaidExchangeResponseDto,
  BankingPlaidLinkTokenResponseDto,
  BankingPlaidOpeningBalancesDto,
  BankingPlaidStatusDto,
  BankingPlaidSyncRequestDto,
  BankingPlaidSyncResponseDto,
  BankingImportFileDto,
  CompanyEarningsCalendarDto,
  CompanyResearchCardDto,
  CompanyResearchDetailDto,
  CompanyResearchListDto,
  CompanyResearchNoteDto,
  CompanyResearchNoteRequestDto,
  CompanyResearchUpdateRequestDto,
  CompanyResearchUpsertRequestDto,
  CompanyFinancialsResponseDto,
  SecFilingsRecentDto,
  SecFilingsSymbolDto,
  SecFilingImpactReviewDto,
  CompanyFinancialsSearchHistoryItemDto,
  SymbolSearchResponseDto,
  TradingJournalAiDraftDto,
  TradingJournalAttachmentDto,
  TradingJournalDayDetailDto,
  TradingJournalEntryDto,
  TradingJournalListDto,
  TradingJournalRefDto,
  TradingJournalRefRequestDto,
  TradingJournalUpdateRequestDto,
  FinvizEliteStatusDto,
  FinvizElitePresetDto,
  FinvizEliteTableDto,
  FinvizEliteWatchRequestDto,
  FinvizEliteWatchResultDto,
  AiTokenFactoryDashboardDto,
  AiTokenFactoryWatchRequestDto,
  AiTokenFactoryWatchResultDto,
  MarketsPersonalAccountWriteDto,
  MarketsPersonalMonthPageDto,
  MarketsPersonalMonthWriteDto,
} from '../models/finance.models';

export type FinancePeriod = 'all' | 'year' | 'month';

@Injectable({ providedIn: 'root' })
export class FinanceApiService {
  private readonly http = inject(HttpClient);
  private readonly root = `${environment.apiBaseUrl}/api/finance/robinhood`;
  private readonly tax1040Root = `${environment.apiBaseUrl}/api/finance/tax/1040`;
  private readonly taxDeskRoot = `${environment.apiBaseUrl}/api/finance/tax/desk`;
  private readonly adminNotificationsRoot = `${environment.apiBaseUrl}/api/admin/finance/notifications`;
  private readonly bankingRoot = `${environment.apiBaseUrl}/api/finance/banking`;
  private readonly bankingPlaidRoot = `${environment.apiBaseUrl}/api/finance/banking/plaid`;
  private readonly personalAccountsRoot = `${environment.apiBaseUrl}/api/markets/personal-accounts`;

  /**
   * Rows from configured Robinhood table with optional period filter (year / year+month query params).
   * @param period all = no date filter; year = calendar year; month = year + month
   */
  robinhoodTransactions(period: FinancePeriod, year: number, month: number, symbol?: string | null) {
    let params = new HttpParams();
    if (period === 'year' || period === 'month') {
      params = params.set('year', String(year));
    }
    if (period === 'month') {
      params = params.set('month', String(month));
    }
    const sym = symbol?.trim();
    if (sym) {
      params = params.set('symbol', sym);
    }
    return this.http.get<RobinhoodTransactionsDto>(`${this.root}/transactions`, { params });
  }

  /** Distinct values from the configured stock column (e.g. instrument), server-capped. */
  robinhoodStockSymbols() {
    return this.http.get<string[]>(`${this.root}/symbols`);
  }

  /** Imported Robinhood row count and activity date range for the signed-in user. */
  robinhoodAccountStatus() {
    return this.http.get<RobinhoodAccountStatusDto>(`${this.root}/account-status`);
  }

  /** Individual NBIS ledger + Agentic vs SPX since tracking cutoff. */
  robinhoodAccountTracker() {
    return this.http.get<RobinhoodAccountTrackerDto>(`${this.root}/account-tracker`);
  }

  /** All Robinhood accounts: CSV cash flows + synced holdings since Apr 5 2026. */
  robinhoodRhAccountsTrack(sync = true) {
    return this.http.get<RobinhoodRhAccountsTrackDto>(`${this.root}/rh-accounts-track`, {
      params: { sync: String(sync) },
    });
  }

  /** Daily 9 PM Central account snapshots. */
  robinhoodDailyTracker(year: number, months?: number[] | null) {
    let params = new HttpParams().set('year', String(year));
    if (months?.length) {
      for (const m of months) {
        params = params.append('months', String(m));
      }
    }
    return this.http.get<RobinhoodRhDailyTrackerReportDto>(`${this.root}/daily-tracker`, { params });
  }

  robinhoodDailyTrackerPeriodBalances(year: number) {
    return this.http.get<RobinhoodRhPeriodBalancesDto>(`${this.root}/daily-tracker/period-balances`, {
      params: { year: String(year) },
    });
  }

  robinhoodQuarterlyStatements(year: number) {
    return this.http.get<RobinhoodQuarterlyStatementsDto>(`${this.root}/quarterly-statements`, {
      params: { year: String(year) },
    });
  }

  /** `refresh` re-pulls Robinhood's realized P&L instead of using the server's 15-minute cache. */
  robinhoodExecutedTrades(year: number, refresh = false) {
    const params: Record<string, string> = { year: String(year) };
    if (refresh) {
      params['refresh'] = 'true';
    }
    return this.http.get<RobinhoodExecutedTradesDto>(`${this.root}/executed-trades`, { params });
  }

  /** Realized stocks/options by week and month beside S&P 500, NASDAQ 100 and semiconductor moves. */
  robinhoodWeeklyProgress(year: number, refresh = false) {
    const params: Record<string, string> = { year: String(year) };
    if (refresh) {
      params['refresh'] = 'true';
    }
    return this.http.get<RobinhoodWeeklyProgressDto>(`${this.root}/weekly-progress`, { params });
  }

  robinhoodDailyTrackerRefreshHint() {
    return this.http.get<RobinhoodRhDailyTrackerRefreshHintDto>(`${this.root}/daily-tracker/refresh-hint`);
  }

  /** Equity or option ownership history from Daily Tracker snapshots. */
  robinhoodOwnershipHistory(opts: {
    year: number;
    assetKind?: 'equity' | 'option' | null;
    symbol?: string | null;
    contractKey?: string | null;
    accountSuffix?: string | null;
    captureKind?: string | null;
  }) {
    let params = new HttpParams().set('year', String(opts.year));
    if (opts.assetKind?.trim()) {
      params = params.set('assetKind', opts.assetKind.trim());
    }
    if (opts.symbol?.trim()) {
      params = params.set('symbol', opts.symbol.trim());
    }
    if (opts.contractKey?.trim()) {
      params = params.set('contractKey', opts.contractKey.trim());
    }
    if (opts.accountSuffix?.trim()) {
      params = params.set('accountSuffix', opts.accountSuffix.trim());
    }
    if (opts.captureKind?.trim()) {
      params = params.set('captureKind', opts.captureKind.trim());
    }
    return this.http.get<RobinhoodOwnershipHistoryDto>(`${this.root}/ownership-history`, { params });
  }

  robinhoodDailyTrackerAiInsightStatus() {
    return this.http.get<RhDailyTrackerAiInsightStatusDto>(`${this.root}/daily-tracker/ai-insights/status`);
  }

  robinhoodDailyTrackerAiInsights(body: RhDailyTrackerAiInsightRequestDto) {
    return this.http.post<RhDailyTrackerAiInsightDto>(`${this.root}/daily-tracker/ai-insights`, body);
  }

  robinhoodCryptoTracker(year: number, months?: number[]) {
    let params = new HttpParams().set('year', String(year));
    if (months?.length) {
      for (const m of months) {
        params = params.append('months', String(m));
      }
    }
    return this.http.get<RobinhoodRhCryptoTrackerReportDto>(`${this.root}/crypto-tracker`, { params });
  }

  robinhoodCryptoTradingStatus() {
    return this.http.get<RobinhoodCryptoTradingStatusDto>(`${this.root}/crypto-trading/status`);
  }

  robinhoodCryptoTradingSaveCredentials(body: RobinhoodCryptoTradingCredentialsRequestDto) {
    return this.http.put<RobinhoodCryptoTradingStatusDto>(`${this.root}/crypto-trading/credentials`, body);
  }

  robinhoodCryptoTradingDisconnect() {
    return this.http.delete<void>(`${this.root}/crypto-trading/connection`);
  }

  robinhoodCryptoTradingSync() {
    return this.http.post<RobinhoodCryptoTradingSyncResultDto>(`${this.root}/crypto-trading/sync`, {});
  }

  robinhoodCryptoTrackerCapture(sync = true) {
    return this.http.post<RobinhoodRhCryptoCaptureResultDto>(`${this.root}/crypto-tracker/capture`, null, {
      params: { sync: String(sync) },
    });
  }

  robinhoodCryptoAutoTradeSettings() {
    return this.http.get<RobinhoodRhCryptoAutoTradeSettingsDto>(`${this.root}/crypto-trading/auto-trade/settings`);
  }

  robinhoodCryptoAutoTradeSaveSettings(body: RobinhoodRhCryptoAutoTradeSettingsRequestDto) {
    return this.http.put<RobinhoodRhCryptoAutoTradeSettingsDto>(`${this.root}/crypto-trading/auto-trade/settings`, body);
  }

  robinhoodCryptoAutoTradeEvaluate() {
    return this.http.post<RobinhoodRhCryptoAutoTradeEvaluateDto>(`${this.root}/crypto-trading/auto-trade/evaluate`, {});
  }

  robinhoodCryptoAutoTradeRuns() {
    return this.http.get<RobinhoodRhCryptoAutoTradeRunDto[]>(`${this.root}/crypto-trading/auto-trade/runs`);
  }

  robinhoodCryptoOrders() {
    return this.http.get<RobinhoodRhCryptoOrderDto[]>(`${this.root}/crypto-trading/orders`);
  }

  robinhoodDailyTrackerSnapshot(id: number) {
    return this.http.get<RobinhoodRhDailySnapshotDetailDto>(`${this.root}/daily-tracker/snapshot`, {
      params: { id: String(id) },
    });
  }

  robinhoodDailyTrackerCapture(sync = true) {
    return this.http.post<RobinhoodRhDailyCaptureResultDto>(`${this.root}/daily-tracker/capture`, null, {
      params: { sync: String(sync) },
    });
  }

  robinhoodDailyTrackerDeleteManualCapture(capturedAt: string) {
    return this.http.delete<RobinhoodRhDailyManualCaptureDeleteResultDto>(
      `${this.root}/daily-tracker/manual-capture`,
      { params: { capturedAt } },
    );
  }

  robinhoodDailyTrackerSaveDayNote(snapshotDate: string, noteText: string) {
    return this.http.put<RobinhoodRhDailyDayNoteResultDto>(`${this.root}/daily-tracker/day-note`, {
      snapshotDate,
      noteText,
    });
  }

  robinhoodDailyTrackerAlerts() {
    return this.http.get<RhDailyTrackerAccountAlertsDto>(`${this.root}/daily-tracker/alerts`);
  }

  robinhoodDailyTrackerSaveAlerts(body: RhDailyTrackerAccountAlertSaveRequestDto) {
    return this.http.put<RhDailyTrackerAccountAlertsDto>(`${this.root}/daily-tracker/alerts`, body);
  }

  robinhoodDailyTrackerAlertEvents(limit = 20) {
    return this.http.get<RhDailyTrackerAlertEventDto[]>(`${this.root}/daily-tracker/alerts/events`, {
      params: { limit: String(limit) },
    });
  }

  robinhoodDailyTrackerAlertTest() {
    return this.http.post<RhDailyTrackerAlertTestResultDto>(`${this.root}/daily-tracker/alerts/test`, null);
  }

  robinhoodMarginWatch(year: number, sync = false) {
    return this.http.get<RobinhoodIndividualMarginWatchDto>(`${this.root}/margin-watch`, {
      params: { year: String(year), sync: String(sync) },
    });
  }

  robinhoodMarginHistory(year: number) {
    return this.http.get<RobinhoodMarginHistoryDto>(`${this.root}/margin-watch/history`, {
      params: { year: String(year) },
    });
  }

  robinhoodMarginRatioSave(symbol: string, ratioPercent: number, note?: string | null) {
    return this.http.put<RobinhoodMarginRatioDto>(`${this.root}/margin-watch/ratios`, { symbol, ratioPercent, note });
  }

  robinhoodMarginRatioDelete(symbol: string) {
    return this.http.delete<void>(`${this.root}/margin-watch/ratios/${encodeURIComponent(symbol)}`);
  }

  robinhoodMarginReadingSave(body: RobinhoodMarginReadingSaveRequestDto) {
    return this.http.post<RobinhoodMarginReadingDto>(`${this.root}/margin-watch/readings`, body);
  }

  robinhoodMarginReadingDelete(id: number) {
    return this.http.delete<void>(`${this.root}/margin-watch/readings/${id}`);
  }

  robinhoodMarginWatchPeek() {
    return this.http.post<RobinhoodIndividualMarginPeekResultDto>(`${this.root}/margin-watch/peek`, null);
  }

  robinhoodYtdCheck(year: number) {
    return this.http.get<RobinhoodYtdCheckDto>(`${this.root}/ytd-check`, {
      params: { year: String(year) },
    });
  }

  robinhoodHoldingsSnapshots(year: number) {
    return this.http.get<RobinhoodRhPeriodHoldingsReportDto>(`${this.root}/holdings-snapshots`, {
      params: { year: String(year) },
    });
  }

  /** Robinhood Agentic MCP connection status (Phase 1). */
  robinhoodAgenticStatus() {
    return this.http.get<RobinhoodAgenticStatusDto>(`${this.root}/agentic/status`);
  }

  robinhoodAgenticSaveTokens(accessToken: string, refreshToken?: string | null) {
    return this.http.post<RobinhoodAgenticStatusDto>(`${this.root}/agentic/tokens`, {
      accessToken,
      refreshToken: refreshToken ?? '',
    });
  }

  robinhoodAgenticSync() {
    return this.http.post<RobinhoodAgenticSyncResultDto>(`${this.root}/agentic/sync`, {});
  }

  robinhoodAgenticPositions() {
    return this.http.get<RobinhoodAgenticPositionsDto>(`${this.root}/agentic/positions`);
  }

  robinhoodAgenticSyncedOrders() {
    return this.http.get<RobinhoodAgenticSyncedOrdersDto>(`${this.root}/agentic/synced-orders`);
  }

  robinhoodAgenticDisconnect() {
    return this.http.delete<void>(`${this.root}/agentic/connection`);
  }

  robinhoodAgenticSettings() {
    return this.http.get<RobinhoodAgenticSettingsDto>(`${this.root}/agentic/settings`);
  }

  robinhoodAgenticSaveSettings(body: Partial<RobinhoodAgenticSettingsDto>) {
    return this.http.put<RobinhoodAgenticSettingsDto>(`${this.root}/agentic/settings`, body);
  }

  robinhoodAgenticEvaluateAutoTrade() {
    return this.http.post<RobinhoodAgenticAutoTradeEvaluateDto>(`${this.root}/agentic/auto-trade/evaluate`, {});
  }

  robinhoodAgenticAutoTradeRuns() {
    return this.http.get<RobinhoodAgenticAutoTradeRunDto[]>(`${this.root}/agentic/auto-trade/runs`);
  }

  robinhoodAgenticOrders() {
    return this.http.get<RobinhoodAgenticOrdersDto>(`${this.root}/agentic/orders`);
  }

  robinhoodAgenticReviewOrder(body: {
    symbol: string;
    side: string;
    type: string;
    quantity?: number | null;
    amount?: number | null;
    limitPrice?: number | null;
    timeInForce?: string;
    assetClass?: 'equity' | 'crypto';
    sellAll?: boolean;
  }) {
    return this.http.post<RobinhoodAgenticOrderDto>(`${this.root}/agentic/orders/review`, body);
  }

  robinhoodAgenticApproveOrder(orderId: number) {
    return this.http.post<RobinhoodAgenticOrderDto>(`${this.root}/agentic/orders/${orderId}/approve`, {});
  }

  robinhoodAgenticRejectOrder(orderId: number) {
    return this.http.post<RobinhoodAgenticOrderDto>(`${this.root}/agentic/orders/${orderId}/reject`, {});
  }

  /** Upload Robinhood CSV directly (dry-run unless apply=true). */
  robinhoodImportCsv(file: File, apply: boolean) {
    const form = new FormData();
    form.append('file', file, file.name);
    const params = new HttpParams().set('apply', apply ? 'true' : 'false');
    return this.http.post<RobinhoodCsvImportResultDto>(`${this.root}/import-csv`, form, { params });
  }

  /** Buy/sell rollups by instrument + contract for a calendar year; optional instrument filter. */
  robinhoodStocksSummary(year: number, symbol?: string | null) {
    let params = new HttpParams().set('year', String(year));
    const sym = symbol?.trim();
    if (sym) {
      params = params.set('symbol', sym);
    }
    return this.http.get<RobinhoodStocksSummaryDto>(`${this.root}/stocks-summary`, { params });
  }

  /** Latest trusted-source stock news for an instrument and/or company name. */
  robinhoodStockNews(symbol?: string | null, companyName?: string | null, limit?: number) {
    let params = new HttpParams();
    const sym = symbol?.trim();
    if (sym) {
      params = params.set('symbol', sym);
    }
    const company = companyName?.trim();
    if (company) {
      params = params.set('companyName', company);
    }
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    return this.http.get<StockNewsDto>(`${this.root}/news`, { params });
  }

  /** Markets header: today’s headlines for the saved ticker list. */
  financeNewsScan(force = false) {
    let params = new HttpParams();
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinanceNewsScanDto>(`${this.root}/news-scan`, { params });
  }

  replaceFinanceNewsScanTickers(tickers: string) {
    const body: FinanceNewsScanTickersRequestDto = { tickers };
    return this.http.put<FinanceNewsScanDto>(`${this.root}/news-scan/tickers`, body);
  }

  /** Finance “Crawler” tab: topic news + watchlist + index marks. */
  financeCrawlSnapshot() {
    return this.http.get<FinanceCrawlSnapshotDto>(`${this.root}/crawl-snapshot`);
  }

  /** Finance → Market: global + US futures, composites, headline indexes (day / MTD / YTD). */
  financeMarketOverview() {
    return this.http.get<MarketOverviewDto>(`${this.root}/market-overview`);
  }

  /** Recent 52w-high names that have climbed through the year. */
  robinhoodRising52WeekHighs(limit?: number) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    return this.http.get<Surge52WeekHighsDto>(`${this.root}/rising-52w-highs`, { params });
  }

  /** NASDAQ-listed mid-cap (~$2B–$10B USD) names from merged Yahoo screeners + quote filters. */
  robinhoodNasdaqMidCapScreener(limit?: number) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    return this.http.get<Surge52WeekHighsDto>(`${this.root}/nasdaq-mid-cap-screener`, { params });
  }

  /** Trading “Break outs”: heuristic resistance + volume + volatility contraction scan. */
  robinhoodBreakoutCandidates(limit?: number) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    return this.http.get<BreakoutCandidatesDto>(`${this.root}/breakout-candidates`, { params });
  }

  private readonly finvizRoot = `${environment.apiBaseUrl}/api/markets/finviz`;

  finvizStatus() {
    return this.http.get<FinvizEliteStatusDto>(`${this.finvizRoot}/status`);
  }

  finvizPresets() {
    return this.http.get<FinvizElitePresetDto[]>(`${this.finvizRoot}/presets`);
  }

  finvizScreener(opts: { preset?: string; url?: string; limit?: number; force?: boolean }) {
    let params = new HttpParams();
    if (opts.preset) {
      params = params.set('preset', opts.preset);
    }
    if (opts.url) {
      params = params.set('url', opts.url);
    }
    if (opts.limit != null && Number.isFinite(opts.limit) && opts.limit > 0) {
      params = params.set('limit', String(Math.floor(opts.limit)));
    }
    if (opts.force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(`${this.finvizRoot}/screener`, { params });
  }

  finvizSignal(name: string, limit?: number, force?: boolean) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(
      `${this.finvizRoot}/signals/${encodeURIComponent(name)}`,
      { params },
    );
  }

  finvizGroups(groupBy: 'sector' | 'industry' = 'sector', limit?: number, force?: boolean) {
    let params = new HttpParams().set('groupBy', groupBy);
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(`${this.finvizRoot}/groups`, { params });
  }

  finvizNews(limit?: number, force?: boolean) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(`${this.finvizRoot}/news`, { params });
  }

  finvizOptions(symbol: string, limit?: number, force?: boolean) {
    let params = new HttpParams().set('t', symbol.trim().toUpperCase());
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(`${this.finvizRoot}/options`, { params });
  }

  finvizPortfolio(limit?: number, force?: boolean) {
    let params = new HttpParams();
    if (limit != null && Number.isFinite(limit) && limit > 0) {
      params = params.set('limit', String(Math.floor(limit)));
    }
    if (force) {
      params = params.set('force', 'true');
    }
    return this.http.get<FinvizEliteTableDto>(`${this.finvizRoot}/portfolio`, { params });
  }

  finvizWatch(body: FinvizEliteWatchRequestDto) {
    return this.http.post<FinvizEliteWatchResultDto>(`${this.finvizRoot}/watch`, body);
  }

  private readonly aiTokenFactoryRoot = `${environment.apiBaseUrl}/api/markets/ai-token-factory`;

  aiTokenFactoryDashboard() {
    return this.http.get<AiTokenFactoryDashboardDto>(this.aiTokenFactoryRoot);
  }

  aiTokenFactoryWatch(body: AiTokenFactoryWatchRequestDto) {
    return this.http.post<AiTokenFactoryWatchResultDto>(`${this.aiTokenFactoryRoot}/watch`, body);
  }

  /** Markets Workspace → Backtest: options wheel simulation on Yahoo underlying history. */
  optionsBacktest(body: OptionsBacktestRequestDto) {
    return this.http.post<OptionsBacktestResultDto>(`${this.root}/options-backtest`, body);
  }

  private readonly investmentThenNowRoot = `${environment.apiBaseUrl}/api/markets/investment-then-now`;

  listInvestmentThenNow() {
    return this.http.get<InvestmentThenNowResultDto[]>(this.investmentThenNowRoot);
  }

  getInvestmentThenNow(id: number) {
    return this.http.get<InvestmentThenNowResultDto>(`${this.investmentThenNowRoot}/${id}`);
  }

  computeInvestmentThenNow(body: InvestmentThenNowRequestDto) {
    return this.http.post<InvestmentThenNowResultDto>(`${this.investmentThenNowRoot}/compute`, body);
  }

  deleteInvestmentThenNow(id: number) {
    return this.http.delete<void>(`${this.investmentThenNowRoot}/${id}`);
  }

  investmentThenNowOverlaySeries() {
    return this.http.get<InvestmentThenNowOverlayResponseDto>(`${this.investmentThenNowRoot}/overlay-series`);
  }

  getInvestmentThenNowOutlook() {
    return this.http.get<InvestmentThenNowOutlookDto>(`${this.investmentThenNowRoot}/outlook`);
  }

  generateInvestmentThenNowOutlook(body?: InvestmentThenNowOutlookRequestDto) {
    return this.http.post<InvestmentThenNowOutlookDto>(`${this.investmentThenNowRoot}/outlook`, body ?? {});
  }

  /** Whether robinhood CSV import directory is configured (for UI uploads). */
  robinhoodCsvImportUploadStatus() {
    return this.http.get<RobinhoodCsvUploadStatusDto>(`${this.root}/csv-import-upload-status`);
  }

  /** Save CSV to configured import folder then run import pipeline (same as import-csv). */
  robinhoodCsvSaveToImportDirectory(file: File, apply: boolean) {
    const form = new FormData();
    form.append('file', file, file.name);
    const params = new HttpParams().set('apply', apply ? 'true' : 'false');
    return this.http.post<RobinhoodCsvSavedImportDto>(`${this.root}/import-csv-save-to-directory`, form, { params });
  }

  financeAlerts() {
    return this.http.get<FinanceStockAlertDto[]>(`${this.root}/alerts`);
  }

  createFinanceAlert(body: FinanceStockAlertRequestDto) {
    return this.http.post<FinanceStockAlertDto>(`${this.root}/alerts`, body);
  }

  updateFinanceAlert(id: number, body: FinanceStockAlertRequestDto) {
    return this.http.put<FinanceStockAlertDto>(`${this.root}/alerts/${id}`, body);
  }

  deleteFinanceAlert(id: number) {
    return this.http.delete<void>(`${this.root}/alerts/${id}`);
  }

  evaluateFinanceAlerts() {
    return this.http.post<FinanceAlertEvaluationDto>(`${this.root}/alerts/evaluate`, {});
  }

  financeAlertEvents(limit = 50) {
    const params = new HttpParams().set('limit', String(Math.floor(limit)));
    return this.http.get<FinanceAlertEventDto[]>(`${this.root}/alerts/events`, { params });
  }

  financeNotificationSettings() {
    return this.http.get<FinanceNotificationSettingsDto>(this.adminNotificationsRoot);
  }

  saveFinanceNotificationSettings(body: FinanceNotificationSettingsRequestDto) {
    return this.http.put<FinanceNotificationSettingsDto>(this.adminNotificationsRoot, body);
  }

  testFinanceNotificationSettings(email: boolean, sms: boolean) {
    return this.http.post<FinanceNotificationTestResultDto>(`${this.adminNotificationsRoot}/test`, { email, sms });
  }

  /** Form 1040 PDFs per tax year; list omits full extract unless fullText=true. */
  listTax1040Returns(fullText = false) {
    const params = new HttpParams().set('fullText', fullText ? 'true' : 'false');
    return this.http.get<FinanceTax1040ReturnDto[]>(`${this.tax1040Root}/returns`, { params });
  }

  getTax1040Return(id: number, fullText = true) {
    const params = new HttpParams().set('fullText', fullText ? 'true' : 'false');
    return this.http.get<FinanceTax1040ReturnDto>(`${this.tax1040Root}/returns/${id}`, { params });
  }

  uploadTax1040Return(taxYear: number, file: File) {
    const form = new FormData();
    form.append('taxYear', String(Math.floor(taxYear)));
    form.append('file', file, file.name);
    return this.http.post<FinanceTax1040ReturnDto>(`${this.tax1040Root}/returns`, form);
  }

  deleteTax1040Return(id: number) {
    return this.http.delete<void>(`${this.tax1040Root}/returns/${id}`);
  }

  downloadTax1040Blob(downloadPath: string) {
    const u = downloadPath.startsWith('http') ? downloadPath : `${environment.apiBaseUrl}${downloadPath}`;
    return this.http.get(u, { responseType: 'blob' });
  }

  taxDesk(year: number, asOf?: string | null) {
    let params = new HttpParams().set('year', String(year));
    if (asOf?.trim()) {
      params = params.set('asOf', asOf.trim());
    }
    return this.http.get<FinanceTaxDeskPageDto>(this.taxDeskRoot, { params });
  }

  saveTaxDeskSettings(year: number, body: FinanceTaxDeskSettingsDto) {
    return this.http.put<FinanceTaxDeskPageDto>(this.taxDeskRoot + '/settings', body, {
      params: { year: String(year) },
    });
  }

  addTaxDeskIncome(year: number, body: Partial<FinanceTaxDeskIncomeItemDto>) {
    return this.http.post<FinanceTaxDeskPageDto>(this.taxDeskRoot + '/income', body, {
      params: { year: String(year) },
    });
  }

  updateTaxDeskIncome(year: number, id: number, body: Partial<FinanceTaxDeskIncomeItemDto>) {
    return this.http.put<FinanceTaxDeskPageDto>(`${this.taxDeskRoot}/income/${id}`, body, {
      params: { year: String(year) },
    });
  }

  deleteTaxDeskIncome(year: number, id: number) {
    return this.http.delete<FinanceTaxDeskPageDto>(`${this.taxDeskRoot}/income/${id}`, {
      params: { year: String(year) },
    });
  }

  addTaxDeskPayment(year: number, body: Partial<FinanceTaxDeskPaymentDto>) {
    return this.http.post<FinanceTaxDeskPageDto>(this.taxDeskRoot + '/payments', body, {
      params: { year: String(year) },
    });
  }

  deleteTaxDeskPayment(year: number, id: number) {
    return this.http.delete<FinanceTaxDeskPageDto>(`${this.taxDeskRoot}/payments/${id}`, {
      params: { year: String(year) },
    });
  }

  listBankingInstitutions() {
    return this.http.get<BankingInstitutionDto[]>(`${this.bankingRoot}/institutions`);
  }

  listBankingInstitutionTypes() {
    return this.http.get<BankingInstitutionTypeDto[]>(`${this.bankingRoot}/institution-types`);
  }

  createBankingInstitutionType(body: { name: string; sortOrder?: number | null }) {
    return this.http.post<BankingInstitutionTypeDto>(`${this.bankingRoot}/institution-types`, body);
  }

  deleteBankingInstitutionType(id: number) {
    return this.http.delete<void>(`${this.bankingRoot}/institution-types/${id}`);
  }

  createBankingInstitution(name: string, institutionTypeId?: number | null) {
    return this.http.post<BankingInstitutionDto>(`${this.bankingRoot}/institutions`, {
      name,
      institutionTypeId: institutionTypeId ?? null,
    });
  }

  updateBankingInstitution(id: number, body: { name: string; institutionTypeId?: number | null }) {
    return this.http.put<BankingInstitutionDto>(`${this.bankingRoot}/institutions/${id}`, {
      name: body.name,
      institutionTypeId: body.institutionTypeId ?? null,
    });
  }

  /** Imports in a calendar date span (Admin); same owner scope as ledger. */
  bankingImportFiles(
    fromIsoDate: string,
    toIsoDate: string,
    institutionId?: number | null,
    institutionTypeId?: number | null,
  ) {
    let params = new HttpParams().set('from', fromIsoDate).set('to', toIsoDate);
    if (institutionId != null && institutionId > 0) {
      params = params.set('institutionId', String(institutionId));
    }
    if (institutionTypeId != null && institutionTypeId > 0) {
      params = params.set('institutionTypeId', String(institutionTypeId));
    }
    return this.http.get<BankingImportFileDto[]>(`${this.bankingRoot}/import-files`, { params });
  }

  bankingLedger(
    range: BankingLedgerRange,
    year: number,
    month?: number | null,
    quarter?: number | null,
    institutionId?: number | null,
    institutionTypeId?: number | null,
    weekStart?: string | null,
  ) {
    let params = new HttpParams().set('range', range).set('year', String(year));
    if (month != null) {
      params = params.set('month', String(month));
    }
    if (quarter != null) {
      params = params.set('quarter', String(quarter));
    }
    if (weekStart) {
      params = params.set('weekStart', weekStart);
    }
    if (institutionId != null && institutionId > 0) {
      params = params.set('institutionId', String(institutionId));
    }
    if (institutionTypeId != null && institutionTypeId > 0) {
      params = params.set('institutionTypeId', String(institutionTypeId));
    }
    return this.http.get<BankingLedgerDto>(`${this.bankingRoot}/ledger`, { params });
  }

  importBankingFile(institutionId: number, file: File) {
    const form = new FormData();
    form.append('institutionId', String(institutionId));
    form.append('file', file, file.name);
    return this.http.post<BankingImportResultDto>(`${this.bankingRoot}/imports`, form);
  }

  downloadBankingFile(id: number) {
    return this.http.get(`${this.bankingRoot}/files/${id}/download`, {
      responseType: 'blob',
      observe: 'response',
    });
  }

  deleteBankingImportFile(id: number) {
    return this.http.delete<void>(`${this.bankingRoot}/files/${id}`);
  }

  bankingPlaidStatus(institutionId: number) {
    return this.http.get<BankingPlaidStatusDto>(`${this.bankingPlaidRoot}/status`, {
      params: { institutionId: String(institutionId) },
    });
  }

  /** Saves today's balances, then keeps a morning snapshot for this institution. */
  bankingPlaidDailyBalance(institutionId: number, enabled: boolean) {
    return this.http.put<BankingPlaidStatusDto>(`${this.bankingPlaidRoot}/daily-balance`, null, {
      params: { institutionId: String(institutionId), enabled: String(enabled) },
    });
  }

  /** Plaid balances saved on the 1st, grouped by institute. */
  bankingPlaidOpeningBalances(year: number) {
    return this.http.get<BankingPlaidOpeningBalancesDto>(`${this.bankingPlaidRoot}/opening-balances`, {
      params: { year: String(year) },
    });
  }

  bankingPlaidLinkToken(institutionId: number) {
    return this.http.post<BankingPlaidLinkTokenResponseDto>(`${this.bankingPlaidRoot}/link-token`, null, {
      params: { institutionId: String(institutionId) },
    });
  }

  bankingPlaidExchange(institutionId: number, publicToken: string) {
    return this.http.post<BankingPlaidExchangeResponseDto>(`${this.bankingPlaidRoot}/exchange`, {
      institutionId,
      publicToken,
    });
  }

  bankingPlaidSync(body: BankingPlaidSyncRequestDto) {
    return this.http.post<BankingPlaidSyncResponseDto>(`${this.bankingPlaidRoot}/sync`, body);
  }

  /** Removes stored Plaid Item credentials for this institution (does not delete imported ledger rows). */
  bankingPlaidUnlink(institutionId: number) {
    return this.http.delete<void>(`${this.bankingPlaidRoot}/link`, {
      params: { institutionId: String(institutionId) },
    });
  }

  private readonly companyResearchRoot = `${environment.apiBaseUrl}/api/markets/company-research`;

  /** Markets → Research → Watch: upcoming earnings calendar (Nasdaq). */
  companyResearchEarningsCalendar(
    from?: string | null,
    days?: number | null,
    minMarketCap?: number | null,
    cacheOnly?: boolean,
  ) {
    let params = new HttpParams();
    if (from?.trim()) {
      params = params.set('from', from.trim());
    }
    if (days != null && Number.isFinite(days) && days > 0) {
      params = params.set('days', String(Math.floor(days)));
    }
    if (minMarketCap != null && Number.isFinite(minMarketCap) && minMarketCap > 0) {
      params = params.set('minMarketCap', String(Math.floor(minMarketCap)));
    }
    if (cacheOnly) {
      params = params.set('cacheOnly', 'true');
    }
    return this.http.get<CompanyEarningsCalendarDto>(`${this.companyResearchRoot}/earnings-calendar`, { params });
  }

  companyResearchList(q?: string | null, status?: string | null, earningsWithinDays?: number | null) {
    let params = new HttpParams();
    if (q?.trim()) {
      params = params.set('q', q.trim());
    }
    if (status?.trim() && status.trim().toUpperCase() !== 'ALL') {
      params = params.set('status', status.trim());
    }
    if (earningsWithinDays != null && Number.isFinite(earningsWithinDays) && earningsWithinDays > 0) {
      params = params.set('earningsWithinDays', String(Math.floor(earningsWithinDays)));
    }
    return this.http.get<CompanyResearchListDto>(this.companyResearchRoot, { params });
  }

  companyResearchUpsert(body: CompanyResearchUpsertRequestDto) {
    return this.http.post<CompanyResearchCardDto>(this.companyResearchRoot, body);
  }

  companyResearchDetail(symbol: string, includeNews = true) {
    return this.http.get<CompanyResearchDetailDto>(
      `${this.companyResearchRoot}/${encodeURIComponent(symbol.trim())}`,
      { params: { includeNews: String(includeNews) } },
    );
  }

  companyResearchUpdate(symbol: string, body: CompanyResearchUpdateRequestDto) {
    return this.http.put<CompanyResearchCardDto>(
      `${this.companyResearchRoot}/${encodeURIComponent(symbol.trim())}`,
      body,
    );
  }

  companyResearchDelete(symbol: string) {
    return this.http.delete<void>(`${this.companyResearchRoot}/${encodeURIComponent(symbol.trim())}`);
  }

  companyResearchAddNote(symbol: string, body: CompanyResearchNoteRequestDto) {
    return this.http.post<CompanyResearchNoteDto>(
      `${this.companyResearchRoot}/${encodeURIComponent(symbol.trim())}/notes`,
      body,
    );
  }

  companyResearchUpdateNote(noteId: number, body: CompanyResearchNoteRequestDto) {
    return this.http.put<CompanyResearchNoteDto>(`${this.companyResearchRoot}/notes/${noteId}`, body);
  }

  companyResearchDeleteNote(noteId: number) {
    return this.http.delete<void>(`${this.companyResearchRoot}/notes/${noteId}`);
  }

  private readonly companyFinancialsRoot = `${environment.apiBaseUrl}/api/markets/company-financials`;
  private readonly secFilingsRoot = `${environment.apiBaseUrl}/api/markets/sec-filings`;

  /** Markets → Research → Financials: ad-hoc quarterly financials + trend read for any symbol. */

  secFilingsRecent(forms = '10-K,10-Q,8-K', limit = 6) {
    return this.http.get<SecFilingsRecentDto>(`${this.secFilingsRoot}/recent`, {
      params: { forms, limit },
    });
  }

  secFilingsForSymbol(symbol: string, forms = '10-K,10-Q,8-K', since?: string) {
    let params = new HttpParams().set('symbol', symbol).set('forms', forms);
    if (since) {
      params = params.set('since', since);
    }
    return this.http.get<SecFilingsSymbolDto>(`${this.secFilingsRoot}/symbol`, { params });
  }

  secFilingsImpact(symbol: string, formType: string, limit = 12) {
    return this.http.get<SecFilingImpactReviewDto>(`${this.secFilingsRoot}/impact`, {
      params: { symbol, formType, limit },
    });
  }

  companyFinancialsQuarters(symbol: string) {
    return this.http.get<CompanyFinancialsResponseDto>(`${this.companyFinancialsRoot}/quarters`, {
      params: { symbol: symbol.trim() },
    });
  }

  companyFinancialsSymbolSearch(keywords: string) {
    return this.http.get<SymbolSearchResponseDto>(`${this.companyFinancialsRoot}/symbol-search`, {
      params: { keywords: keywords.trim() },
    });
  }

  companyFinancialsRecentSearches() {
    return this.http.get<CompanyFinancialsSearchHistoryItemDto[]>(`${this.companyFinancialsRoot}/recent`);
  }

  companyFinancialsDeleteRecentSearch(id: number) {
    return this.http.delete<void>(`${this.companyFinancialsRoot}/recent/${id}`);
  }

  private readonly tradingJournalRoot = `${environment.apiBaseUrl}/api/markets/trading-journal`;

  tradingJournalList(year?: number | null, month?: number | null, q?: string | null) {
    let params = new HttpParams();
    if (year != null) {
      params = params.set('year', String(year));
    }
    if (month != null && month >= 1 && month <= 12) {
      params = params.set('month', String(month));
    }
    if (q?.trim()) {
      params = params.set('q', q.trim());
    }
    return this.http.get<TradingJournalListDto>(this.tradingJournalRoot, { params });
  }

  tradingJournalDates(year?: number | null, month?: number | null) {
    let params = new HttpParams();
    if (year != null) {
      params = params.set('year', String(year));
    }
    if (month != null && month >= 1 && month <= 12) {
      params = params.set('month', String(month));
    }
    return this.http.get<string[]>(`${this.tradingJournalRoot}/dates`, { params });
  }

  tradingJournalGetDay(date: string) {
    return this.http.get<TradingJournalDayDetailDto>(`${this.tradingJournalRoot}/${date}`);
  }

  tradingJournalOpenDay(date: string) {
    return this.http.post<TradingJournalDayDetailDto>(`${this.tradingJournalRoot}/${date}`, null);
  }

  tradingJournalUpdate(date: string, body: TradingJournalUpdateRequestDto) {
    return this.http.put<TradingJournalEntryDto>(`${this.tradingJournalRoot}/${date}`, body);
  }

  tradingJournalDelete(date: string) {
    return this.http.delete<void>(`${this.tradingJournalRoot}/${date}`);
  }

  tradingJournalImportSummary(date: string) {
    return this.http.post<TradingJournalEntryDto>(`${this.tradingJournalRoot}/${date}/import-summary`, null);
  }

  tradingJournalPinClose(date: string) {
    return this.http.post<TradingJournalEntryDto>(`${this.tradingJournalRoot}/${date}/pin-close`, null);
  }

  tradingJournalAiDraft(date: string) {
    return this.http.post<TradingJournalAiDraftDto>(`${this.tradingJournalRoot}/${date}/ai-draft`, null);
  }

  tradingJournalAddRef(date: string, body: TradingJournalRefRequestDto) {
    return this.http.post<TradingJournalRefDto>(`${this.tradingJournalRoot}/${date}/refs`, body);
  }

  tradingJournalDeleteRef(refId: number) {
    return this.http.delete<void>(`${this.tradingJournalRoot}/refs/${refId}`);
  }

  tradingJournalAddAttachment(date: string, file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    if (Number.isFinite(file.lastModified) && file.lastModified > 0) {
      form.append('clientLastModifiedMs', String(file.lastModified));
    }
    return this.http.post<TradingJournalAttachmentDto>(`${this.tradingJournalRoot}/${date}/attachments`, form);
  }

  tradingJournalDeleteAttachment(attachmentId: number) {
    return this.http.delete<void>(`${this.tradingJournalRoot}/attachments/${attachmentId}`);
  }

  /** Authenticated blob fetch — plain href to the file URL will not send JWT. */
  tradingJournalAttachmentBlob(attachmentId: number, disposition: 'inline' | 'attachment' = 'inline') {
    const params = new HttpParams().set('disposition', disposition);
    return this.http.get(`${this.tradingJournalRoot}/attachments/${attachmentId}/file`, {
      responseType: 'blob',
      params,
    });
  }

  personalAccounts(year: number, month: number) {
    return this.http.get<MarketsPersonalMonthPageDto>(this.personalAccountsRoot, {
      params: { year: String(year), month: String(month) },
    });
  }

  createPersonalAccount(year: number, month: number, body: MarketsPersonalAccountWriteDto) {
    return this.http.post<MarketsPersonalMonthPageDto>(this.personalAccountsRoot, body, {
      params: { year: String(year), month: String(month) },
    });
  }

  updatePersonalAccount(id: number, year: number, month: number, body: MarketsPersonalAccountWriteDto) {
    return this.http.put<MarketsPersonalMonthPageDto>(`${this.personalAccountsRoot}/${id}`, body, {
      params: { year: String(year), month: String(month) },
    });
  }

  archivePersonalAccount(id: number, year: number, month: number) {
    return this.http.delete<MarketsPersonalMonthPageDto>(`${this.personalAccountsRoot}/${id}`, {
      params: { year: String(year), month: String(month) },
    });
  }

  savePersonalMonth(id: number, year: number, month: number, body: MarketsPersonalMonthWriteDto) {
    return this.http.put<MarketsPersonalMonthPageDto>(
      `${this.personalAccountsRoot}/${id}/months/${year}/${month}`,
      body,
    );
  }

  readPersonalScreenshot(id: number, year: number, month: number, asOf: string | null) {
    return this.http.post<MarketsPersonalMonthPageDto>(
      `${this.personalAccountsRoot}/${id}/months/${year}/${month}/read`,
      {},
      { params: asOf ? { asOf } : {} },
    );
  }

  savePersonalScreenshot(id: number, year: number, month: number, file: File, contents: string, asOf: string | null) {
    const form = new FormData();
    form.append('file', file);
    if (contents.trim()) {
      form.append('contents', contents.trim());
    }
    if (asOf) {
      form.append('asOf', asOf);
    }
    return this.http.post<MarketsPersonalMonthPageDto>(
      `${this.personalAccountsRoot}/${id}/months/${year}/${month}/screenshot`,
      form,
    );
  }

  personalScreenshotBlob(id: number, year: number, month: number, asOf: string | null) {
    return this.http.get(`${this.personalAccountsRoot}/${id}/months/${year}/${month}/screenshot`, {
      params: asOf ? { asOf } : {},
      responseType: 'blob',
    });
  }
}
