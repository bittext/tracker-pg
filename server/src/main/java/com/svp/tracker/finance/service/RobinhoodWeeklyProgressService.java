package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.finance.domain.RhPredictClose;
import com.svp.tracker.finance.dto.RobinhoodBrokerCloseDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerPnlDto;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto.AccountPnl;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto.Period;
import com.svp.tracker.finance.repository.RhPredictCloseRepository;
import com.svp.tracker.finance.repository.RobinhoodRhDailySnapshotRepository;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Week-by-week and month-by-month realized stocks and options from Robinhood's closing trades, with the market
 * moves beside them, plus the pieces that explain why the account value moved by a different amount: realized
 * prediction-market contracts and the change in paper gains on open positions. A trade counts in the week
 * (Monday to Sunday, Central) it closed.
 */
@Service
@RequiredArgsConstructor
public class RobinhoodWeeklyProgressService {

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");
    private static final ObjectMapper JSON = new ObjectMapper();

    private final RobinhoodBrokerPnlTradesService brokerPnlService;
    private final MarketBenchmarkPeriodsService benchmarks;
    private final CurrentUserService currentUser;
    private final RhPredictCloseRepository predictCloseRepository;
    private final RobinhoodRhDailySnapshotRepository snapshotRepository;

    /** Everything counted for one account in one period. */
    private static final class Cell {
        BigDecimal stocks = BigDecimal.ZERO;
        BigDecimal options = BigDecimal.ZERO;
        BigDecimal predictions = BigDecimal.ZERO;
        BigDecimal openChange;
    }


    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RobinhoodWeeklyProgressDto build(int year, boolean refresh) {
        long owner = currentUser.requireUserId();
        RobinhoodBrokerPnlDto broker = brokerPnlService.fetch(owner, year, refresh);
        if (!broker.available()) {
            return new RobinhoodWeeklyProgressDto(false, year, broker.warnings(), List.of(), List.of());
        }
        LocalDate today = LocalDate.now(CENTRAL);
        TreeMap<LocalDate, Map<String, Cell>> weeks = new TreeMap<>();
        TreeMap<LocalDate, Map<String, Cell>> months = new TreeMap<>();
        for (RobinhoodBrokerCloseDto close : broker.closes()) {
            if (close.executedAt() == null || close.accountSuffix() == null) {
                continue;
            }
            LocalDate day = close.executedAt().atZone(CENTRAL).toLocalDate();
            boolean option = "option".equals(close.assetType());
            for (Cell cell : cells(weeks, months, day, close.accountSuffix())) {
                if (option) {
                    cell.options = cell.options.add(close.realizedPnl());
                } else {
                    cell.stocks = cell.stocks.add(close.realizedPnl());
                }
            }
        }
        for (RhPredictClose close : predictCloseRepository.findByOwnerUserIdOrderByClosedAtDescIdDesc(owner)) {
            if (close.getClosedAt() == null || close.getAccountSuffix() == null || close.getRealized() == null) {
                continue;
            }
            LocalDate day = close.getClosedAt().atZone(CENTRAL).toLocalDate();
            if (day.getYear() != year) {
                continue;
            }
            for (Cell cell : cells(weeks, months, day, close.getAccountSuffix())) {
                cell.predictions = cell.predictions.add(close.getRealized());
            }
        }
        // Weeks and months with no closing trades still moved the account, so they stay in the list.
        fillGaps(weeks, today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)), s -> s.plusWeeks(1));
        fillGaps(months, today.withDayOfMonth(1), s -> s.plusMonths(1));
        addOpenChange(owner, year, today, weeks, s -> s.plusDays(6));
        addOpenChange(owner, year, today, months, s -> s.plusMonths(1).minusDays(1));
        return new RobinhoodWeeklyProgressDto(
                true,
                year,
                broker.warnings(),
                periods(weeks, today, true),
                periods(months, today, false));
    }

    private static List<Cell> cells(
            TreeMap<LocalDate, Map<String, Cell>> weeks, TreeMap<LocalDate, Map<String, Cell>> months, LocalDate day, String suffix) {
        return List.of(
                weeks.computeIfAbsent(day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)), k -> new LinkedHashMap<>())
                        .computeIfAbsent(suffix, k -> new Cell()),
                months.computeIfAbsent(day.withDayOfMonth(1), k -> new LinkedHashMap<>())
                        .computeIfAbsent(suffix, k -> new Cell()));
    }

    private static void fillGaps(
            TreeMap<LocalDate, Map<String, Cell>> byStart, LocalDate current, Function<LocalDate, LocalDate> next) {
        if (byStart.isEmpty()) {
            return;
        }
        for (LocalDate s = byStart.firstKey(); !s.isAfter(current); s = next.apply(s)) {
            byStart.computeIfAbsent(s, k -> new LinkedHashMap<>());
        }
    }

    /**
     * How much the paper gain or loss on open positions moved in each period: the total unrealized P&L on the last
     * close of the period against the last close before it. Left out when there is no earlier close.
     */
    private void addOpenChange(
            long owner,
            int year,
            LocalDate today,
            TreeMap<LocalDate, Map<String, Cell>> periods,
            Function<LocalDate, LocalDate> end) {
        if (periods.isEmpty()) {
            return;
        }
        LocalDate from = periods.firstKey().minusDays(45);
        LocalDate to = today;
        Map<String, TreeMap<LocalDate, BigDecimal>> unrealized = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshotRepository.HoldingsRow row :
                snapshotRepository.findScheduledHoldingsBetween(owner, from, to)) {
            unrealized
                    .computeIfAbsent(row.getAccountSuffix(), k -> new TreeMap<>())
                    .put(row.getSnapshotDate(), unrealizedOf(row.getHoldingsJson()));
        }
        for (Map.Entry<LocalDate, Map<String, Cell>> period : periods.entrySet()) {
            LocalDate start = period.getKey();
            LocalDate last = end.apply(start);
            if (last.isAfter(today)) {
                last = today;
            }
            for (Map.Entry<String, TreeMap<LocalDate, BigDecimal>> account : unrealized.entrySet()) {
                Map.Entry<LocalDate, BigDecimal> closeAtEnd = account.getValue().floorEntry(last);
                Map.Entry<LocalDate, BigDecimal> closeBefore = account.getValue().lowerEntry(start);
                if (closeAtEnd == null || closeBefore == null || !closeAtEnd.getKey().isAfter(closeBefore.getKey())) {
                    continue;
                }
                Cell cell = period.getValue().computeIfAbsent(account.getKey(), k -> new Cell());
                cell.openChange = closeAtEnd.getValue().subtract(closeBefore.getValue());
            }
        }
    }

    /** Total unrealized P&L across the holdings stored on one close. */
    private static BigDecimal unrealizedOf(String holdingsJson) {
        BigDecimal total = BigDecimal.ZERO;
        if (holdingsJson == null || holdingsJson.isBlank()) {
            return total;
        }
        try {
            JsonNode root = JSON.readTree(holdingsJson);
            if (root != null && root.isArray()) {
                for (JsonNode holding : root) {
                    JsonNode value = holding.get("unrealizedPnL");
                    if (value != null && value.isNumber()) {
                        total = total.add(value.decimalValue());
                    }
                }
            }
        } catch (Exception e) {
            // A close whose holdings cannot be read counts as no paper gain.
        }
        return total;
    }

    private List<Period> periods(TreeMap<LocalDate, Map<String, Cell>> byStart, LocalDate today, boolean weekly) {
        List<Period> out = new ArrayList<>();
        Function<LocalDate, LocalDate> end = weekly ? s -> s.plusDays(6) : s -> s.plusMonths(1).minusDays(1);
        for (Map.Entry<LocalDate, Map<String, Cell>> e : byStart.entrySet()) {
            LocalDate start = e.getKey();
            List<AccountPnl> accounts = new ArrayList<>();
            e.getValue()
                    .forEach((suffix, cell) ->
                            accounts.add(new AccountPnl(suffix, cell.stocks, cell.options, cell.predictions, cell.openChange)));
            out.add(new Period(
                    start,
                    pct(MarketBenchmarkPeriodsService.SPX, start, weekly),
                    pct(MarketBenchmarkPeriodsService.NDX, start, weekly),
                    pct(MarketBenchmarkPeriodsService.SMH, start, weekly),
                    end.apply(start).isAfter(today),
                    accounts));
        }
        return out;
    }

    private Double pct(String symbol, LocalDate start, boolean weekly) {
        return weekly ? benchmarks.weekPct(symbol, start) : benchmarks.monthPct(symbol, start);
    }
}
