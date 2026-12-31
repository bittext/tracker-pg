package com.svp.tracker.admin.cron;

import com.svp.tracker.admin.cron.domain.AdminCronJob;
import com.svp.tracker.config.FinanceAlertProperties;
import com.svp.tracker.config.RobinhoodAgenticAutoTradeProperties;
import com.svp.tracker.config.RobinhoodAgenticProperties;
import com.svp.tracker.config.RobinhoodRhCryptoAutoTradeProperties;
import com.svp.tracker.config.RobinhoodRhCryptoTrackerProperties;
import com.svp.tracker.config.RobinhoodRhDailyTrackerProperties;
import com.svp.tracker.finance.predicts.config.FinancePredictsProperties;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class AdminCronJobBuiltinCatalog {

    public List<AdminCronJob> builtInDefaults(
            FinanceAlertProperties alertProps,
            RobinhoodRhDailyTrackerProperties rhDailyTrackerProps,
            RobinhoodRhCryptoTrackerProperties rhCryptoTrackerProps,
            RobinhoodRhCryptoAutoTradeProperties rhCryptoAutoTradeProps,
            RobinhoodAgenticProperties agenticProps,
            RobinhoodAgenticAutoTradeProperties autoTradeProps,
            FinancePredictsProperties predictsProps) {
        List<AdminCronJob> jobs = new ArrayList<>();
        jobs.add(fixedDelay(
                "finance.alerts.evaluate",
                "Finance alert evaluation",
                "Evaluates enabled Finance stock alerts and sends notifications.",
                "Finance",
                "finance.alerts.evaluate",
                alertProps.pollFixedDelayMs(),
                0L));
        jobs.add(fixedDelay(
                "finance.yahoo.quotes",
                "Yahoo / Alpha Vantage quote refresh",
                "Refreshes cached quotes for tracked finance symbols.",
                "Finance",
                "finance.yahoo.quotes",
                3_600_000L,
                45_000L));
        if (rhDailyTrackerProps.snapshotSchedulerActive()) {
            jobs.add(cron(
                    "finance.rh-daily-tracker.snapshot",
                    "Robinhood Daily Tracker capture",
                    "Hourly account snapshots for Daily Tracker (9 PM CT close row). At midnight on the 1st, saves month-start and year-start holdings.",
                    "Finance",
                    "finance.rh-daily-tracker.snapshot",
                    rhDailyTrackerProps.snapshotCron(),
                    rhDailyTrackerProps.snapshotZone()));
        }
        if (rhCryptoTrackerProps.snapshotSchedulerActive()) {
            jobs.add(cron(
                    "finance.rh-crypto-tracker.snapshot",
                    "Robinhood Crypto Tracker capture",
                    "Hourly crypto snapshots via Crypto Trading API; official daily close at 9 PM Central.",
                    "Finance",
                    "finance.rh-crypto-tracker.snapshot",
                    rhCryptoTrackerProps.snapshotCron(),
                    rhCryptoTrackerProps.snapshotZone()));
        }
        if (rhCryptoAutoTradeProps.schedulerActive()) {
            jobs.add(cron(
                    "finance.rh-crypto-auto-trade.poll",
                    "Robinhood Crypto auto-trade poll",
                    "Evaluates Predicts-driven crypto auto-trade for connected users.",
                    "Finance",
                    "finance.rh-crypto-auto-trade.poll",
                    rhCryptoAutoTradeProps.pollCron(),
                    "UTC"));
        }
        if (agenticProps.syncCronEnabled()) {
            jobs.add(cron(
                    "finance.robinhood-agentic.sync",
                    "Robinhood Agentic sync",
                    "Syncs Agentic trading connections on a cron schedule.",
                    "Finance",
                    "finance.robinhood-agentic.sync",
                    agenticProps.syncCron(),
                    "UTC"));
        }
        jobs.add(fixedDelay(
                "finance.robinhood-agentic.auto-trade",
                "Robinhood Agentic auto-trade poll",
                "Evaluates auto-trade rules for connected Agentic users.",
                "Finance",
                "finance.robinhood-agentic.auto-trade",
                autoTradeProps.pollFixedDelayMs(),
                autoTradeProps.pollInitialDelayMs()));
        jobs.add(fixedDelay(
                "predicts.stocktwits.poll",
                "Predicts StockTwits poll",
                "Ingests StockTwits mentions for tracked tickers.",
                "Predicts",
                "predicts.stocktwits.poll",
                predictsProps.stocktwits().pollIntervalSeconds() * 1000L,
                60_000L));
        jobs.add(fixedDelay(
                "predicts.reddit.poll",
                "Predicts Reddit poll",
                "Ingests Reddit posts for configured subreddits.",
                "Predicts",
                "predicts.reddit.poll",
                predictsProps.reddit().pollIntervalSeconds() * 1000L,
                120_000L));
        jobs.add(cron(
                "predicts.baseline.nightly",
                "Predicts baseline + retention",
                "Recomputes baselines and purges old mentions.",
                "Predicts",
                "predicts.baseline.nightly",
                "0 17 3 * * *",
                "UTC"));
        jobs.add(cron(
                "finance.banking.plaid-balances",
                "Plaid daily balances",
                "Saves Plaid balances each morning for institutions with daily sync turned on.",
                "Finance",
                "finance.banking.plaid-balances",
                "0 5 6 * * *",
                "America/Chicago"));
        jobs.add(cron(
                "finance.tax-desk.daily-snapshot",
                "Tax desk daily working papers",
                "Saves estimated-tax working papers after the 9 PM CT Daily Tracker close.",
                "Finance",
                "finance.tax-desk.daily-snapshot",
                "0 5 21 * * *",
                "America/Chicago"));
        jobs.add(fixedDelay(
                "predicts.auto-seed",
                "Predicts Robinhood auto-seed",
                "Auto-seeds Predicts tickers from Robinhood transaction symbols.",
                "Predicts",
                "predicts.auto-seed",
                3_600_000L,
                90_000L));
        jobs.add(fixedDelay(
                "markets.rh-predict.sync",
                "Robinhood Predict refresh",
                "Pulls Robinhood Predict (event contract) closes and open mark. Separate from community Predicts.",
                "Markets",
                "markets.rh-predict.sync",
                1_800_000L,
                180_000L));
        jobs.add(cron(
                "markets.rh-predict.daily-snapshot",
                "Robinhood Predict daily snapshot",
                "Freezes each Central calendar day's Predict invested/payback/return and open mark at 9:10 PM CT.",
                "Markets",
                "markets.rh-predict.daily-snapshot",
                "0 10 21 * * *",
                "America/Chicago"));
        jobs.add(cron(
                "management.mail.morning",
                "Mail morning digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the morning summary.",
                "Management",
                "management.mail.morning",
                "0 0 7 * * *",
                "America/Chicago"));
        jobs.add(cron(
                "management.mail.midday",
                "Mail midday digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the midday summary.",
                "Management",
                "management.mail.midday",
                "0 0 13 * * *",
                "America/Chicago"));
        jobs.add(cron(
                "management.mail.evening",
                "Mail evening digest",
                "Reads Gmail, Hotmail, and Yahoo and saves the evening summary.",
                "Management",
                "management.mail.evening",
                "0 0 19 * * *",
                "America/Chicago"));
        return jobs;
    }

    private static AdminCronJob cron(
            String jobKey,
            String displayName,
            String description,
            String category,
            String runnerKey,
            String cronExpression,
            String zoneId) {
        AdminCronJob job = base(jobKey, displayName, description, category, runnerKey);
        job.setScheduleType("CRON");
        job.setCronExpression(cronExpression.trim());
        job.setZoneId(zoneId);
        job.setInitialDelayMs(0L);
        return job;
    }

    private static AdminCronJob fixedDelay(
            String jobKey,
            String displayName,
            String description,
            String category,
            String runnerKey,
            long fixedDelayMs,
            long initialDelayMs) {
        AdminCronJob job = base(jobKey, displayName, description, category, runnerKey);
        job.setScheduleType("FIXED_DELAY");
        job.setFixedDelayMs(Math.max(1L, fixedDelayMs));
        job.setInitialDelayMs(Math.max(0L, initialDelayMs));
        job.setZoneId("UTC");
        return job;
    }

    private static AdminCronJob base(
            String jobKey, String displayName, String description, String category, String runnerKey) {
        AdminCronJob job = new AdminCronJob();
        job.setJobKey(jobKey);
        job.setDisplayName(displayName);
        job.setDescription(description);
        job.setCategory(category);
        job.setRunnerKey(runnerKey);
        job.setEnabled(true);
        job.setBuiltIn(true);
        return job;
    }
}
