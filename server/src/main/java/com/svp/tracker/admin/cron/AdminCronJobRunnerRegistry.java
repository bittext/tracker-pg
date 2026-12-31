package com.svp.tracker.admin.cron;

import com.svp.tracker.config.RobinhoodAgenticAutoTradeProperties;
import com.svp.tracker.config.RobinhoodAgenticProperties;
import com.svp.tracker.config.RobinhoodRhCryptoAutoTradeProperties;
import com.svp.tracker.config.RobinhoodRhCryptoTrackerProperties;
import com.svp.tracker.config.RobinhoodRhDailyTrackerProperties;
import com.svp.tracker.finance.predicts.service.PredictsBaselineService;
import com.svp.tracker.finance.predicts.service.PredictsService;
import com.svp.tracker.finance.predicts.service.RedditIngestService;
import com.svp.tracker.finance.predicts.service.StockTwitsIngestService;
import com.svp.tracker.finance.service.BankingPlaidService;
import com.svp.tracker.finance.service.FinanceAlertEvaluationService;
import com.svp.tracker.finance.service.RobinhoodAgenticAutoTradeScheduler;
import com.svp.tracker.finance.service.RobinhoodAgenticSyncScheduler;
import com.svp.tracker.finance.service.RobinhoodRhCryptoAutoTradeScheduler;
import com.svp.tracker.finance.service.RobinhoodRhCryptoSnapshotScheduler;
import com.svp.tracker.finance.service.FinanceTaxDeskSnapshotScheduler;
import com.svp.tracker.finance.service.RhPredictService;
import com.svp.tracker.finance.service.RobinhoodRhDailySnapshotScheduler;
import com.svp.tracker.finance.service.YahooBatchQuoteService;
import com.svp.tracker.management.domain.ManagementMailSlot;
import com.svp.tracker.management.service.ManagementMailService;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

@Component
public class AdminCronJobRunnerRegistry {

    private final Map<String, AdminCronJobRunnerDefinition> runners = new LinkedHashMap<>();

    public AdminCronJobRunnerRegistry(
            FinanceAlertEvaluationService financeAlertEvaluationService,
            YahooBatchQuoteService yahooBatchQuoteService,
            ObjectProvider<RobinhoodRhDailySnapshotScheduler> rhDailySnapshotScheduler,
            ObjectProvider<FinanceTaxDeskSnapshotScheduler> taxDeskSnapshotScheduler,
            ObjectProvider<RobinhoodRhCryptoSnapshotScheduler> rhCryptoSnapshotScheduler,
            ObjectProvider<RobinhoodRhCryptoAutoTradeScheduler> rhCryptoAutoTradeScheduler,
            ObjectProvider<RobinhoodAgenticSyncScheduler> agenticSyncScheduler,
            RobinhoodAgenticAutoTradeScheduler autoTradeScheduler,
            StockTwitsIngestService stockTwitsIngestService,
            RedditIngestService redditIngestService,
            PredictsBaselineService predictsBaselineService,
            PredictsService predictsService,
            BankingPlaidService bankingPlaidService,
            RhPredictService rhPredictService,
            ManagementMailService managementMailService,
            RobinhoodRhDailyTrackerProperties rhDailyTrackerProps,
            RobinhoodRhCryptoTrackerProperties rhCryptoTrackerProps,
            RobinhoodRhCryptoAutoTradeProperties rhCryptoAutoTradeProps,
            RobinhoodAgenticProperties agenticProps) {
        register(new AdminCronJobRunnerDefinition(
                "finance.alerts.evaluate",
                "Finance alert evaluation",
                "Evaluates enabled Finance stock alerts and sends notifications.",
                "Finance",
                financeAlertEvaluationService::scheduledEvaluate));
        register(new AdminCronJobRunnerDefinition(
                "finance.yahoo.quotes",
                "Yahoo / Alpha Vantage quote refresh",
                "Refreshes cached quotes for tracked finance symbols.",
                "Finance",
                yahooBatchQuoteService::refreshTrackedSymbolsHourly));
        register(new AdminCronJobRunnerDefinition(
                "finance.rh-daily-tracker.snapshot",
                "Robinhood Daily Tracker capture",
                "Hourly account snapshots for Daily Tracker (9 PM CT close row). At midnight on the 1st, saves month-start and year-start holdings.",
                "Finance",
                () -> rhDailySnapshotScheduler.getObject().captureDailySnapshots(),
                () -> rhDailySnapshotScheduler.getIfAvailable() != null
                        && rhDailyTrackerProps.snapshotSchedulerActive()));
        register(new AdminCronJobRunnerDefinition(
                "finance.rh-crypto-tracker.snapshot",
                "Robinhood Crypto Tracker capture",
                "Hourly crypto snapshots via Crypto Trading API; official daily close at 9 PM Central.",
                "Finance",
                () -> rhCryptoSnapshotScheduler.getObject().captureCryptoSnapshots(),
                () -> rhCryptoSnapshotScheduler.getIfAvailable() != null
                        && rhCryptoTrackerProps.snapshotSchedulerActive()));
        register(new AdminCronJobRunnerDefinition(
                "finance.rh-crypto-auto-trade.poll",
                "Robinhood Crypto auto-trade poll",
                "Evaluates Predicts-driven crypto auto-trade for connected users.",
                "Finance",
                () -> rhCryptoAutoTradeScheduler.getObject().pollAutoTrade(),
                () -> rhCryptoAutoTradeScheduler.getIfAvailable() != null
                        && rhCryptoAutoTradeProps.schedulerActive()));
        register(new AdminCronJobRunnerDefinition(
                "finance.tax-desk.daily-snapshot",
                "Tax desk daily working papers",
                "Saves estimated-tax working papers after the 9 PM CT Daily Tracker close.",
                "Finance",
                () -> taxDeskSnapshotScheduler.getObject().captureDailyWorkbooks()));
        register(new AdminCronJobRunnerDefinition(
                "finance.robinhood-agentic.sync",
                "Robinhood Agentic sync",
                "Syncs Agentic trading connections on a cron schedule.",
                "Finance",
                () -> agenticSyncScheduler.getObject().scheduledSync(),
                () -> agenticSyncScheduler.getIfAvailable() != null
                        && agenticProps.syncCronEnabled()));
        register(new AdminCronJobRunnerDefinition(
                "finance.robinhood-agentic.auto-trade",
                "Robinhood Agentic auto-trade poll",
                "Evaluates auto-trade rules for connected Agentic users.",
                "Finance",
                autoTradeScheduler::pollAutoTrade));
        register(new AdminCronJobRunnerDefinition(
                "predicts.stocktwits.poll",
                "Predicts StockTwits poll",
                "Ingests StockTwits mentions for tracked tickers.",
                "Predicts",
                stockTwitsIngestService::pollCycle));
        register(new AdminCronJobRunnerDefinition(
                "predicts.reddit.poll",
                "Predicts Reddit poll",
                "Ingests Reddit posts for configured subreddits.",
                "Predicts",
                redditIngestService::pollCycle));
        register(new AdminCronJobRunnerDefinition(
                "predicts.baseline.nightly",
                "Predicts baseline + retention",
                "Recomputes baselines and purges old mentions.",
                "Predicts",
                predictsBaselineService::nightly));
        register(new AdminCronJobRunnerDefinition(
                "predicts.baseline.recompute",
                "Predicts baseline recompute only",
                "Recomputes baseline statistics without retention purge.",
                "Predicts",
                predictsBaselineService::recomputeBaselines));
        register(new AdminCronJobRunnerDefinition(
                "predicts.mentions.purge",
                "Predicts mention retention purge",
                "Deletes mentions older than the configured retention window.",
                "Predicts",
                predictsBaselineService::purgeOldMentions));
        register(new AdminCronJobRunnerDefinition(
                "predicts.auto-seed",
                "Predicts Robinhood auto-seed",
                "Auto-seeds Predicts tickers from Robinhood transaction symbols.",
                "Predicts",
                predictsService::autoSeedFromRobinhood));
        register(new AdminCronJobRunnerDefinition(
                "finance.banking.plaid-balances",
                "Plaid daily balances",
                "Saves Plaid balances each morning for institutions with daily sync turned on.",
                "Finance",
                bankingPlaidService::captureDailyBalances));
        register(new AdminCronJobRunnerDefinition(
                "markets.rh-predict.sync",
                "Robinhood Predict refresh",
                "Pulls Robinhood Predict (event contract) closes and open mark. Separate from community Predicts.",
                "Markets",
                rhPredictService::syncAllConnections));
        register(new AdminCronJobRunnerDefinition(
                "markets.rh-predict.daily-snapshot",
                "Robinhood Predict daily snapshot",
                "Freezes each Central calendar day's Predict performance at end of day.",
                "Markets",
                rhPredictService::captureDailySnapshots));
        register(new AdminCronJobRunnerDefinition(
                "management.mail.morning",
                "Mail morning digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the morning summary.",
                "Management",
                () -> managementMailService.runScheduled(ManagementMailSlot.MORNING)));
        register(new AdminCronJobRunnerDefinition(
                "management.mail.midday",
                "Mail midday digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the midday summary.",
                "Management",
                () -> managementMailService.runScheduled(ManagementMailSlot.MIDDAY)));
        register(new AdminCronJobRunnerDefinition(
                "management.mail.evening",
                "Mail evening digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the evening summary.",
                "Management",
                () -> managementMailService.runScheduled(ManagementMailSlot.EVENING)));
    }

    private void register(AdminCronJobRunnerDefinition runner) {
        runners.put(runner.runnerKey(), runner);
    }

    public Collection<AdminCronJobRunnerDefinition> allRunners() {
        return List.copyOf(runners.values());
    }

    public Optional<AdminCronJobRunnerDefinition> find(String runnerKey) {
        return Optional.ofNullable(runners.get(runnerKey));
    }

    public void run(String runnerKey) {
        AdminCronJobRunnerDefinition runner =
                find(runnerKey).orElseThrow(() -> new IllegalArgumentException("Unknown runner: " + runnerKey));
        if (!runner.isAvailable()) {
            throw new IllegalStateException("Runner is not available in this environment: " + runnerKey);
        }
        runner.action().run();
    }
}
