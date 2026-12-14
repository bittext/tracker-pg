package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.dto.RobinhoodBrokerCloseDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerPnlDto;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto.AccountPnl;
import com.svp.tracker.finance.dto.RobinhoodWeeklyProgressDto.Period;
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
 * moves beside them. A trade counts in the week (Monday to Sunday, Central) it closed.
 */
@Service
@RequiredArgsConstructor
public class RobinhoodWeeklyProgressService {

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");

    private final RobinhoodBrokerPnlTradesService brokerPnlService;
    private final MarketBenchmarkPeriodsService benchmarks;
    private final CurrentUserService currentUser;

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RobinhoodWeeklyProgressDto build(int year, boolean refresh) {
        RobinhoodBrokerPnlDto broker = brokerPnlService.fetch(currentUser.requireUserId(), year, refresh);
        if (!broker.available()) {
            return new RobinhoodWeeklyProgressDto(false, year, broker.warnings(), List.of(), List.of());
        }
        LocalDate today = LocalDate.now(CENTRAL);
        TreeMap<LocalDate, Map<String, BigDecimal[]>> weeks = new TreeMap<>();
        TreeMap<LocalDate, Map<String, BigDecimal[]>> months = new TreeMap<>();
        for (RobinhoodBrokerCloseDto close : broker.closes()) {
            if (close.executedAt() == null || close.accountSuffix() == null) {
                continue;
            }
            LocalDate day = close.executedAt().atZone(CENTRAL).toLocalDate();
            boolean option = "option".equals(close.assetType());
            add(weeks, day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)), close, option);
            add(months, day.withDayOfMonth(1), close, option);
        }
        // Weeks and months with no closing trades still moved the account, so they stay in the list.
        fillGaps(weeks, today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)), s -> s.plusWeeks(1));
        fillGaps(months, today.withDayOfMonth(1), s -> s.plusMonths(1));
        return new RobinhoodWeeklyProgressDto(
                true,
                year,
                broker.warnings(),
                periods(weeks, today, true),
                periods(months, today, false));
    }

    private static void fillGaps(
            TreeMap<LocalDate, Map<String, BigDecimal[]>> byStart, LocalDate current, Function<LocalDate, LocalDate> next) {
        if (byStart.isEmpty()) {
            return;
        }
        for (LocalDate s = byStart.firstKey(); !s.isAfter(current); s = next.apply(s)) {
            byStart.computeIfAbsent(s, k -> new LinkedHashMap<>());
        }
    }

    private static void add(
            TreeMap<LocalDate, Map<String, BigDecimal[]>> into,
            LocalDate start,
            RobinhoodBrokerCloseDto close,
            boolean option) {
        BigDecimal[] cell = into.computeIfAbsent(start, k -> new LinkedHashMap<>())
                .computeIfAbsent(close.accountSuffix(), k -> new BigDecimal[] {BigDecimal.ZERO, BigDecimal.ZERO});
        int slot = option ? 1 : 0;
        cell[slot] = cell[slot].add(close.realizedPnl());
    }

    private List<Period> periods(TreeMap<LocalDate, Map<String, BigDecimal[]>> byStart, LocalDate today, boolean weekly) {
        List<Period> out = new ArrayList<>();
        Function<LocalDate, LocalDate> end = weekly ? s -> s.plusDays(6) : s -> s.plusMonths(1).minusDays(1);
        for (Map.Entry<LocalDate, Map<String, BigDecimal[]>> e : byStart.entrySet()) {
            LocalDate start = e.getKey();
            List<AccountPnl> accounts = new ArrayList<>();
            e.getValue().forEach((suffix, pnl) -> accounts.add(new AccountPnl(suffix, pnl[0], pnl[1])));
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
