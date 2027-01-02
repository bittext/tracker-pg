/** GET /api/finance/robinhood/csv-import-upload-status */
export interface RobinhoodCsvUploadStatusDto {
  configured: boolean;
  importDirectory: string;
}

/** POST /api/finance/robinhood/import-csv-save-to-directory */
export interface RobinhoodCsvSavedImportDto {
  importDirectory: string;
  savedAbsolutePath: string;
  importResult: RobinhoodCsvImportResultDto;
}

export interface RobinhoodCsvImportResultDto {
  apply: boolean;
  fileName: string;
  csvRowCount: number;
  parsedRows: number;
  insertedRows: number;
  duplicateRowsSkipped: number;
  skippedRows: number;
  errorCount: number;
  errors: string[];
  detectedHeaders: string[];
  detectedInstruments: string[];
  previewRows: Record<string, string>[];
  tableTarget: string;
  note: string;
}

/** GET /api/finance/robinhood/account-status */
export interface RobinhoodAccountStatusDto {
  tableQueried: string;
  transactionRowCount: number;
  earliestActivity: string | null;
  latestActivity: string | null;
  csvImportDirectoryConfigured: boolean;
  csvImportDirectory: string;
}

/** GET /api/finance/robinhood/account-tracker */
export interface RobinhoodAccountTrackerDto {
  trackingStartedAt: string;
  individualAccountSuffix: string;
  agenticAccountSuffix: string;
  individualNbis: RobinhoodIndividualNbisTrackerDto;
  agenticVsSpx: RobinhoodAgenticSpxComparisonDto;
  ledgerEvents: RobinhoodAccountLedgerEventDto[];
  notes: string[];
}

export interface RobinhoodIndividualNbisTrackerDto {
  accountMasked: string;
  trackingStartedAt: string;
  baselineNbis: number;
  boughtSince: number;
  soldSince: number;
  expectedNbis: number;
  liveNbis: number;
  variance: number;
  liveSyncedAt: string | null;
  liveFromSync: boolean;
}

export interface RobinhoodAgenticSpxComparisonDto {
  agenticAccountMasked: string;
  trackingStartedAt: string;
  spxSymbol: string;
  spxStartDate: string | null;
  spxStartPrice: number | null;
  spxCurrentPrice: number | null;
  spxReturnPct: number | null;
  agenticMarketValue: number;
  agenticCostBasis: number;
  agenticBaselineMarketValue: number | null;
  agenticReturnPct: number | null;
  agenticReturnBasis: string;
  agenticSyncedAt: string | null;
}

export interface RobinhoodAccountLedgerEventDto {
  activityDate: string | null;
  instrument: string | null;
  description: string | null;
  transCode: string;
  quantity: number | null;
  price: number | null;
  amount: number | null;
  direction: string;
  category: string;
}

/** GET /api/finance/robinhood/rh-accounts-track */
export interface RobinhoodRhAccountsTrackDto {
  trackingStartedAt: string;
  accounts: RobinhoodRhAccountSummaryDto[];
  combinedTotalValue: number;
  combinedNetCashFlow: number;
  combinedGainLossVsNetDeposits: number;
  combinedGainLossPositive: boolean;
  notes: string[];
}

/** Reports → Robinhood → Daily Tracker (9 PM Central snapshots). */
export interface RobinhoodRhDailyTrackerReportDto {
  year: number;
  /** Set when exactly one month is selected. */
  month: number | null;
  /** Selected months (1–12); empty means all months in the year. */
  months: number[];
  monthCombinedTotal: number;
  monthCombinedChange: number;
  yearCombinedTotal: number;
  yearCombinedChange: number;
  autoCaptureScheduled: boolean;
  autoCaptureScheduleLabel: string;
  accounts: RobinhoodRhDailyTrackerAccountColumnDto[];
  days: RobinhoodRhDailyTrackerDayDto[];
  sp500Benchmark: RobinhoodRhDailyBenchmarkPointDto[];
  notes: string[];
}

export interface RobinhoodRhPeriodAccountColumnDto {
  accountSuffix: string;
  label: string;
}

export interface RobinhoodRhPeriodAccountFigureDto {
  accountSuffix: string;
  start: number | null;
  end: number | null;
  change: number | null;
  startDate: string | null;
  endDate: string | null;
  added?: number | null;
  removed?: number | null;
  marketChange?: number | null;
}

export interface RobinhoodRhPeriodBalanceRowDto {
  key: string;
  label: string;
  periodStart: string;
  periodEnd: string;
  currentPeriod: boolean;
  combinedStart: number | null;
  combinedEnd: number | null;
  combinedChange: number | null;
  combinedAdded?: number | null;
  combinedRemoved?: number | null;
  combinedMarketChange?: number | null;
  accounts: RobinhoodRhPeriodAccountFigureDto[];
}

/** GET /api/finance/robinhood/daily-tracker/period-balances */
export interface RobinhoodRhPeriodBalancesDto {
  year: number;
  note: string | null;
  accounts: RobinhoodRhPeriodAccountColumnDto[];
  windows?: RobinhoodRhPeriodBalanceRowDto[];
  months: RobinhoodRhPeriodBalanceRowDto[];
  yearBalance: RobinhoodRhPeriodBalanceRowDto;
}

/** GET /api/finance/robinhood/executed-trades */
export interface RobinhoodExecutedTradeDto {
  symbol: string;
  side: string | null;
  orderType: string | null;
  quantity: number | null;
  averagePrice: number | null;
  notional: number | null;
  state: string | null;
  executedAt: string | null;
  accountSuffix: string | null;
  accountLabel: string | null;
  /** FIFO vs prior synced buys on the same account and symbol; sells only. Estimate, not Robinhood's figure. */
  realizedPnl: number | null;
  realizedPnlPercent: number | null;
  /** Robinhood's own realized P&L for the closing trade(s) matched to this fill. */
  brokerRealizedPnl?: number | null;
  /** Oldest buy this sell was matched against (FIFO over synced buys); null when none was found. */
  firstBuyAt?: string | null;
  /** Newest buy this sell was matched against. */
  lastBuyAt?: string | null;
}

/** One closing trade from Robinhood's realized P&L hub (stocks and options; no event contracts). */
export interface RobinhoodBrokerCloseDto {
  executedAt: string | null;
  accountSuffix: string | null;
  accountLabel: string | null;
  symbol: string;
  side: string | null;
  quantity: number | null;
  realizedPnl: number;
  /** False for closings with no listed fill (for example an option that expired). */
  matched: boolean;
  /** Execution price: per share, or per contract in dollars for options. 0 for an expired option. */
  price?: number | null;
  /** Null when Robinhood's listing could not tell stock from option. */
  assetType?: 'stock' | 'option' | null;
  /** Oldest and newest buy behind this closing, from the matched fill; null when none was found. */
  firstBuyAt?: string | null;
  lastBuyAt?: string | null;
  /** The matched fill's symbol (strike and expiry for options); null when there was no fill. */
  fillSymbol?: string | null;
  /** The matched fill's order type (limit, market, ...); null when there was no fill. */
  orderType?: string | null;
}

/** Robinhood's own realized figures for one account over the pull's window. */
export interface RobinhoodBrokerAccountPnlDto {
  accountSuffix: string;
  accountLabel: string;
  windowTotal: number | null;
  /** Realized return as a fraction (0.0079 = 0.79%); null when Robinhood did not send it. */
  windowRate: number | null;
  windowClosings: number;
  reconciled: boolean;
}

export interface RobinhoodBrokerPnlDto {
  available: boolean;
  pulledAt: string | null;
  total: number;
  closings: number;
  /** Closing trades add up to Robinhood's own window total for every account. */
  reconciled: boolean;
  warnings: string[];
  closes: RobinhoodBrokerCloseDto[];
  accounts?: RobinhoodBrokerAccountPnlDto[];
}

export interface RobinhoodExecutedTradesDto {
  year: number;
  note: string | null;
  accounts: RobinhoodRhPeriodAccountColumnDto[];
  /** Underlyings in this year's Individual / Agentic / Ammu trades. */
  tradedSymbols: string[];
  trades: RobinhoodExecutedTradeDto[];
  broker?: RobinhoodBrokerPnlDto | null;
}

export interface RobinhoodRhDailyBenchmarkPointDto {
  snapshotDate: string;
  /** Actual market session used (previous close on weekends/holidays). */
  marketDate: string;
  close: number;
}

/** GET /api/finance/robinhood/ownership-history — equity shares or option contracts from Daily Tracker. */
export type RobinhoodOwnershipAssetKind = 'equity' | 'option';

export interface RobinhoodOwnershipContractDto {
  contractKey: string;
  label: string;
  chainSymbol: string;
  optionType: string | null;
  strikePrice: number | null;
  expirationDate: string | null;
  legacyIdentity: boolean;
  firstDate: string;
  lastDate: string;
  /** Present with qty &gt; 0 on the newest account snapshot. */
  currentlyOpen: boolean;
  /** Last held date when not currently open. */
  closedDate: string | null;
  latestQuantity: number;
  latestMarketValue: number;
  latestCostBasis: number | null;
  latestUnrealizedPnL: number | null;
  latestUnrealizedPnLPercent: number | null;
  highQuantity: number | null;
  highDate: string | null;
}

export interface RobinhoodOwnershipContractSeriesDto {
  contract: RobinhoodOwnershipContractDto;
  points: RobinhoodOwnershipHistoryPointDto[];
}

export interface RobinhoodOwnershipHistoryDto {
  assetKind: RobinhoodOwnershipAssetKind;
  symbol: string | null;
  contractKey: string | null;
  contractLabel: string | null;
  accountSuffix: string;
  accountMasked: string;
  year: number;
  fromDate: string;
  captureKind: string;
  availableSymbols: string[];
  availableContracts: RobinhoodOwnershipContractDto[];
  availableAccountSuffixes: string[];
  highDate: string | null;
  highQuantity: number | null;
  lowDate: string | null;
  lowQuantity: number | null;
  latestQuantity: number;
  latestOwnSharesEstimate: number;
  latestMarginSharesEstimate: number;
  latestMarginLoan: number;
  latestMarketValue: number | null;
  latestCostBasis: number | null;
  points: RobinhoodOwnershipHistoryPointDto[];
  contractSeries: RobinhoodOwnershipContractSeriesDto[];
  hops: RobinhoodOwnershipHopDto[];
  notes: string[];
}

export interface RobinhoodOwnershipHopDto {
  at: string | null;
  date: string;
  captureKind: string | null;
  symbol: string;
  side: string;
  quantity: number;
  fromQuantity: number | null;
  toQuantity: number | null;
  averagePrice: number | null;
  notional: number | null;
  source: 'trade' | 'holding' | string;
  accountSuffix: string | null;
  accountLabel: string | null;
}

export interface RobinhoodOwnershipHistoryPointDto {
  snapshotDate: string;
  snapshotAt: string;
  captureKind: string;
  snapshotId: number;
  quantity: number;
  marketValue: number;
  averageBuyPrice: number | null;
  costBasis: number | null;
  unrealizedPnL: number | null;
  currentUnitPrice: number | null;
  cashBalance: number;
  equityMarketValue: number;
  totalAccountValue: number;
  marginLoan: number;
  ownSharesEstimate: number;
  marginSharesEstimate: number;
  /** 100 × marginLoan / equityMarketValue; null when equity MV is 0. */
  marginUsedPercent: number | null;
}

/** GET /api/finance/robinhood/crypto-tracker — day-centric crypto timeline (hourly + 9 PM CT close). */
export type RobinhoodRhCryptoTrackerStatus = 'READY' | 'NOT_CONNECTED';

export interface RobinhoodRhCryptoTrackerReportDto {
  year: number;
  months: number[];
  status: RobinhoodRhCryptoTrackerStatus;
  sidecarConfigured: boolean;
  cryptoConnected: boolean;
  cryptoSyncAvailable: boolean;
  snapshotCount: number;
  autoCaptureScheduleLabel?: string;
  accountColumns?: RobinhoodRhCryptoTrackerAccountColumnDto[];
  days: RobinhoodRhCryptoTrackerDayDto[];
  notes: string[];
}

export interface RobinhoodRhCryptoTrackerAccountColumnDto {
  accountSuffix: string;
  label: string;
}

export interface RobinhoodRhCryptoTrackerAccountCellDto {
  accountSuffix: string;
  label: string;
  totalValue: number;
  changeFromPrevious: number;
  holdings: RobinhoodRhCryptoHoldingDto[];
}

export interface RobinhoodRhCryptoTrackerCaptureDto {
  snapshotAt: string;
  captureKind: string;
  totalValue: number;
  accounts: RobinhoodRhCryptoTrackerAccountCellDto[];
}

export interface RobinhoodCryptoTradingStatusDto {
  featureEnabled: boolean;
  sidecarConfigured: boolean;
  connected: boolean;
  accountNumberMasked: string;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastSyncStatus: string;
  lastSyncMessage: string;
}

export interface RobinhoodCryptoTradingCredentialsRequestDto {
  apiKey: string;
  privateKeyBase64: string;
}

export interface RobinhoodRhCryptoCaptureResultDto {
  ok: boolean;
  capturedAt: string;
  message: string;
  holdingsCaptured: number;
}

export interface RobinhoodRhCryptoTrackerDayDto {
  snapshotDate: string;
  snapshotAt: string;
  captureKind: string;
  totalValue: number;
  changeFromPrevious: number;
  holdings: RobinhoodRhCryptoHoldingDto[];
  accounts?: RobinhoodRhCryptoTrackerAccountCellDto[];
  intradayCaptures?: RobinhoodRhCryptoTrackerCaptureDto[];
  manualCaptures?: RobinhoodRhCryptoTrackerCaptureDto[];
}

export interface RobinhoodRhCryptoHoldingDto {
  symbol: string;
  quantity: number;
  averageBuyPrice: number;
  currentUnitPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  buyFees?: number | null;
  lifetimeFees?: number | null;
  sellFeeRate?: number | null;
}

export interface RobinhoodCryptoTradingPortfolioDto {
  accountNumber: string;
  totalValue: number;
  holdings: RobinhoodRhCryptoHoldingDto[];
}

export interface RobinhoodCryptoTradingSyncResultDto {
  ok: boolean;
  message: string;
  accountNumber: string;
  totalValue: number;
  holdings: RobinhoodRhCryptoHoldingDto[];
  warnings?: string[];
  portfolios?: RobinhoodCryptoTradingPortfolioDto[];
}

/** Crypto Tracker Predicts-driven auto-trade */
export interface RobinhoodRhCryptoAutoTradeSettingsDto {
  serverEnabled: boolean;
  connected: boolean;
  autoTradeEnabled: boolean;
  autoTradeKillSwitch: boolean;
  autoTradeMinPositivityBuy: number;
  autoTradeMaxPositivitySell: number;
  autoTradeMinSpikeZ: number;
  autoTradeMinMentions24h: number;
  autoTradeOrderQuoteAmount: number;
  autoTradeMaxTradesPerDay: number;
  autoTradeMaxDailyNotional: number | null;
  autoTradeCooldownMinutes: number;
  allowedSymbols: string[];
  autoTradeLastRunAt: string | null;
  autoTradeLastRunMessage: string;
}

export interface RobinhoodRhCryptoAutoTradeSettingsRequestDto {
  autoTradeEnabled?: boolean;
  autoTradeKillSwitch?: boolean;
  autoTradeMinPositivityBuy?: number;
  autoTradeMaxPositivitySell?: number;
  autoTradeMinSpikeZ?: number;
  autoTradeMinMentions24h?: number;
  autoTradeOrderQuoteAmount?: number;
  autoTradeMaxTradesPerDay?: number;
  autoTradeMaxDailyNotional?: number | null;
  autoTradeCooldownMinutes?: number;
  allowedSymbols?: string[];
}

export interface RobinhoodRhCryptoAutoTradeEvaluateDto {
  ran: boolean;
  message: string;
  tickersEvaluated: number;
  signalsGenerated: number;
  ordersAttempted: number;
  ordersPlaced: number;
  signals: RobinhoodRhCryptoAutoTradeSignalDto[];
  finishedAt: string;
}

export interface RobinhoodRhCryptoAutoTradeSignalDto {
  symbol: string;
  tradingPair: string;
  side: string;
  reason: string;
  overallPositivityPct: number;
  overallSpikeZ: number;
  mentions24h: number;
  acted: boolean;
  result: string;
}

export interface RobinhoodRhCryptoAutoTradeRunDto {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  tickersEvaluated: number;
  signalsGenerated: number;
  ordersAttempted: number;
  ordersPlaced: number;
  message: string;
}

export interface RobinhoodRhCryptoOrderDto {
  id: number;
  status: string;
  symbol: string;
  tradingPair: string;
  side: string;
  orderType: string;
  quoteAmount: number | null;
  assetQuantity: number | null;
  estimatedNotional: number | null;
  source: string;
  robinhoodOrderId: string | null;
  errorMessage: string | null;
  createdAt: string;
  placedAt: string | null;
}

/** GET /api/finance/robinhood/daily-tracker/refresh-hint — lightweight poll for new captures. */
export interface RobinhoodRhDailyTrackerRefreshHintDto {
  latestSnapshotAt: string | null;
  latestSnapshotId: number;
  latestCaptureKind: string;
}

export interface RobinhoodRhDailyTrackerAccountColumnDto {
  accountSuffix: string;
  label: string;
  accountKind: string;
}

export interface RobinhoodRhDailyTrackerDayDto {
  snapshotDate: string;
  snapshotAt: string | null;
  hasScheduledSnapshot: boolean;
  combinedTotal: number;
  /** Raw combined total minus previous scheduled snapshot day. */
  combinedTotalChangeFromPrevious: number;
  hasPreviousScheduledSnapshot: boolean;
  combinedPeriodAdded: number;
  combinedPeriodRemoved: number;
  combinedPeriodValueChange: number;
  /** Last scheduled snapshot before this day (typically previous 9 PM). */
  priorPull: RobinhoodRhDailyTrackerPriorPullDto | null;
  hasPriorPull: boolean;
  accounts: RobinhoodRhDailyTrackerAccountCellDto[];
  /** Hourly auto-captures (scheduler). */
  intradayCaptures: RobinhoodRhDailyTrackerManualCaptureDto[];
  manualCaptures: RobinhoodRhDailyTrackerManualCaptureDto[];
  trades: RobinhoodRhDailyTradeDto[];
  summaryNote: string;
}

export interface RobinhoodRhDailyTrackerPriorPullDto {
  snapshotDate: string;
  snapshotAt: string;
  captureKind: string;
  combinedTotal: number;
  accounts: RobinhoodRhDailyTrackerPriorPullAccountDto[];
}

export interface RobinhoodRhDailyTrackerPriorPullAccountDto {
  accountSuffix: string;
  totalAccountValue: number;
}

export interface RobinhoodRhDailyDayNoteResultDto {
  snapshotDate: string;
  noteText: string;
  message: string;
}

export interface RhDailyTrackerAccountAlertDto {
  accountSuffix: string;
  label: string;
  accountKind: string;
  enabled: boolean;
  valueDollarsEnabled: boolean;
  minValueChangeDollars: number | null;
  valuePercentEnabled: boolean;
  minValueChangePercent: number | null;
  positionChangeEnabled: boolean;
  cooldownMinutes: number;
}

export interface RhDailyTrackerAccountAlertsDto {
  emailConfigured: boolean;
  emailHint: string;
  accounts: RhDailyTrackerAccountAlertDto[];
}

export interface RhDailyTrackerAccountAlertItemDto {
  accountSuffix: string;
  enabled: boolean;
  valueDollarsEnabled: boolean;
  minValueChangeDollars: number | null;
  valuePercentEnabled: boolean;
  minValueChangePercent: number | null;
  positionChangeEnabled: boolean;
  cooldownMinutes: number;
}

export interface RhDailyTrackerAccountAlertSaveRequestDto {
  accounts: RhDailyTrackerAccountAlertItemDto[];
}

export interface RhDailyTrackerAlertEventDto {
  id: number;
  accountSuffix: string;
  snapshotId: number | null;
  priorSnapshotId: number | null;
  triggerReasons: string;
  deltaDollars: number | null;
  deltaPercent: number | null;
  emailStatus: string;
  destinationMasked: string | null;
  detail: string | null;
  createdAt: string;
}

export interface RhDailyTrackerAlertTestResultDto {
  message: string;
  event: RhDailyTrackerAlertEventDto;
}

export interface RobinhoodRhDailyTrackerManualCaptureDto {
  capturedAt: string;
  combinedTotal: number;
  accounts: RobinhoodRhDailyTrackerManualCaptureAccountDto[];
}

export interface RobinhoodRhDailyTrackerManualCaptureAccountDto {
  snapshotId: number;
  accountSuffix: string;
  label: string;
  totalAccountValue: number;
  /** Stock/option quantity changes vs prior pull (always false for ••••4123). */
  positionsChangedFromPrior: boolean;
  spikeAlert: RhDailyTrackerSnapshotAlertDto;
}

export interface RhDailyTrackerSnapshotAlertDto {
  fired: boolean;
  emailStatus: string | null;
  triggerReasons: string | null;
  deltaDollars: number | null;
  deltaPercent: number | null;
}

export interface RobinhoodRhDailyTrackerHoldingBriefDto {
  symbol: string;
  positionType: string;
  quantity: number;
  marketValue: number;
  quantityChange: number | null;
  marketValueChange: number | null;
  exited: boolean;
}

export interface RobinhoodRhDailyTrackerAccountCellDto {
  snapshotId: number;
  accountSuffix: string;
  totalAccountValue: number;
  totalChangeFromPrevious: number;
  periodAdded: number;
  periodRemoved: number;
  periodValueChange: number;
  hasFlowActivity: boolean;
  tradeCount: number;
  /** Stock/option quantity changes vs prior pull (always false for ••••4123). */
  positionsChangedFromPrior: boolean;
  spikeAlert: RhDailyTrackerSnapshotAlertDto;
  cashBalance: number;
  equityMarketValue: number;
  cashChangeFromPrevious: number | null;
  equityChangeFromPrevious: number | null;
  periodFlows: RobinhoodRhCashFlowEventDto[];
  holdings: RobinhoodRhDailyTrackerHoldingBriefDto[];
}

export interface RobinhoodRhDailySnapshotHoldingDto {
  holding: RobinhoodRhHoldingDto;
  quantityChange: number | null;
  currentUnitPriceChange: number | null;
  marketValueChange: number | null;
  exited: boolean;
}

export interface RobinhoodRhDailySnapshotDetailDto {
  id: number;
  snapshotDate: string;
  snapshotAt: string;
  captureKind: string;
  periodStartDate: string | null;
  accountSuffix: string;
  label: string;
  accountKind: string;
  totalAccountValue: number;
  cashBalance: number;
  equityMarketValue: number;
  totalAccountValueChange: number | null;
  cashBalanceChange: number | null;
  equityMarketValueChange: number | null;
  priorSnapshotAt: string | null;
  periodAdded: number;
  periodRemoved: number;
  periodValueChange: number;
  holdings: RobinhoodRhDailySnapshotHoldingDto[];
  periodFlows: RobinhoodRhCashFlowEventDto[];
  trades: RobinhoodRhDailyTradeDto[];
  dayTape: RobinhoodRhDayTapePointDto[];
}

export interface RobinhoodRhDayTapePointDto {
  snapshotId: number;
  snapshotAt: string;
  captureKind: string;
  totalAccountValue: number;
  cashBalance: number;
  equityMarketValue: number;
  valueChange: number | null;
  cashBalanceChange: number | null;
  equityMarketValueChange: number | null;
  trades: RobinhoodRhDailyTradeDto[];
  /** Qty hops and mark moves that matter for the value change (largest first). */
  holdingMoves: RobinhoodRhDailySnapshotHoldingDto[];
  flows: RobinhoodRhCashFlowEventDto[];
}

export interface RobinhoodRhDailyTradeDto {
  symbol: string;
  side: string | null;
  orderType: string | null;
  quantity: number | null;
  averagePrice: number | null;
  limitPrice: number | null;
  state: string | null;
  executedAt: string | null;
  accountSuffix: string | null;
  accountLabel: string | null;
}

export interface RobinhoodRhDailyCaptureResultDto {
  ok: boolean;
  capturedAt: string;
  accountsCaptured: number;
  message: string;
}

/** GET /api/finance/robinhood/daily-tracker/ai-insights/status */
export interface RhDailyTrackerAiInsightStatusDto {
  enabled: boolean;
  configured: boolean;
}

export type RhDailyTrackerAiInsightScope = 'YEAR' | 'MONTH' | 'WEEK' | 'DAY';

/** POST /api/finance/robinhood/daily-tracker/ai-insights */
export interface RhDailyTrackerAiInsightRequestDto {
  scope: RhDailyTrackerAiInsightScope;
  year: number;
  month?: number | null;
  weekStart?: string | null;
  day?: string | null;
  forceRefresh?: boolean | null;
}

export interface RhDailyTrackerAiFactsDigestDto {
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  uniqueSymbols: number;
  activeTradeDays: number;
  accountValueStart: number | null;
  accountValueEnd: number | null;
  accountValueChange: number | null;
  periodAdded: number | null;
  periodRemoved: number | null;
  topSymbolsByCount: string[];
  topSymbolsByNotional: string[];
}

export interface RhDailyTrackerAiInsightDto {
  scope: string;
  periodKey: string;
  periodLabel: string;
  generatedAt: string;
  model: string;
  cached: boolean;
  summary: string;
  leanings: string[];
  trends: string[];
  improvements: string[];
  nextActions: string[];
  factsDigest: RhDailyTrackerAiFactsDigestDto;
}

export interface RobinhoodRhDailyManualCaptureDeleteResultDto {
  ok: boolean;
  deletedCount: number;
  message: string;
}

export interface RobinhoodRhMarginDetailsDto {
  brokerageTradingType: string | null;
  optionLevel: string | null;
  buyingPower: number | null;
  unleveragedBuyingPower: number | null;
  marginExtraBuyingPower: number | null;
  marginDebit: number | null;
  optionsValue: number | null;
  pendingDeposits: number | null;
  equityInvestedPercent: number | null;
  cashPercent: number | null;
  marginAccount: boolean;
  marginInUse: boolean;
}

/** GET /api/finance/robinhood/margin-watch — Individual ••••3370 only. */
export interface RobinhoodIndividualMarginWatchDto {
  accountSuffix: string;
  accountLabel: string;
  year: number;
  latest: RobinhoodIndividualMarginPeekDto | null;
  standing: RobinhoodIndividualMarginStandingDto;
  days: RobinhoodIndividualMarginDayDto[];
  recentPeeks: RobinhoodIndividualMarginPeekDto[];
  /** One close peek per day. Today’s full tape is on {@link days}. */
  ledger: RobinhoodIndividualMarginPeekDto[];
  alerts: RobinhoodIndividualMarginAlertEventDto[];
  emailConfigured: boolean;
  emailHint: string;
  notes: string[];
}

export interface RobinhoodIndividualMarginStandingDto {
  headline: string;
  riskStatus: string;
  riskLabel: string;
  tone: 'ok' | 'hot' | 'deep' | 'call' | 'unknown' | string;
  borrowPercent: number | null;
  bufferPercent: number | null;
  maintenanceSharePercent: number | null;
  interestMonthEstimate: number | null;
  maintenanceNote: string;
}

export interface RobinhoodIndividualMarginPeekDto {
  id: number;
  capturedAt: string;
  snapshotDate: string;
  captureKind: string;
  cashBalance: number;
  equityMarketValue: number;
  portfolioValue: number;
  optionsValue: number | null;
  buyingPower: number | null;
  unleveragedBuyingPower: number | null;
  marginDebit: number;
  borrowPercent: number;
  annualRatePercent: number;
  dailyInterest: number;
  maintenanceRequirement: number | null;
  maintenanceSource: string | null;
  bufferAmount: number | null;
  bufferPercent: number | null;
  nearCall: boolean;
  highBorrow: boolean;
  riskStatus: string;
  riskLabel: string;
  debitDelta: number | null;
  borrowDelta: number | null;
}

export interface RobinhoodIndividualMarginDayDto {
  date: string;
  close: RobinhoodIndividualMarginPeekDto;
  debitChange: number | null;
  borrowChange: number | null;
  peeks: RobinhoodIndividualMarginPeekDto[];
}

export interface RobinhoodIndividualMarginAlertEventDto {
  id: number;
  eventKind: string;
  bufferPercent: number | null;
  borrowPercent: number | null;
  emailStatus: string;
  destinationMasked: string | null;
  detail: string | null;
  createdAt: string;
}

export interface RobinhoodIndividualMarginPeekResultDto {
  ok: boolean;
  message: string;
  watch: RobinhoodIndividualMarginWatchDto;
}

export interface RobinhoodRhAccountSummaryDto {
  accountNumberMasked: string;
  accountSuffix: string;
  label: string;
  accountKind: string;
  agenticAccount: boolean;
  managedAccount: boolean;
  startingTotalValue: number | null;
  totalDeposits: number;
  totalWithdrawals: number;
  internalTransferIn: number;
  internalTransferOut: number;
  netCashFlow: number;
  cashFlowEvents: RobinhoodRhCashFlowEventDto[];
  cashBalance: number;
  equityMarketValue: number;
  totalAccountValue: number;
  totalCostBasis: number;
  unrealizedPnL: number;
  gainLossVsNetDeposits: number;
  gainLossPositive: boolean;
  holdings: RobinhoodRhHoldingDto[];
  syncedAt: string | null;
  notes: string[];
  margin: RobinhoodRhMarginDetailsDto | null;
}

export interface RobinhoodRhCashFlowEventDto {
  activityDate: string | null;
  direction: string;
  amount: number;
  transCode: string;
  description: string | null;
  source: string;
  flowCategory: string;
  internalTransfer: boolean;
  counterpartyMasked: string | null;
}

export interface RobinhoodRhHoldingDto {
  symbol: string;
  positionType: string;
  quantity: number;
  averageBuyPrice: number;
  currentUnitPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnL: number;
  unrealizedPnLPercent?: number;
  positionKey?: string | null;
  chainSymbol?: string | null;
  optionType?: string | null;
  strikePrice?: number | null;
  expirationDate?: string | null;
}

/** Robinhood Agentic Trading MCP (Phase 1) */
export interface RobinhoodAgenticStatusDto {
  featureEnabled: boolean;
  serviceConfigured: boolean;
  connected: boolean;
  agenticAccountNumberMasked: string;
  agenticNickname: string;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastSyncStatus: string;
  lastSyncMessage: string;
  positionCount: number;
}

export interface RobinhoodAgenticPositionDto {
  accountNumberMasked: string;
  positionType: string;
  positionKey: string;
  symbol: string;
  chainSymbol: string | null;
  optionType: string | null;
  strikePrice: number | null;
  expirationDate: string | null;
  quantity: number | null;
  averageBuyPrice: number | null;
  marketValue: number | null;
  syncedAt: string;
}

export interface RobinhoodAgenticPositionsDto {
  positions: RobinhoodAgenticPositionDto[];
  portfolioJson: string;
}

export interface RobinhoodAgenticSyncResultDto {
  ok: boolean;
  syncedAt: string | null;
  message: string;
  positionCount: number;
  orderCount: number;
  accountsSynced: number;
}

export interface RobinhoodAgenticSyncedOrderDto {
  accountNumber: string;
  robinhoodOrderId: string;
  symbol: string;
  side: string | null;
  orderType: string | null;
  quantity: number | null;
  limitPrice: number | null;
  averagePrice: number | null;
  state: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  syncedAt: string;
}

export interface RobinhoodAgenticSyncedOrdersDto {
  orders: RobinhoodAgenticSyncedOrderDto[];
}

/** Robinhood Agentic Phase 2–3 — guardrails + AI auto-trade */
export interface RobinhoodAgenticSettingsDto {
  executionEnabled: boolean;
  autoTradeServerEnabled: boolean;
  requireApproval: boolean;
  maxOrderNotional: number | null;
  allowedSymbols: string;
  autoTradeEnabled: boolean;
  autoTradeKillSwitch: boolean;
  autoTradeRequireApproval: boolean;
  autoTradeMinPositivityBuy: number;
  autoTradeMaxPositivitySell: number;
  autoTradeMinSpikeZ: number;
  autoTradeMinMentions24h: number;
  autoTradeOrderQuantity: number;
  autoTradeMaxTradesPerDay: number;
  autoTradeMaxDailyNotional: number | null;
  autoTradeCooldownMinutes: number;
  autoTradeMarketHoursOnly: boolean;
  autoTradeLastRunAt: string | null;
  autoTradeLastRunMessage: string;
  updatedAt: string | null;
}

export interface RobinhoodAgenticOrderDto {
  id: number;
  status: string;
  source: string;
  assetClass: string;
  sellAll: boolean;
  symbol: string;
  side: string;
  orderType: string;
  quantity: number | null;
  amount: number | null;
  limitPrice: number | null;
  timeInForce: string | null;
  estimatedNotional: number | null;
  robinhoodOrderId: string | null;
  errorMessage: string | null;
  autoSignalJson: string | null;
  createdAt: string;
  reviewedAt: string | null;
  placedAt: string | null;
}

export interface RobinhoodAgenticOrdersDto {
  orders: RobinhoodAgenticOrderDto[];
}

export interface RobinhoodAgenticAutoTradeSignalDto {
  symbol: string;
  side: string;
  reason: string;
  overallPositivityPct: number;
  overallSpikeZ: number;
  mentions24h: number;
  acted: boolean;
  actionResult: string;
}

export interface RobinhoodAgenticAutoTradeEvaluateDto {
  ran: boolean;
  message: string;
  tickersEvaluated: number;
  signalsGenerated: number;
  ordersReviewed: number;
  ordersPlaced: number;
  signals: RobinhoodAgenticAutoTradeSignalDto[];
  finishedAt: string;
}

export interface RobinhoodAgenticAutoTradeRunDto {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  tickersEvaluated: number;
  signalsGenerated: number;
  ordersReviewed: number;
  ordersPlaced: number;
  message: string;
}

/** GET /api/finance/robinhood/transactions */
export interface RobinhoodTransactionsDto {
  rows: Record<string, unknown>[];
  returned: number;
  tableQueried: string;
  maxRowsCap: number;
  filterYear: number | null;
  filterMonth: number | null;
  filterLabel: string;
}

/** GET /api/finance/robinhood/stocks-summary */
export interface RobinhoodStocksSummaryDto {
  rows: RobinhoodStocksSummaryRow[];
  financialYear: number;
  filterInstrument: string | null;
  tableQueried: string;
  maxRowsCap: number;
  truncated: boolean;
  note: string;
}

export interface RobinhoodStocksSummaryRow {
  instrument: string;
  contract: string;
  financialYear: number;
  totalBuyQuantity: number;
  totalSellQuantity: number;
  btoQuantity: number;
  stcQuantity: number;
  stoQuantity: number;
  btcQuantity: number;
  stockBuyQuantity: number;
  stockSellQuantity: number;
  totalBuyAmount: number;
  totalSellAmount: number;
  netAmount: number;
  firstBuyDate: string | null;
  lastBuyDate: string | null;
  firstSellDate: string | null;
  lastSellDate: string | null;
  buyLegCount: number;
  sellLegCount: number;
}

/** GET /api/finance/robinhood/news */
export interface StockNewsDto {
  requestedSymbol: string | null;
  requestedCompanyName: string | null;
  requestedLimit: number;
  returned: number;
  feed: string;
  fetchedAt: string;
  note: string;
  analysis: StockNewsAnalysisDto;
  items: StockNewsItemDto[];
}

export interface StockNewsAnalysisDto {
  overallSentiment: 'Positive' | 'Neutral' | 'Negative' | string;
  sentimentScore: number;
  projectedGrowthPercent: number;
  projectedGrowthLabel: 'Bullish' | 'Sideways' | 'Cautious' | string;
  stressSignals: StockNewsStressSignalsDto;
}

export interface StockNewsStressSignalsDto {
  mergerMentions: number;
  acquisitionMentions: number;
  dealMentions: number;
  permitMentions: number;
  sanctionMentions: number;
  emphasis: 'High' | 'Moderate' | 'Low' | string;
}

export interface StockNewsItemDto {
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  summary: string;
}

/** GET /api/markets/news-scan — Markets header ticker scan. */
export interface FinanceNewsScanDto {
  enabled: boolean;
  tickers: string[];
  fetchedAt: string;
  note: string;
  hits: FinanceNewsScanHitDto[];
}

export interface FinanceNewsScanHitDto {
  symbol: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  trustedOutlet: boolean;
  headlineCount: number;
}

export interface FinanceNewsScanTickersRequestDto {
  tickers: string;
}

/** GET /api/finance/robinhood/rising-52w-highs */
export interface Surge52WeekHighsDto {
  source: string;
  fetchedAt: string;
  returned: number;
  note: string;
  rows: Surge52WeekRowDto[];
}

/** GET /api/finance/robinhood/breakout-candidates */
export interface BreakoutCandidatesDto {
  source: string;
  fetchedAt: string;
  returned: number;
  note: string;
  rows: BreakoutCandidateRowDto[];
}

export interface BreakoutCandidateRowDto {
  symbol: string;
  shortName: string;
  regularMarketPrice: number | null;
  regularMarketChangePercent: number | null;
  percentOf52WeekHigh: number | null;
  breakoutScore: number;
  patternLabel: string;
  rationale: string;
  pctOfRecentResistance: number | null;
  volumeRatioVs20d: number | null;
  atrCompressionRatio: number | null;
  pctVsSma50: number | null;
  externalDetailUrl: string;
}

/** POST /api/markets/options-backtest — cash-secured put / covered-call wheel. */
export interface OptionsBacktestRequestDto {
  symbol: string;
  lookbackDays?: number | null;
  startingCapital?: number | null;
  /** Call strike percent above spot (0 = ATM). */
  callOtmPercent?: number | null;
  daysToExpiration?: number | null;
  riskFreeRate?: number | null;
}

export interface OptionsBacktestTradeDto {
  openDate: string;
  closeDate: string;
  action: string;
  optionType: string;
  strike: number;
  underlyingOpen: number;
  underlyingClose: number;
  premiumPerShare: number;
  pnl: number;
  outcome: string;
  equityAfter: number;
}

export interface OptionsBacktestEquityPointDto {
  date: string;
  equity: number;
}

export interface OptionsBacktestResultDto {
  strategyId: string;
  strategyName: string;
  symbol: string;
  notes: string;
  startingCapital: number;
  endingEquity: number;
  totalReturnPct: number;
  maxDrawdownPct: number;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  winRatePct: number;
  totalPremiumCollected: number;
  equityCurve: OptionsBacktestEquityPointDto[];
  trades: OptionsBacktestTradeDto[];
}

/** Markets Research → Then & now: "$X invested on date → worth now?" */
export interface InvestmentThenNowRequestDto {
  symbol: string;
  investedAmount?: number | null;
  asOfDate?: string | null;
  save?: boolean | null;
}

export interface InvestmentThenNowResultDto {
  id: number | null;
  symbol: string;
  companyName: string;
  investedAmount: number;
  asOfDate: string;
  priceAsOfDate: number;
  priceAsOfSession: string;
  shares: number;
  priceNow: number;
  priceNowSession: string;
  worthNow: number;
  gainAmount: number;
  gainPercent: number;
  detailAnswer: string;
  priceSource: string;
  computedAt: string;
  createdAt: string | null;
  updatedAt: string | null;
  saved: boolean;
}

export interface InvestmentThenNowOverlayPointDto {
  date: string;
  valuePct: number;
  valueUsd: number;
  close: number;
}

export interface InvestmentThenNowOverlaySeriesDto {
  id: number;
  symbol: string;
  companyName: string;
  investedAmount: number;
  asOfDate: string;
  priceAsOfSession: string;
  shares: number;
  colorHint: string;
  points: InvestmentThenNowOverlayPointDto[];
}

export interface InvestmentThenNowOverlayResponseDto {
  series: InvestmentThenNowOverlaySeriesDto[];
  warnings: string[];
}

export interface InvestmentThenNowOutlookRequestDto {
  scenarioIds?: number[] | null;
  horizonMonths?: 3 | 6 | 12 | null;
  force?: boolean | null;
}

export interface InvestmentThenNowOutlookScenarioBandDto {
  narrative: string;
  targetPrice: number | null;
  probabilityHint: string;
}

export interface InvestmentThenNowOutlookForwardPointDto {
  date: string;
  price: number;
}

export interface InvestmentThenNowOutlookSymbolDto {
  symbol: string;
  companyName: string;
  scenarioId: number | null;
  thesis: string;
  bull: InvestmentThenNowOutlookScenarioBandDto;
  base: InvestmentThenNowOutlookScenarioBandDto;
  bear: InvestmentThenNowOutlookScenarioBandDto;
  catalysts: string[];
  risks: string[];
  forwardBase: InvestmentThenNowOutlookForwardPointDto[];
  forwardBull: InvestmentThenNowOutlookForwardPointDto[];
  forwardBear: InvestmentThenNowOutlookForwardPointDto[];
}

export interface InvestmentThenNowOutlookDto {
  disclaimer: string;
  horizonMonths: number;
  summary: string;
  model: string;
  generatedAt: string;
  cached: boolean;
  symbols: InvestmentThenNowOutlookSymbolDto[];
}

/** GET /api/finance/robinhood/crawl-snapshot */
export interface FinanceCrawlSnapshotDto {
  fetchedAt: string;
  sourceNote: string;
  crawlHeadlineLimit: number;
  generalNews: StockNewsDto;
  financialNews: StockNewsDto;
  majorIndexes: IndexSnapshotDto[];
  watchlist: CrawlerWatchItemDto[];
  /** Present when API includes swing screeners (newer server). */
  swingStocks?: SwingStocksSectionDto;
}

export interface SwingStocksSectionDto {
  source: string;
  note: string;
  fetchedAt: string;
  swingRowsRequested: number;
  rows: SwingStockDetailDto[];
}

export interface YahooExtendedQuoteDto {
  symbol: string;
  shortName: string;
  longName: string;
  regularMarketPrice: number | null;
  regularMarketChangePercent: number | null;
  regularMarketVolume: number | null;
  averageDailyVolume3Month: number | null;
  marketCap: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  trailingPE: number | null;
  sector: string;
  industry: string;
}

export interface SectorPeerMoveDto {
  symbol: string;
  shortName: string;
  regularMarketChangePercent: number | null;
  regularMarketPrice: number | null;
  sector: string;
}

export interface SwingStockDetailDto {
  quote: YahooExtendedQuoteDto;
  news: StockNewsDto;
  performanceReport: string;
  kpiNarrative: string;
  sectorPeers: SectorPeerMoveDto[];
  warnings: string[];
  /** Heuristic chip — not analyst consensus (newer API). */
  nearTermOutlookTilt?: string;
  /** Explains the rule blend and empirical caveats (newer API). */
  nearTermOutlookNarrative?: string;
}

export type FinanceStockAlertTriggerType = 'PRICE_AT_OR_ABOVE' | 'SESSION_CHANGE_PERCENT_AT_OR_ABOVE';
export type FinanceStockAlertRepeatMode = 'ONCE' | 'REPEAT';
export type FinanceAlertDeliveryChannel = 'EMAIL' | 'SMS' | 'SYSTEM';
export type FinanceAlertDeliveryStatus = 'SENT' | 'SKIPPED' | 'FAILED';

export interface FinanceStockAlertDto {
  id: number;
  symbol: string;
  companyName: string | null;
  triggerType: FinanceStockAlertTriggerType;
  thresholdValue: number;
  repeatMode: FinanceStockAlertRepeatMode;
  cooldownMinutes: number;
  enabled: boolean;
  triggerArmed: boolean;
  lastCheckedAt: string | null;
  lastTriggeredAt: string | null;
  lastRegularMarketPrice: number | null;
  lastRegularMarketChangePercent: number | null;
  fireCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceStockAlertRequestDto {
  symbol: string;
  triggerType: FinanceStockAlertTriggerType;
  thresholdValue: number;
  repeatMode: FinanceStockAlertRepeatMode;
  cooldownMinutes: number;
  enabled: boolean;
}

export interface FinanceAlertEventDto {
  id: number;
  alertId: number | null;
  symbol: string | null;
  triggerType: FinanceStockAlertTriggerType | null;
  thresholdValue: number | null;
  observedPrice: number | null;
  observedChangePercent: number | null;
  channel: FinanceAlertDeliveryChannel;
  status: FinanceAlertDeliveryStatus;
  message: string | null;
  providerResponse: string | null;
  createdAt: string;
}

export interface FinanceAlertEvaluationDto {
  evaluatedAt: string;
  checkedAlerts: number;
  triggeredAlerts: number;
  events: FinanceAlertEventDto[];
}

export interface FinanceNotificationSettingsDto {
  id: number | null;
  emailAddress: string;
  mobileE164: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  emailProviderConfigured: boolean;
  smsProviderConfigured: boolean;
  updatedAt: string | null;
}

export interface FinanceNotificationSettingsRequestDto {
  emailAddress: string;
  mobileE164: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export interface FinanceNotificationTestResultDto {
  events: FinanceAlertEventDto[];
}

export interface IndexSnapshotDto {
  symbol: string;
  shortName: string;
  price: number | null;
  changePercent: number | null;
}

export interface YahooSimpleQuoteDto {
  symbol: string;
  shortName: string;
  regularMarketPrice: number | null;
  regularMarketChangePercent: number | null;
}

export interface CrawlerWatchItemDto {
  symbol: string;
  companyLabel: string;
  searchNote: string;
  news: StockNewsDto;
  quote: YahooSimpleQuoteDto | null;
  vsMarketSummary: string;
  analysisSummary: string;
  dataWarnings: string[];
}

export interface Surge52WeekRowDto {
  symbol: string;
  shortName: string;
  regularMarketPrice: number | null;
  regularMarketChangePercent: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekHighChangePercent: number | null;
  percentOf52WeekHigh: number;
  momentumScore: number;
  pastYearTradingDays: number;
  daysNearRolling52WeekHigh: number;
  pctPastYearNearRolling52WeekHigh: number;
  repeatedStayAtTop: boolean;
  fiftyTwoWeekGainPercent: number | null;
  pastSixMonthsTradingDays: number;
  daysNearRolling52WeekHighSixMonths: number;
  pctSixMonthsNearRolling52WeekHigh: number;
  marketCap: number | null;
  fiftyTwoWeekLow: number | null;
  averageDailyVolume3Month: number | null;
  trailingPe: number | null;
  forwardPe: number | null;
  growthOutlookLabel: string;
  growthProspectsSummary: string;
  externalDetailUrl: string;
  /** Yahoo quote exchange code when present (e.g. NMS). */
  exchangeId?: string | null;
  /** Yahoo full exchange name when present (e.g. NasdaqGS). */
  fullExchangeName?: string | null;
}

/** Parsed summary from Form 1040 PDF text (best effort; server may re-parse on each read). */
export interface Form1040ParsedSummary {
  likelyForm1040: boolean;
  parseNote?: string | null;
  parserVersion?: string | null;
  confidenceLabel?: 'HIGH' | 'MEDIUM' | 'LOW' | string | null;
  parsedAmountFieldCount?: number | null;
  parseWarnings?: string[] | null;
  fieldProvenance?: Record<string, Form1040FieldProvenance> | null;
  taxYearOnForm?: string | null;
  filingStatus?: string | null;
  wagesSalariesTips?: number | null;
  taxableInterest?: number | null;
  ordinaryDividends?: number | null;
  iraDistributionsTaxable?: number | null;
  pensionsTaxable?: number | null;
  socialSecurityTaxable?: number | null;
  totalIncome?: number | null;
  adjustedGrossIncome?: number | null;
  standardOrItemizedDeduction?: number | null;
  taxableIncome?: number | null;
  totalTax?: number | null;
  childAndOtherDependentsCredit?: number | null;
  totalTaxAfterCredits?: number | null;
  federalIncomeTaxWithheld?: number | null;
  estimatedTaxPayments?: number | null;
  totalPayments?: number | null;
  refund?: number | null;
  amountOwed?: number | null;
}

export interface Form1040FieldProvenance {
  sourcePass?: 'exact' | 'neighbor' | 'fallback' | string | null;
  matchedTokens?: string[] | null;
  confidence?: 'HIGH' | 'MEDIUM' | 'LOW' | string | null;
  note?: string | null;
}

export interface FinanceTax1040ReturnDto {
  id: number;
  taxYear: number;
  originalFilename: string;
  sizeBytes: number;
  downloadPath: string;
  summary: Form1040ParsedSummary;
  extractedTextPreview: string | null;
  extractedTextFull: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/finance/tax/desk — estimated-tax working papers under Trades. */
export type TaxDeskRiskLevel = 'REFUND_TRACK' | 'SAFE_HARBOR' | 'CATCH_UP' | 'PENALTY_RISK' | 'LIABILITY_SPIKE' | string;

export interface FinanceTaxDeskPageDto {
  taxYear: number;
  asOf: string;
  live: boolean;
  workbook: FinanceTaxDeskWorkbookDto;
  history: FinanceTaxDeskSnapshotSummaryDto[];
}

export interface FinanceTaxDeskWorkbookDto {
  taxYear: number;
  asOf: string;
  filingStatus: string;
  residentState: string;
  riskLevel: TaxDeskRiskLevel;
  riskHeadline: string;
  estimatedFederalTax: number;
  estimatedIncomeTax: number;
  estimatedNiit: number;
  projectedWithholding: number;
  estimatesPaid: number;
  totalCredits: number;
  filingDayBalance: number;
  targetRefund: number;
  recommendedAdditionalPrepay: number;
  requiredAnnualPayment: number;
  rapBasis: string;
  priorYearSafeHarbor: number;
  currentYearSafeHarbor: number;
  penaltyExposure: number;
  safeHarborCovered: boolean;
  refundTargetCovered: boolean;
  wagesProjected: number;
  externalProjected: number;
  realizedYtd: number;
  capitalLossCarryoverApplied: number;
  netTaxableGain: number;
  agi: number;
  standardDeduction: number;
  taxableIncome: number;
  childCredit: number;
  vsPriorSnapshotTaxDelta: number;
  settings: FinanceTaxDeskSettingsDto;
  incomeItems: FinanceTaxDeskIncomeItemDto[];
  payments: FinanceTaxDeskPaymentDto[];
  quarters: FinanceTaxDeskQuarterDto[];
  today: FinanceTaxDeskTodayDto;
  priorFilings: FinanceTaxDeskFilingRefDto[];
  irsSources: FinanceTaxDeskIrsSourceDto[];
  assumptions: string[];
  caveats: string[];
  cpaNarrative: string;
  /** ROBINHOOD = calendar YTD from get_realized_pnl; FIFO_TAPE = in-app unmatched-sells tape. */
  realizedYtdSource?: string;
  fifoTapeRealizedYtd?: number;
  robinhoodRealizedAccounts?: FinanceTaxDeskRhAccountRealizedDto[];
  /** Settled Predict closes for the tax year through this day. Separate from realizedYtd. */
  predictRealizedYtd?: number;
  predictCloseCount?: number;
}

export interface FinanceTaxDeskRhAccountRealizedDto {
  suffix: string;
  label: string;
  realized: number;
  closingTrades: number;
}

export interface FinanceTaxDeskSettingsDto {
  id: number | null;
  taxYear: number;
  filingStatus: string;
  residentState: string;
  shortTermLossCarryover: number;
  longTermLossCarryover: number;
  priorYearAgi: number;
  priorYearTax: number;
  childTaxCredit: number;
  targetRefund: number;
  notes: string;
}

export interface FinanceTaxDeskIncomeItemDto {
  id: number;
  kind: string;
  payer: string;
  ytdAmount: number;
  annualProjected: number;
  withholdingYtd: number;
  withholdingAnnualProjected: number;
  notes: string;
  sortOrder: number;
}

export interface FinanceTaxDeskPaymentDto {
  id: number;
  paidOn: string;
  amount: number;
  method: string;
  source: string;
  sourceRef: string;
  notes: string;
}

export interface FinanceTaxDeskQuarterDto {
  quarter: number;
  dueDate: string;
  requiredInstallment: number;
  requiredToDate: number;
  withholdingCredit: number;
  estimateCredit: number;
  paidToDate: number;
  shortfall: number;
  suggestedPayment: number;
  status: string;
}

export interface FinanceTaxDeskTodayDto {
  tradeDate: string;
  tradeCount: number;
  sellCount: number;
  realizedToday: number;
  buyNotional: number;
  sellNotional: number;
  trades: FinanceTaxDeskTradeRowDto[];
  predictRealizedToday?: number;
  predictClosesToday?: number;
}

export interface FinanceTaxDeskTradeRowDto {
  symbol: string | null;
  side: string | null;
  quantity: number | null;
  averagePrice: number | null;
  notional: number | null;
  realizedPnl: number | null;
  accountLabel: string | null;
  executedAt: string | null;
}

export interface FinanceTaxDeskFilingRefDto {
  id: number;
  taxYear: number;
  originalFilename: string;
  filingStatus: string | null;
  confidenceLabel: string | null;
  wages: number | null;
  totalTax: number | null;
  withholding: number | null;
  estimatedPayments: number | null;
  refund: number | null;
  amountOwed: number | null;
  parserUnreliable: boolean;
  note: string | null;
}

export interface FinanceTaxDeskIrsSourceDto {
  kind: string;
  title: string | null;
  date: string | null;
  amount: number | null;
  notes: string | null;
  sourceRef: string | null;
}

export interface FinanceTaxDeskSnapshotSummaryDto {
  asOf: string;
  riskLevel: TaxDeskRiskLevel;
  estimatedTax: number;
  filingBalance: number;
  penaltyExposure: number;
  realizedYtd: number;
}

/** Banking imports (CSV, QFX, QIF, QBO, Excel, PDF) scoped to the logged-in user. */
export type BankingLedgerRange = 'WEEK' | 'BIWEEK' | 'MONTH' | 'QUARTER' | 'YEAR';

export interface BankingInstitutionTypeDto {
  id: number;
  name: string;
  sortOrder: number;
}

export interface BankingInstitutionDto {
  id: number;
  name: string;
  institutionTypeId?: number | null;
  institutionTypeName?: string | null;
}

export interface BankingImportFileDto {
  id: number;
  institutionId: number;
  institutionName: string;
  fileKind: string;
  originalFilename: string;
  contentType: string | null;
  sha256Hex: string;
  sizeBytes: number;
  skippedDuplicateFile: boolean;
  rowsInserted: number;
  rowsSkippedDuplicate: number;
  parseNote: string | null;
  /** Relative path under the configured banking import root (e.g. `plaid/1/2/uuid_file.qfx`). */
  storedRelativePath?: string | null;
  createdAt: string;
}

export interface BankingTransactionDto {
  id: number;
  institutionId: number;
  institutionName: string;
  institutionTypeId?: number | null;
  institutionTypeName?: string | null;
  importFileId: number;
  txnDate: string;
  amount: number;
  description: string;
  /** CREDIT = positive amount (inflow), DEBIT = negative (outflow), ZERO = zero. */
  debitCredit: string;
  /** Label derived from uploaded file type, e.g. CSV, QFX, Excel (XLSX). */
  sourceFormat: string;
}

export interface BankingLedgerDto {
  importDirectoryConfigured: boolean;
  importDirectory: string;
  rangeLabel: string;
  institutions: BankingInstitutionDto[];
  transactions: BankingTransactionDto[];
  importFiles: BankingImportFileDto[];
}

export interface BankingImportResultDto {
  success: boolean;
  skippedDuplicateFile: boolean;
  file: BankingImportFileDto | null;
  message: string;
}

export interface BankingPlaidLinkTokenResponseDto {
  linkToken: string;
  expiration: string;
  /** True when this token opens Plaid Link in update mode for an existing Item. Do not exchange the public token. */
  updateMode?: boolean;
}

export interface BankingPlaidStatusDto {
  plaidConfigured: boolean;
  linked: boolean;
  itemIdSuffix: string;
  /** Human-readable linked accounts from Plaid (after exchange). */
  connectionSummary?: string[] | null;
  dailyBalanceSync?: boolean;
  lastBalanceDate?: string | null;
}

/** GET /api/finance/banking/plaid/opening-balances */
export interface BankingPlaidOpeningBalancesDto {
  year: number;
  months: BankingPlaidOpeningMonthDto[];
}

export interface BankingPlaidOpeningMonthDto {
  key: string;
  groups: BankingPlaidOpeningGroupDto[];
}

export interface BankingPlaidOpeningGroupDto {
  institution: string;
  total: number;
  accounts: { label: string; amount: number }[];
}

export interface BankingPlaidExchangeResponseDto {
  institutionId: number;
  institutionName: string;
  institutionRenamedFromPlaid: boolean;
  connectionSummary: string[];
  /** Banking institution ids created or updated for this Plaid Item (anchor first). */
  linkedInstitutionIds?: number[];
}

export interface BankingPlaidSyncRequestDto {
  institutionId: number;
  /** Inclusive ISO date (yyyy-MM-dd). */
  startDate: string;
  endDate: string;
  accountIds?: string[] | null;
}

export interface BankingPlaidSyncResponseDto {
  transactionsFetchedFromPlaid: number;
  ofxStatementRows: number;
  storedRelativePath: string;
  absoluteDirectoryUnderImportRoot: string;
  importResult: BankingImportResultDto;
}

/** GET /api/finance/robinhood/market-overview */
export interface MarketOverviewDto {
  source: string;
  fetchedAt: string;
  note: string;
  warnings: string[];
  summary: MarketOverviewSummaryDto;
  sections: MarketOverviewSectionDto[];
}

export interface MarketOverviewSummaryDto {
  narrative: string;
  vixLevel: number | null;
  vixChangePercentDay: number | null;
  sp500ChangePercentDay: number | null;
  nasdaqCompositeChangePercentDay: number | null;
  dowChangePercentDay: number | null;
  russell2000ChangePercentDay: number | null;
}

export interface MarketOverviewSectionDto {
  title: string;
  subtitle: string;
  rows: MarketOverviewInstrumentDto[];
}

export interface MarketOverviewInstrumentDto {
  symbol: string;
  displayName: string;
  regularMarketPrice: number | null;
  changePercentDay: number | null;
  changePercentMonthToDate: number | null;
  changePercentYearToDate: number | null;
  quoteUrl: string;
}

/** GET /api/finance/loans */
export interface FinanceLoanDto {
  id: number;
  institution: string;
  loanNature: string;
  loanNatureLabel: string;
  natureOther: string;
  dateAvailed: string | null;
  dateToCommence: string | null;
  currentBalance: number | null;
  interestRate: number | null;
  paidSoFar: number | null;
  balanceToPay: number | null;
  paymentFrequency: string;
  paymentFrequencyLabel: string;
  notes: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceLoanOptionDto {
  value: string;
  label: string;
}

export interface FinanceLoanOptionsDto {
  loanNatures: FinanceLoanOptionDto[];
  paymentFrequencies: FinanceLoanOptionDto[];
}

export interface FinanceLoanRequestDto {
  institution: string;
  loanNature: string;
  natureOther?: string;
  dateAvailed?: string | null;
  dateToCommence?: string | null;
  currentBalance?: number | null;
  interestRate?: number | null;
  paidSoFar?: number | null;
  balanceToPay?: number | null;
  paymentFrequency?: string;
  notes?: string;
}

/** GET /api/finance/investments */
export interface FinanceInvestmentDto {
  id: number;
  institution: string;
  investmentType: string;
  investmentTypeLabel: string;
  typeOther: string;
  symbol: string;
  name: string;
  dateAcquired: string | null;
  quantity: number | null;
  costBasis: number | null;
  currentValue: number | null;
  gainLoss: number | null;
  notes: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceInvestmentOptionDto {
  value: string;
  label: string;
}

export interface FinanceInvestmentOptionsDto {
  investmentTypes: FinanceInvestmentOptionDto[];
}

export interface FinanceInvestmentRequestDto {
  institution: string;
  investmentType: string;
  typeOther?: string;
  symbol?: string;
  name: string;
  dateAcquired?: string | null;
  quantity?: number | null;
  costBasis?: number | null;
  currentValue?: number | null;
  notes?: string;
}

/** GET /api/finance/credit-cards */
export interface FinanceCreditCardDto {
  id: number;
  institution: string;
  cardName: string;
  lastFour: string;
  creditLimit: number | null;
  currentBalance: number | null;
  apr: number | null;
  statementBalance: number | null;
  statementDate: string | null;
  paymentDueDate: string | null;
  bankingInstitutionId: number | null;
  bankingInstitutionName: string;
  utilizationPct: number | null;
  availableCredit: number | null;
  healthLabel: string;
  notes: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceCreditCardSummaryDto {
  cardCount: number;
  totalCreditLimit: number | null;
  totalCurrentBalance: number | null;
  overallUtilizationPct: number | null;
  healthLabel: string;
}

export interface FinanceCreditCardBankingInstitutionOptionDto {
  id: number;
  name: string;
  institutionTypeName: string;
}

export interface FinanceCreditCardOptionsDto {
  bankingInstitutions: FinanceCreditCardBankingInstitutionOptionDto[];
}

export interface FinanceCreditCardRequestDto {
  institution: string;
  cardName: string;
  lastFour?: string;
  creditLimit?: number | null;
  currentBalance?: number | null;
  apr?: number | null;
  statementBalance?: number | null;
  statementDate?: string | null;
  paymentDueDate?: string | null;
  bankingInstitutionId?: number | null;
  notes?: string;
}

export interface FinanceCreditCardStatementDto {
  id: number;
  creditCardId: number;
  statementDate: string;
  statementBalance: number | null;
  minimumPayment: number | null;
  paymentDueDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceCreditCardStatementRequestDto {
  statementDate: string;
  statementBalance?: number | null;
  minimumPayment?: number | null;
  paymentDueDate?: string | null;
  notes?: string;
}

/** GET /api/finance/credit/agentic/status */
export interface RobinhoodAgenticBankingStatusDto {
  featureEnabled: boolean;
  serviceConfigured: boolean;
  connected: boolean;
  cardLastFour: string;
  cardStatus: string;
  activationStatus: string;
  monthlyLimitUsd: number | null;
  totalSpendUsd: number | null;
  availableBalanceUsd: number | null;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastSyncStatus: string;
  lastSyncMessage: string;
  transactionCount: number;
}

/** POST /api/finance/credit/agentic/sync */
export interface RobinhoodAgenticBankingSyncResultDto {
  ok: boolean;
  syncedAt: string | null;
  cardLastFour: string;
  cardStatus: string;
  activationStatus: string;
  monthlyLimitUsd: number | null;
  totalSpendUsd: number | null;
  availableBalanceUsd: number | null;
  transactionCount: number;
  message: string;
}

/** GET /api/finance/credit/agentic/transactions */
export interface RobinhoodAgenticBankingTransactionDto {
  externalId: string;
  merchantName: string;
  description: string;
  amountUsd: number | null;
  transactionStatus: string;
  transactionAt: string | null;
}

export interface RobinhoodAgenticBankingTransactionsDto {
  transactions: RobinhoodAgenticBankingTransactionDto[];
}

/** GET /api/finance/insurance-policies */
export interface FinanceInsurancePolicyDto {
  id: number;
  carrier: string;
  policyType: string;
  policyTypeLabel: string;
  typeOther: string;
  policyNumber: string;
  coverageDescription: string;
  premiumAmount: number | null;
  premiumFrequency: string;
  premiumFrequencyLabel: string;
  annualizedPremium: number | null;
  coverageStartDate: string | null;
  coverageEndDate: string | null;
  renewalReminderDays: number;
  daysUntilRenewal: number | null;
  renewalStatus: string;
  renewalStatusLabel: string;
  notes: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceInsuranceSummaryDto {
  policyCount: number;
  dueSoonCount: number;
  expiredCount: number;
  totalAnnualPremium: number | null;
}

export interface FinanceInsuranceOptionDto {
  value: string;
  label: string;
}

export interface FinanceInsuranceOptionsDto {
  policyTypes: FinanceInsuranceOptionDto[];
  premiumFrequencies: FinanceInsuranceOptionDto[];
}

export interface FinanceInsurancePolicyRequestDto {
  carrier: string;
  policyType: string;
  typeOther?: string;
  policyNumber?: string;
  coverageDescription: string;
  premiumAmount?: number | null;
  premiumFrequency?: string;
  coverageStartDate?: string | null;
  coverageEndDate?: string | null;
  renewalReminderDays?: number | null;
  notes?: string;
}

/** GET /api/finance/entry-documents */
export type FinanceEntryEntityType =
  | 'INVESTMENT'
  | 'LOAN'
  | 'CREDIT_CARD'
  | 'INSURANCE'
  | 'CREDIT_STANDING';

/** GET/PUT /api/finance/credit-standing — bureau score + AnnualCreditReport tracking. */
export interface FinanceCreditStandingDto {
  id: number | null;
  score: number | null;
  bureau: string;
  reportedAsOf: string | null;
  notes: string;
  annualReportPulledAt: string | null;
  documentCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface FinanceCreditStandingRequestDto {
  score?: number | null;
  bureau?: string | null;
  reportedAsOf?: string | null;
  notes?: string | null;
  annualReportPulledAt?: string | null;
}

export interface FinanceEntryDocumentDto {
  id: number;
  entityType: string;
  entityId: number;
  originalFilename: string;
  displayName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
}

/** Markets → Research → Watch (company research / earnings). */
export type CompanyResearchDecisionStatus =
  | 'WATCHING'
  | 'CONSIDERING'
  | 'BOUGHT'
  | 'PASSED'
  | 'REVISIT';

export interface CompanyEarningsEventDto {
  reportDate: string;
  symbol: string;
  companyName: string;
  marketCap: string;
  marketCapValue: number | null;
  fiscalQuarterEnding: string;
  epsForecast: string;
  lastYearEps: string;
  lastYearReportDate: string;
  timing: string;
  onWatchlist: boolean;
  decisionStatus: string | null;
}

export interface CompanyEarningsCalendarDto {
  from: string;
  to: string;
  dayCount: number;
  events: CompanyEarningsEventDto[];
  source: string;
  /** True when some days were served from an incomplete server buffer. */
  partial?: boolean;
}

export interface CompanyResearchCardDto {
  id: number;
  symbol: string;
  companyName: string;
  decisionStatus: CompanyResearchDecisionStatus | string;
  tags: string[];
  thesis: string;
  nextEarningsDate: string | null;
  nextEarningsTiming: string | null;
  lastViewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  noteCount: number;
}

export interface CompanyResearchListDto {
  cards: CompanyResearchCardDto[];
  total: number;
}

export interface CompanyResearchUpsertRequestDto {
  symbol: string;
  companyName?: string | null;
  decisionStatus?: CompanyResearchDecisionStatus | string | null;
  tags?: string[] | null;
  thesis?: string | null;
}

export interface CompanyResearchUpdateRequestDto {
  companyName?: string | null;
  decisionStatus?: CompanyResearchDecisionStatus | string | null;
  tags?: string[] | null;
  thesis?: string | null;
}

export interface CompanyResearchNoteDto {
  id: number;
  researchId: number;
  symbol: string;
  noteText: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CompanyResearchNoteRequestDto {
  noteText: string;
  tags?: string[] | null;
}

export interface CompanyEarningsHistoryRowDto {
  fiscalQuarterEnd: string;
  dateReported: string;
  eps: string;
  consensusForecast: string;
  percentageSurprise: string;
}

export interface CompanyQuoteSnapshotDto {
  symbol: string;
  companyName: string;
  lastSalePrice: string;
  netChange: string;
  percentageChange: string;
  deltaIndicator: string;
  exchange: string;
  marketStatus: string;
  fiftyTwoWeekRange: string;
  upcomingEarningsMessage: string | null;
}

export interface CompanyResearchFundamentalsDto {
  source: string;
  name: string | null;
  description: string | null;
  sector: string | null;
  industry: string | null;
  marketCap: string | null;
  peRatio: string | null;
  forwardPe: string | null;
  pegRatio: string | null;
  eps: string | null;
  profitMargin: string | null;
  operatingMargin: string | null;
  roe: string | null;
  revenueTtm: string | null;
  bookValue: string | null;
  dividendYield: string | null;
  beta: string | null;
  week52High: string | null;
  week52Low: string | null;
  analystTarget: string | null;
  shortRatio: string | null;
  shortPercentFloat: string | null;
  shortPercentOutstanding: string | null;
  percentInsiders: string | null;
  percentInstitutions: string | null;
  sharesOutstanding: string | null;
  sharesFloat: string | null;
  coverageNote: string | null;
}

export interface CompanyResearchDetailDto {
  card: CompanyResearchCardDto;
  quote: CompanyQuoteSnapshotDto | null;
  earningsHistory: CompanyEarningsHistoryRowDto[];
  news: StockNewsDto | null;
  yahooNews?: StockNewsDto | null;
  notes: CompanyResearchNoteDto[];
  fundamentals?: CompanyResearchFundamentalsDto | null;
}

/** Markets Research → Financials: one reported quarter. */
export interface CompanyFinancialsQuarterDto {
  fiscalDateEnding: string;
  revenue: number | null;
  netIncome: number | null;
  grossProfit: number | null;
  operatingIncome: number | null;
  netMarginPct: number | null;
  epsActual: number | null;
  epsEstimate: number | null;
  epsSurprisePct: number | null;
}

/** Rule-based read of the trailing trend — not an analyst consensus forecast. */
export interface CompanyFinancialsTrendDto {
  verdict: string;
  score: number | null;
  revenueTrend: string | null;
  marginTrend: string | null;
  epsTrend: string | null;
  narrative: string | null;
  warnings: string[];
}

export interface CompanyFinancialsResponseDto {
  symbol: string;
  companyName: string | null;
  /** Oldest -> newest, up to 12 quarters (~3 years). */
  quarters: CompanyFinancialsQuarterDto[];
  trend: CompanyFinancialsTrendDto;
  source: string;
  cachedAt: string;
}

export interface SymbolSearchMatchDto {
  symbol: string;
  name: string;
  region: string;
  type: string;
}

export interface SymbolSearchResponseDto {
  query: string;
  matches: SymbolSearchMatchDto[];
  autoSelected: boolean;
}

export interface CompanyFinancialsSearchHistoryItemDto {
  id: number;
  symbol: string;
  companyName: string | null;
  searchedAt: string;
}

/** Markets Analytics → Trading Journal */
export interface TradingJournalEntrySummaryDto {
  id: number;
  snapshotDate: string;
  title: string;
  bodyPreview: string;
  tags: string[];
  processGrade: number | null;
  riskGrade: number | null;
  linkedSummaryNote: boolean;
  hasScheduledClose: boolean;
  closeCombinedTotal: number | null;
  closeCombinedChange: number | null;
  closePulledAt: string | null;
  updatedAt: string;
  refCount: number;
  attachmentCount: number;
}

export interface TradingJournalCalendarDayDto {
  snapshotDate: string;
  changeFromPrevious: number;
  hasPreviousScheduledSnapshot: boolean;
}

export interface TradingJournalListDto {
  year: number;
  month: number | null;
  q: string;
  entries: TradingJournalEntrySummaryDto[];
  journalDates: string[];
  calendarDays: TradingJournalCalendarDayDto[];
}

export interface TradingJournalRefDto {
  id: number;
  kind: 'SYMBOL' | 'URL' | 'NOTE' | string;
  symbol: string | null;
  url: string | null;
  label: string;
  createdAt: string;
}

export interface TradingJournalAttachmentDto {
  id: number;
  originalFilename: string;
  contentType: string | null;
  sizeBytes: number | null;
  downloadPath: string;
  createdAt: string;
  /** Capture/taken time when known; falls back to createdAt from API. */
  capturedAt: string | null;
}

export interface TradingJournalEntryDto {
  id: number;
  snapshotDate: string;
  title: string;
  bodyMarkdown: string;
  tags: string[];
  processGrade: number | null;
  riskGrade: number | null;
  linkedSummaryNote: boolean;
  hasScheduledClose: boolean;
  closeCombinedTotal: number | null;
  closeCombinedChange: number | null;
  closePulledAt: string | null;
  createdAt: string;
  updatedAt: string;
  refs: TradingJournalRefDto[];
  attachments: TradingJournalAttachmentDto[];
}

export interface TradingJournalAccountHoldingsDto {
  accountSuffix: string;
  label: string;
  holdings: RobinhoodRhHoldingDto[];
}

export interface TradingJournalDayDetailDto {
  snapshotDate: string;
  entry: TradingJournalEntryDto | null;
  wrap: RobinhoodRhDailyTrackerDayDto | null;
  aiDraftAvailable: boolean;
  holdings: TradingJournalAccountHoldingsDto[];
}

export interface TradingJournalUpdateRequestDto {
  title?: string | null;
  bodyMarkdown?: string | null;
  tags?: string[] | null;
  processGrade?: number | null;
  riskGrade?: number | null;
}

export interface TradingJournalRefRequestDto {
  kind: 'SYMBOL' | 'URL' | 'NOTE' | string;
  symbol?: string | null;
  url?: string | null;
  label?: string | null;
}

export interface TradingJournalAiDraftDto {
  draftMarkdown: string;
  generated: boolean;
}

/** Markets → AI Token Factory (AI infrastructure supply-chain map). */
export interface AiTokenFactoryDashboardDto {
  title: string;
  fetchedAt: string;
  note: string;
  pulseNarrative: string;
  avgDayChangePercent: number | null;
  avgYtdChangePercent: number | null;
  publicTickerCount: number;
  privateNameCount: number;
  warnings: string[];
  layers: AiTokenFactoryLayerDto[];
}

export interface AiTokenFactoryLayerDto {
  id: string;
  title: string;
  subtitle: string;
  economicsTag: string;
  layerAvgDayPercent: number | null;
  layerAvgYtdPercent: number | null;
  companies: AiTokenFactoryCompanyDto[];
}

export interface AiTokenFactoryCompanyDto {
  name: string;
  symbol: string | null;
  publicTicker: boolean;
  coveredOnWatchImage: boolean;
  role: string;
  economicsNote: string;
  price: number | null;
  changePercentDay: number | null;
  changePercentMonthToDate: number | null;
  changePercentYearToDate: number | null;
  percentOf52WeekRange: number | null;
  pulseScore: number | null;
  pulseLabel: string;
  quoteUrl: string | null;
  companyResearchUrl: string | null;
  flags: string[];
}

export interface AiTokenFactoryWatchRequestDto {
  symbols: string[];
  thesisTag?: string | null;
}

export interface AiTokenFactoryWatchResultDto {
  addedOrUpdated: number;
  symbols: string[];
}

/** Finviz Elite CSV export table (Markets → Finviz Elite). */
export interface FinvizEliteStatusDto {
  enabled: boolean;
  configured: boolean;
  universeEnabled: boolean;
  note: string;
}

export interface FinvizElitePresetDto {
  id: string;
  label: string;
  category: string;
  description: string;
  signal: string | null;
  filters: string | null;
  view: string | null;
}

export interface FinvizEliteTableDto {
  sourceLabel: string;
  columns: string[];
  rows: Record<string, string>[];
  fetchedAt: string;
  fromCache: boolean;
  note: string | null;
}

export interface FinvizEliteWatchRequestDto {
  symbols: string[];
  thesisTag?: string | null;
}

export interface FinvizEliteWatchResultDto {
  addedOrUpdated: number;
  symbols: string[];
}

/** GET /api/finance/robinhood/cash-io */
export interface RobinhoodCashIoAccountDto {
  suffix: string;
  label: string;
  role: string;
}

export interface RobinhoodCashIoEntryDto {
  id: number;
  accountSuffix: string;
  accountLabel: string;
  activityDate: string;
  direction: 'IN' | 'OUT' | string;
  amount: number;
  note: string | null;
  /** Other side of the move: source of an input, destination of an output. */
  counterparty: string | null;
  /** Account the money left (your account for an output, the counterparty for an input). */
  origin: string | null;
  /** Account the money arrived in (the counterparty for an output, your account for an input). */
  receiver: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RobinhoodCashIoRequestDto {
  accountSuffix: string;
  activityDate: string;
  direction: 'IN' | 'OUT';
  amount: number;
  note?: string | null;
  counterparty?: string | null;
}

export interface RobinhoodCashIoImportRequestDto {
  csv: string;
  /** Blank or "ALL" imports every account named in the file. */
  accountSuffix: string;
  periodFrom?: string | null;
  periodTo?: string | null;
}

export interface RobinhoodCashIoImportRowDto {
  date: string;
  requestedDate: string;
  completedDate: string;
  accountSuffix: string;
  accountLabel: string;
  direction: 'IN' | 'OUT' | string;
  amount: number;
  counterparty: string | null;
  note: string | null;
  status: 'NEW' | 'DUPLICATE' | 'REMOVE' | string;
}

export interface RobinhoodCashIoImportSkippedDto {
  source: string;
  reason: string;
}

export interface RobinhoodCashIoImportDto {
  format: 'ACTIVITY' | 'TRANSFERS' | string;
  accountSuffix: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  rows: RobinhoodCashIoImportRowDto[];
  /** Entries from an earlier import whose transfer has since failed, been rejected or expired. */
  removals: RobinhoodCashIoImportRowDto[];
  skipped: RobinhoodCashIoImportSkippedDto[];
  newCount: number;
  duplicateCount: number;
  removeCount: number;
  ignoredCount: number;
  imported: number;
  removed: number;
}

export interface RobinhoodCashIoLedgerDto {
  year: number;
  month: number | null;
  accountSuffix: string | null;
  fromDate: string;
  toDate: string;
  totalIn: number;
  totalOut: number;
  net: number;
  entries: RobinhoodCashIoEntryDto[];
}

/** GET /api/finance/robinhood/cash-io/external-flow */
export interface RobinhoodCashIoExternalFlowDto {
  year: number;
  month: number | null;
  accountSuffix: string | null;
  /** Sent to banks and outside accounts. */
  takenOut: number;
  /** Received from banks and outside accounts. */
  putIn: number;
  /** takenOut minus putIn; negative when more came in than went out. */
  netTakenOut: number;
  /** Moved between your own accounts; not counted in the figures above. */
  ownAccountTransfers: number;
  takenOutCount: number;
  unrecordedDestinationCount: number;
  destinations: { name: string; amount: number; count: number }[];
}

/** One ledger entry sorted for a retirement account. */
export interface RobinhoodRothContributionEntryDto {
  id: number;
  activityDate: string;
  /** CONTRIBUTION, ROBINHOOD_MATCH, TRANSFER_OUT or WITHDRAWAL. */
  kind: 'CONTRIBUTION' | 'ROBINHOOD_MATCH' | 'TRANSFER_OUT' | 'WITHDRAWAL' | string;
  direction: 'IN' | 'OUT' | string;
  amount: number;
  counterparty: string | null;
  note: string | null;
  /** True for a contribution that came from another of your Robinhood accounts. */
  fromOwnAccount: boolean;
}

/** GET /api/finance/robinhood/cash-io/contributions */
export interface RobinhoodRothContributionsDto {
  year: number;
  accountSuffix: string;
  accountLabel: string;
  /** What you may contribute for the year: standard limit plus catch-up (no income phase-out). */
  annualLimit: number;
  standardLimit: number;
  /** Extra allowed at age 50+ by the end of the year; 0 when younger or no birth date is on file. */
  catchUpLimit: number;
  /** Age on December 31 of the year, or null when no birth date is on file. */
  ageAtYearEnd: number | null;
  /** Everything you put in, from banks or from your other Robinhood accounts. Counts toward the limit. */
  contributions: number;
  contributionsFromOwnAccounts: number;
  contributionsFromOutside: number;
  /** What Robinhood added on top (its IRA match). Not counted toward the limit. */
  robinhoodMatch: number;
  remainingRoom: number;
  overLimit: number;
  transfersOut: number;
  withdrawals: number;
  netAdded: number;
  entries: RobinhoodRothContributionEntryDto[];
}

export interface RobinhoodCashIoCalendarDayDto {
  date: string;
  totalIn: number;
  totalOut: number;
  net: number;
  entryCount: number;
}

export interface RobinhoodCashIoCalendarDto {
  year: number;
  month: number | null;
  accountSuffix: string | null;
  totalIn: number;
  totalOut: number;
  net: number;
  days: RobinhoodCashIoCalendarDayDto[];
}

/** GET /api/finance/robinhood/cash-io/ytd */
export interface RobinhoodCashIoYtdEventDto {
  date: string;
  kind: 'START' | 'INPUT' | 'OUTPUT' | 'CREDIT' | 'DEBIT' | string;
  amount: number;
  note: string | null;
  runningAdjusted: number;
}

export interface RobinhoodCashIoYtdPointDto {
  date: string;
  adjustedValue: number;
}

export interface RobinhoodCashIoYtdDto {
  accountSuffix: string;
  accountLabel: string;
  startDate: string;
  startAtLabel: string;
  startingCash: number;
  totalInputs: number;
  totalOutputs: number;
  netIo: number;
  totalCredits: number;
  totalDebits: number;
  adjustedValue: number;
  liveValue: number | null;
  liveDate: string | null;
  events: RobinhoodCashIoYtdEventDto[];
  adjustedSeries: RobinhoodCashIoYtdPointDto[];
}

/** GET /api/finance/robinhood/cash-io/daily */
export interface RobinhoodCashIoLiveAccountDto {
  suffix: string;
  label: string;
  value: number;
}

export interface RobinhoodCashIoDailyDto {
  asOfDate: string;
  dayInputs: number;
  dayOutputs: number;
  dayCredits: number;
  dayDebits: number;
  ytdInputs: number;
  ytdOutputs: number;
  ytdCredits: number;
  ytdDebits: number;
  adjustedNow: number;
  liveValue: number | null;
  liveAccounts: RobinhoodCashIoLiveAccountDto[];
  capturedAt: string;
}

export interface RobinhoodCashIoDailyHistoryDto {
  accountSuffix: string;
  accountLabel: string;
  year: number;
  days: RobinhoodCashIoDailyDto[];
}

/** GET /api/finance/robinhood/selective-trades */
export interface RobinhoodSelectiveTradeEntryDto {
  id: number;
  activityDate: string;
  symbol: string | null;
  outcome: 'WORKED' | 'DIDNT' | 'MIXED' | string;
  note: string | null;
  accountSuffix: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RobinhoodSelectiveTradeRequestDto {
  activityDate: string;
  symbol?: string | null;
  outcome: 'WORKED' | 'DIDNT' | 'MIXED';
  note?: string | null;
  accountSuffix?: string | null;
}

export interface RobinhoodSelectiveTradeStatsDto {
  total: number;
  worked: number;
  didnt: number;
  mixed: number;
  successRate: number | null;
  distinctDays: number;
  avgPerActiveDay: number;
  avgPerMonthInPeriod: number;
}

export interface RobinhoodSelectiveTradeLedgerDto {
  year: number;
  month: number | null;
  fromDate: string;
  toDate: string;
  stats: RobinhoodSelectiveTradeStatsDto;
  entries: RobinhoodSelectiveTradeEntryDto[];
}

export interface RobinhoodSelectiveTradeCalendarDayDto {
  date: string;
  entryCount: number;
  worked: number;
  didnt: number;
  mixed: number;
}

export interface RobinhoodSelectiveTradeCalendarDto {
  year: number;
  month: number | null;
  stats: RobinhoodSelectiveTradeStatsDto;
  days: RobinhoodSelectiveTradeCalendarDayDto[];
}

export interface RobinhoodSelectiveTradeAiInsightDto {
  periodLabel: string;
  model: string;
  summary: string;
  trends: string[];
  frequencyNotes: string[];
  improvements: string[];
  nextActions: string[];
  stats: RobinhoodSelectiveTradeStatsDto;
}

/** GET /api/finance/robinhood/trade-interests */
export interface RobinhoodTradeInterestDto {
  id: number;
  instrumentKind: 'STOCK' | 'OPTION' | string;
  symbol: string;
  plannedAt: string;
  underlyingPrice: number;
  contractTargetPrice: number | null;
  expiryDate: string | null;
  note: string | null;
  status: 'OPEN' | 'TAKEN' | 'PASSED' | 'EXPIRED' | string;
  createdAt: string;
  updatedAt: string;
}

export interface RobinhoodTradeInterestRequestDto {
  instrumentKind: 'STOCK' | 'OPTION';
  symbol: string;
  plannedAt: string;
  underlyingPrice: number;
  contractTargetPrice?: number | null;
  expiryDate?: string | null;
  note?: string | null;
  status?: 'OPEN' | 'TAKEN' | 'PASSED' | 'EXPIRED' | string | null;
}

/** GET /api/finance/robinhood/ytd-check */
export interface RobinhoodYtdCheckDto {
  accountSuffix: string;
  accountLabel: string;
  year: number;
  asOf: string;
  fetchedAt: string;
  live: boolean;
  source: string;
  accountValue: number | null;
  equityValue: number | null;
  cash: number | null;
  buyingPower: number | null;
  realizedYtd: number | null;
  realizedEquity: number | null;
  realizedOption: number | null;
  realizedCrypto: number | null;
  realizedCalendarDay: number | null;
  realizedAppDay: number | null;
  appDayTrades: number;
  openUnrealized: number | null;
  impliedYtdTotal: number | null;
  note: string;
  positions: RobinhoodYtdCheckPositionDto[];
  recentCloses: RobinhoodYtdCheckCloseDto[];
  warnings: string[];
}

export interface RobinhoodYtdCheckPositionDto {
  symbol: string;
  quantity: number | null;
  averageBuyPrice: number | null;
  cost: number | null;
  unrealized: number | null;
}

export interface RobinhoodYtdCheckCloseDto {
  timestamp: string | null;
  symbol: string;
  side: string | null;
  quantity: string | null;
  price: number | null;
  realized: number | null;
}

/** One account's (or the combined) figures for one quarter. Null means not known, not zero. */
export interface RobinhoodStatementDto {
  suffix: string;
  label: string;
  openingDate: string | null;
  closingDate: string | null;
  openingValue: number | null;
  closingValue: number | null;
  deposits: number;
  withdrawals: number;
  transfersIn: number;
  transfersOut: number;
  realized: number | null;
  income: number;
  marketChange: number | null;
  unrealizedOther: number | null;
  returnPct: number | null;
  openingCash: number | null;
  closingCash: number | null;
  tradingCash: number | null;
}

export interface RobinhoodQuarterDto {
  key: string;
  label: string;
  start: string;
  end: string;
  partial: boolean;
  combined: RobinhoodStatementDto;
  accounts: RobinhoodStatementDto[];
}

/** GET /api/finance/robinhood/quarterly-statements */
export interface RobinhoodQuarterlyStatementsDto {
  year: number;
  accounts: RobinhoodRhPeriodAccountColumnDto[];
  quarters: RobinhoodQuarterDto[];
  notes: string[];
}

/** One holding's share of the maintenance requirement (value × ratio). */
export interface RobinhoodMarginPositionLineDto {
  symbol: string;
  kind: 'STOCK' | 'OPTION' | string;
  quantity: number | null;
  price: number | null;
  value: number;
  ratioPercent: number;
  ratioIsDefault: boolean;
  requirement: number;
}

/** The margin picture at one capture, with the per-holding breakdown behind the requirement. */
export interface RobinhoodMarginHistoryPointDto {
  capturedAt: string;
  snapshotDate: string;
  captureKind: string;
  portfolioValue: number;
  equityValue: number;
  marginUsed: number;
  maintenanceRequirement: number;
  bufferAmount: number;
  bufferPercent: number;
  riskStatus: string;
  riskLabel: string;
  lines: RobinhoodMarginPositionLineDto[];
}

export interface RobinhoodMarginRatioDto {
  symbol: string;
  ratioPercent: number;
  source: string;
  note: string | null;
  updatedAt: string;
}

/** Figures typed in from robinhood.com/margin/status. */
export interface RobinhoodMarginReadingDto {
  id: number;
  readAt: string;
  portfolioValue: number | null;
  maintenanceRequirement: number | null;
  bufferAmount: number | null;
  bufferPercent: number | null;
  marginUsed: number | null;
  marginAvailable: number | null;
  /** Predictions balance from the same page; can be negative. */
  predictionsValue: number | null;
  /** Buying power as Robinhood shows it (about four times the excess equity). */
  buyingPower: number | null;
  /** Options, futures and crypto buying power (the excess equity itself). */
  cashBuyingPower: number | null;
  /** Cash balance; negative when money is borrowed. */
  cashBalance: number | null;
  /** Total margin / total market value: equity plus margin used. */
  totalMarketValue: number | null;
  note: string | null;
}

export interface RobinhoodMarginReadingSaveRequestDto {
  readAt?: string | null;
  portfolioValue: number | null;
  maintenanceRequirement: number | null;
  bufferAmount: number | null;
  bufferPercent: number | null;
  marginUsed: number | null;
  marginAvailable: number | null;
  predictionsValue?: number | null;
  buyingPower?: number | null;
  cashBuyingPower?: number | null;
  cashBalance?: number | null;
  totalMarketValue?: number | null;
  note?: string | null;
}

/** GET /api/finance/robinhood/margin-watch/history */
export interface RobinhoodMarginHistoryDto {
  year: number;
  accountLabel: string;
  defaultStockRatioPercent: number;
  defaultOptionRatioPercent: number;
  ratios: RobinhoodMarginRatioDto[];
  readings: RobinhoodMarginReadingDto[];
  /** Oldest first. */
  points: RobinhoodMarginHistoryPointDto[];
  notes: string[];
  /** Oldest first: equity, margin used and Predictions against the total market value, one row per day. */
  utilization: RobinhoodMarginUtilizationDayDto[];
}

/** One day of how the total market value splits, as robinhood.com/margin/status lists it. */
export interface RobinhoodMarginUtilizationDayDto {
  date: string;
  capturedAt: string;
  totalMarketValue: number;
  equity: number;
  /** Zero or negative; null when no reading anchors it. */
  predictions: number | null;
  marginUsed: number;
  equityPercent: number;
  marginPercent: number;
  /** Share of the total, without a sign. */
  predictionsPercent: number | null;
  /** ROBINHOOD when a typed-in reading sits within hours of the capture; otherwise ESTIMATED. */
  source: 'ROBINHOOD' | 'ESTIMATED';
}

/** Realized profit or loss that closed in one week or month for one account. */
export interface RobinhoodWeeklyAccountPnlDto {
  accountSuffix: string;
  stocks: number;
  options: number;
  /** Realized prediction-market contracts closed in the period. */
  predictions: number;
  /** How much the paper gain or loss on open positions moved; null when there is no earlier close to compare. */
  openChange: number | null;
}

/** A week (start is its Monday) or month (start is its first day) of realized trades beside market moves. */
export interface RobinhoodWeeklyPeriodDto {
  start: string;
  /** Percent moves; null when the market did not trade. */
  spx: number | null;
  ndx: number | null;
  smh: number | null;
  /** True while the week or month is still running. */
  partial: boolean;
  accounts: RobinhoodWeeklyAccountPnlDto[];
}

export interface RobinhoodWeeklyProgressDto {
  available: boolean;
  year: number;
  warnings: string[];
  weeks: RobinhoodWeeklyPeriodDto[];
  months: RobinhoodWeeklyPeriodDto[];
}

/** US SEC filings — Research tab. */
export interface SecFilingWatchSymbolDto {
  symbol: string;
  name: string;
  status: string;
}

export interface SecFilingDto {
  filingId: string;
  symbol: string;
  formType: string;
  description: string;
  dateFiled: string;
  hasContent: boolean;
  cik: string;
  accessionNumber: string;
  edgarUrl: string;
}

export interface SecFilingsRecentDto {
  available: boolean;
  watched: SecFilingWatchSymbolDto[];
  filings: SecFilingDto[];
  warnings: string[];
}

export interface SecFilingsSymbolDto {
  available: boolean;
  symbol: string;
  filings: SecFilingDto[];
  next: string | null;
  warnings: string[];
}

export interface SecFilingImpactEventDto {
  filingId: string;
  dateFiled: string;
  formType: string;
  ret1d: number | null;
  ret5d: number | null;
  ret20d: number | null;
  edgarUrl: string;
}

export interface SecFilingImpactReviewDto {
  available: boolean;
  symbol: string;
  formType: string;
  sampleSize: number;
  avg1d: number | null;
  avg5d: number | null;
  avg20d: number | null;
  winRate1d: number | null;
  winRate5d: number | null;
  winRate20d: number | null;
  summary: string | null;
  events: SecFilingImpactEventDto[];
  warnings: string[];
}

/** GET /api/finance/robinhood/holdings-snapshots */
export interface RobinhoodRhPeriodHoldingsReportDto {
  year: number;
  firstSnapshotDate: string | null;
  note: string;
  yearStart: RobinhoodRhPeriodHoldingPeriodDto | null;
  months: RobinhoodRhPeriodHoldingPeriodDto[];
}

export interface RobinhoodRhPeriodHoldingPeriodDto {
  periodKind: 'MONTH' | 'YEAR' | string;
  periodStart: string;
  title: string;
  sourceNote: string;
  combinedValue: number;
  combinedCash: number;
  holdingCount: number;
  available: boolean;
  accounts: RobinhoodRhPeriodHoldingAccountDto[];
}

export interface RobinhoodRhPeriodHoldingAccountDto {
  accountSuffix: string;
  label: string;
  accountKind: string;
  sourceDate: string;
  openingBasis: string;
  sourceNote: string;
  totalAccountValue: number;
  cashBalance: number;
  equityMarketValue: number;
  holdingsMarketValue: number;
  holdings: RobinhoodRhPeriodHoldingDto[];
}

export interface RobinhoodRhPeriodHoldingDto {
  name: string;
  detail: string | null;
  symbol: string;
  positionType: string | null;
  quantity: number | null;
  averageBuyPrice: number | null;
  currentUnitPrice: number | null;
  marketValue: number | null;
  costBasis: number | null;
  unrealizedPnL: number | null;
}

export type PersonalAccountSide = 'RECEIVABLE' | 'PAYABLE';

export interface MarketsPersonalAccountWriteDto {
  side: PersonalAccountSide;
  kind: string;
  name: string;
  institution: string;
  last4: string;
  notes: string;
}

export interface MarketsPersonalMonthWriteDto {
  balance: number | null;
  asOf: string | null;
  contents: string;
  payBy: string | null;
}

export interface MarketsPersonalCaptureDto {
  asOf: string;
  balance: number | null;
  contents: string;
  hasScreenshot: boolean;
  screenshotFilename: string | null;
  payBy: string | null;
}

export interface MarketsPersonalAccountCardDto {
  id: number;
  side: PersonalAccountSide;
  kind: string;
  name: string;
  institution: string;
  last4: string;
  notes: string;
  balance: number | null;
  priorBalance: number | null;
  change: number | null;
  asOf: string | null;
  contents: string;
  hasScreenshot: boolean;
  screenshotFilename: string | null;
  payBy: string | null;
  history: MarketsPersonalCaptureDto[];
}

export interface MarketsPersonalMonthPageDto {
  year: number;
  month: number;
  receivablesTotal: number;
  payablesTotal: number;
  netPicture: number;
  priorNetPicture: number | null;
  netChange: number | null;
  receivablesUpdated: number;
  receivablesCount: number;
  payablesUpdated: number;
  payablesCount: number;
  receivables: MarketsPersonalAccountCardDto[];
  payables: MarketsPersonalAccountCardDto[];
  report: string;
}
