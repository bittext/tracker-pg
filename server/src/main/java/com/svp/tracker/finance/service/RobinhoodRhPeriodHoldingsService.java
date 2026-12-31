package com.svp.tracker.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RobinhoodRhDailyCaptureKind;
import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.domain.RobinhoodRhPeriodHoldingSnapshot;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingAccountDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingPeriodDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodHoldingsReportDto;
import com.svp.tracker.finance.repository.RobinhoodRhDailySnapshotRepository;
import com.svp.tracker.finance.repository.RobinhoodRhPeriodHoldingSnapshotRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Freezes each account's holdings at 12 midnight Central when a month or year begins. The saved picture is
 * the capture nearest that midnight, within the first hour of the new period. When no midnight capture
 * exists, the last 9 PM CT close before the period is kept. When tracking began after that, the first saved
 * close in the period is kept and labeled as the first available picture.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class RobinhoodRhPeriodHoldingsService {

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");
    private static final ObjectMapper HOLDINGS = new ObjectMapper();
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.US);
    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("h:mm a", Locale.US);
    private static final List<String> ACCOUNT_ORDER = List.of("3370", "3550", "2835", "8696", "4123");

    private final CurrentUserService currentUser;
    private final RobinhoodRhDailySnapshotRepository dailySnapshots;
    private final RobinhoodRhPeriodHoldingSnapshotRepository periodSnapshots;

    @Transactional
    public RobinhoodRhPeriodHoldingsReportDto load(int year) {
        long owner = currentUser.requireUserId();
        syncOwner(owner);
        return build(owner, year);
    }

    /** Called at midnight on the 1st, after a scheduled daily close, and when the holdings page is opened. */
    @Transactional
    public void syncOwner(long ownerUserId) {
        List<RobinhoodRhDailySnapshot> scheduled =
                dailySnapshots.findByOwnerUserIdAndCaptureKindOrderBySnapshotDateAscSnapshotAtAsc(
                        ownerUserId, RobinhoodRhDailyCaptureKind.SCHEDULED);
        if (scheduled.isEmpty()) {
            return;
        }
        LocalDate today = LocalDate.now(CENTRAL);
        LocalDate first = scheduled.get(0).getSnapshotDate();
        Map<String, List<RobinhoodRhDailySnapshot>> bySuffix = groupBySuffix(scheduled);
        List<LocalDate> starts = new ArrayList<>();
        starts.addAll(yearStarts(first, today));
        starts.addAll(monthStarts(first, today));
        Map<LocalDate, Map<String, List<RobinhoodRhDailySnapshot>>> midnightByStart =
                midnightCaptures(ownerUserId, starts);
        int saved = 0;
        for (LocalDate yearStart : yearStarts(first, today)) {
            saved += savePeriod(
                    ownerUserId,
                    RobinhoodRhPeriodHoldingSnapshot.KIND_YEAR,
                    yearStart,
                    yearStart.plusYears(1),
                    bySuffix,
                    midnightByStart.getOrDefault(yearStart, Map.of()));
        }
        for (LocalDate monthStart : monthStarts(first, today)) {
            saved += savePeriod(
                    ownerUserId,
                    RobinhoodRhPeriodHoldingSnapshot.KIND_MONTH,
                    monthStart,
                    monthStart.plusMonths(1),
                    bySuffix,
                    midnightByStart.getOrDefault(monthStart, Map.of()));
        }
        int removed = dropEstimatedRows(ownerUserId);
        if (saved > 0 || removed > 0) {
            log.info(
                    "RH period holdings synced for user {}: {} account snapshot(s) written, {} estimated row(s) removed",
                    ownerUserId,
                    saved,
                    removed);
        }
    }

    private int dropEstimatedRows(long ownerUserId) {
        List<RobinhoodRhPeriodHoldingSnapshot> estimated = periodSnapshots.findByOwnerUserIdAndOpeningBasisNot(
                ownerUserId, RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT);
        if (estimated.isEmpty()) {
            return 0;
        }
        periodSnapshots.deleteAll(estimated);
        return estimated.size();
    }

    private Map<LocalDate, Map<String, List<RobinhoodRhDailySnapshot>>> midnightCaptures(
            long ownerUserId, List<LocalDate> starts) {
        if (starts.isEmpty()) {
            return Map.of();
        }
        List<RobinhoodRhDailySnapshot> rows =
                dailySnapshots.findByOwnerUserIdAndSnapshotDateInOrderBySnapshotAtAsc(ownerUserId, starts);
        Map<LocalDate, Map<String, List<RobinhoodRhDailySnapshot>>> byStart = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : rows) {
            if (row.getSnapshotDate() == null || row.getAccountSuffix() == null || row.getAccountSuffix().isBlank()) {
                continue;
            }
            byStart.computeIfAbsent(row.getSnapshotDate(), key -> new LinkedHashMap<>())
                    .computeIfAbsent(row.getAccountSuffix(), key -> new ArrayList<>())
                    .add(row);
        }
        return byStart;
    }

    private RobinhoodRhPeriodHoldingsReportDto build(long ownerUserId, int year) {
        LocalDate from = LocalDate.of(year, 1, 1);
        LocalDate to = LocalDate.of(year, 12, 1);
        List<RobinhoodRhPeriodHoldingSnapshot> rows =
                periodSnapshots.findByOwnerUserIdAndPeriodStartBetweenOrderByPeriodStartAscAccountSuffixAsc(
                        ownerUserId, from, to);
        LocalDate firstSnapshot = dailySnapshots
                .findByOwnerUserIdAndCaptureKindOrderBySnapshotDateAscSnapshotAtAsc(
                        ownerUserId, RobinhoodRhDailyCaptureKind.SCHEDULED)
                .stream()
                .map(RobinhoodRhDailySnapshot::getSnapshotDate)
                .findFirst()
                .orElse(null);

        LocalDate today = LocalDate.now(CENTRAL);
        RobinhoodRhPeriodHoldingPeriodDto yearStart = year > today.getYear()
                ? null
                : period(
                        RobinhoodRhPeriodHoldingSnapshot.KIND_YEAR,
                        from,
                        midnightRows(rows, RobinhoodRhPeriodHoldingSnapshot.KIND_YEAR, from));

        List<RobinhoodRhPeriodHoldingPeriodDto> months = new ArrayList<>();
        int lastMonth = year < today.getYear() ? 12 : year > today.getYear() ? 0 : today.getMonthValue();
        for (int month = 1; month <= lastMonth; month++) {
            LocalDate start = LocalDate.of(year, month, 1);
            months.add(period(
                    RobinhoodRhPeriodHoldingSnapshot.KIND_MONTH,
                    start,
                    midnightRows(rows, RobinhoodRhPeriodHoldingSnapshot.KIND_MONTH, start)));
        }

        String note =
                "Each start shows holdings captured at 12 midnight Central. "
                        + "Saved captures begin "
                        + (firstSnapshot == null ? "when tracking starts" : DAY.format(firstSnapshot))
                        + ". A start with no midnight capture is marked N/A.";
        return new RobinhoodRhPeriodHoldingsReportDto(year, firstSnapshot, note, yearStart, months);
    }

    private static List<RobinhoodRhPeriodHoldingSnapshot> midnightRows(
            List<RobinhoodRhPeriodHoldingSnapshot> rows, String kind, LocalDate start) {
        return rows.stream()
                .filter(r -> kind.equals(r.getPeriodKind())
                        && start.equals(r.getPeriodStart())
                        && RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT.equals(r.getOpeningBasis()))
                .toList();
    }

    private int savePeriod(
            long ownerUserId,
            String kind,
            LocalDate periodStart,
            LocalDate periodEndExclusive,
            Map<String, List<RobinhoodRhDailySnapshot>> bySuffix,
            Map<String, List<RobinhoodRhDailySnapshot>> midnightBySuffix) {
        int saved = 0;
        Instant now = Instant.now();
        Set<String> suffixes = new LinkedHashSet<>(bySuffix.keySet());
        suffixes.addAll(midnightBySuffix.keySet());
        for (String suffix : suffixes) {
            SourcePick pick = choose(
                    bySuffix.getOrDefault(suffix, List.of()),
                    midnightBySuffix.get(suffix),
                    periodStart,
                    periodEndExclusive);
            if (pick == null || !RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT.equals(pick.basis())) {
                periodSnapshots
                        .findByOwnerUserIdAndPeriodKindAndPeriodStartAndAccountSuffix(
                                ownerUserId, kind, periodStart, suffix)
                        .ifPresent(periodSnapshots::delete);
                continue;
            }
            RobinhoodRhDailySnapshot source = pick.snapshot();
            RobinhoodRhPeriodHoldingSnapshot row = periodSnapshots
                    .findByOwnerUserIdAndPeriodKindAndPeriodStartAndAccountSuffix(
                            ownerUserId, kind, periodStart, suffix)
                    .orElseGet(RobinhoodRhPeriodHoldingSnapshot::new);
            if (sameSource(row, source, pick.basis())) {
                continue;
            }
            row.setOwnerUserId(ownerUserId);
            row.setPeriodKind(kind);
            row.setPeriodStart(periodStart);
            row.setAccountSuffix(suffix);
            row.setLabel(displayLabel(suffix, source.getLabel()));
            row.setAccountKind(source.getAccountKind() == null ? "OTHER" : source.getAccountKind());
            row.setSourceSnapshotId(source.getId());
            row.setSourceSnapshotDate(source.getSnapshotDate());
            row.setSourceSnapshotAt(source.getSnapshotAt());
            row.setOpeningBasis(pick.basis());
            row.setTotalAccountValue(money(source.getTotalAccountValue()));
            row.setCashBalance(money(source.getCashBalance()));
            row.setEquityMarketValue(money(source.getEquityMarketValue()));
            row.setHoldingsJson(source.getHoldingsJson() == null ? "[]" : source.getHoldingsJson());
            row.setCapturedAt(now);
            periodSnapshots.save(row);
            saved++;
        }
        return saved;
    }

    private static boolean sameSource(
            RobinhoodRhPeriodHoldingSnapshot row, RobinhoodRhDailySnapshot source, String basis) {
        return row.getId() != null
                && Objects.equals(row.getSourceSnapshotId(), source.getId())
                && basis.equals(row.getOpeningBasis())
                && Objects.equals(row.getHoldingsJson(), source.getHoldingsJson())
                && money(row.getTotalAccountValue()).compareTo(money(source.getTotalAccountValue())) == 0;
    }

    static SourcePick choose(
            List<RobinhoodRhDailySnapshot> scheduledAsc,
            List<RobinhoodRhDailySnapshot> onStartDate,
            LocalDate periodStart,
            LocalDate periodEndExclusive) {
        RobinhoodRhDailySnapshot midnight = pickMidnight(onStartDate, periodStart);
        if (midnight != null) {
            return new SourcePick(midnight, RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT);
        }
        return pick(scheduledAsc, periodStart, periodEndExclusive);
    }

    /**
     * Capture nearest 12:00 AM Central on {@code periodStart}, if one was saved in that first hour.
     * A tie keeps the earlier capture.
     */
    static RobinhoodRhDailySnapshot pickMidnight(List<RobinhoodRhDailySnapshot> onStartDate, LocalDate periodStart) {
        if (onStartDate == null || onStartDate.isEmpty() || periodStart == null) {
            return null;
        }
        Instant midnight = periodStart.atStartOfDay(CENTRAL).toInstant();
        Instant windowEnd = periodStart.atTime(1, 0).atZone(CENTRAL).toInstant();
        RobinhoodRhDailySnapshot best = null;
        long bestDelta = Long.MAX_VALUE;
        for (RobinhoodRhDailySnapshot snap : onStartDate) {
            Instant at = snap.getSnapshotAt();
            if (at == null || at.isBefore(midnight) || !at.isBefore(windowEnd)) {
                continue;
            }
            long delta = Math.abs(Duration.between(midnight, at).toMillis());
            if (best == null
                    || delta < bestDelta
                    || (delta == bestDelta && at.isBefore(best.getSnapshotAt()))) {
                best = snap;
                bestDelta = delta;
            }
        }
        return best;
    }

    static SourcePick pick(
            List<RobinhoodRhDailySnapshot> scheduledAsc, LocalDate periodStart, LocalDate periodEndExclusive) {
        RobinhoodRhDailySnapshot prior = null;
        RobinhoodRhDailySnapshot firstInPeriod = null;
        for (RobinhoodRhDailySnapshot snap : scheduledAsc) {
            LocalDate date = snap.getSnapshotDate();
            if (date == null) {
                continue;
            }
            if (date.isBefore(periodStart)) {
                prior = snap;
            } else if (firstInPeriod == null && date.isBefore(periodEndExclusive)) {
                firstInPeriod = snap;
            }
        }
        if (prior != null) {
            return new SourcePick(prior, RobinhoodRhPeriodHoldingSnapshot.BASIS_PRIOR_CLOSE);
        }
        if (firstInPeriod != null) {
            return new SourcePick(firstInPeriod, RobinhoodRhPeriodHoldingSnapshot.BASIS_FIRST_AVAILABLE);
        }
        return null;
    }

    private RobinhoodRhPeriodHoldingPeriodDto period(
            String kind, LocalDate start, List<RobinhoodRhPeriodHoldingSnapshot> rows) {
        if (rows == null || rows.isEmpty()) {
            return new RobinhoodRhPeriodHoldingPeriodDto(
                    kind,
                    start,
                    title(kind, start),
                    "N/A. No midnight holdings were saved for " + DAY.format(start) + ".",
                    money(null),
                    money(null),
                    0,
                    false,
                    List.of());
        }
        List<RobinhoodRhPeriodHoldingAccountDto> accounts = rows.stream()
                .sorted(Comparator.comparingInt((RobinhoodRhPeriodHoldingSnapshot r) -> accountRank(r.getAccountSuffix()))
                        .thenComparing(RobinhoodRhPeriodHoldingSnapshot::getAccountSuffix))
                .map(this::account)
                .toList();
        BigDecimal combinedValue = accounts.stream()
                .map(RobinhoodRhPeriodHoldingAccountDto::totalAccountValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal combinedCash = accounts.stream()
                .map(RobinhoodRhPeriodHoldingAccountDto::cashBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int holdingCount = accounts.stream().mapToInt(a -> a.holdings().size()).sum();
        return new RobinhoodRhPeriodHoldingPeriodDto(
                kind,
                start,
                title(kind, start),
                periodNote(kind, start, accounts),
                money(combinedValue),
                money(combinedCash),
                holdingCount,
                true,
                accounts);
    }

    private RobinhoodRhPeriodHoldingAccountDto account(RobinhoodRhPeriodHoldingSnapshot row) {
        List<RobinhoodRhPeriodHoldingDto> holdings = readHoldings(row.getHoldingsJson());
        BigDecimal holdingsValue = holdings.stream()
                .map(RobinhoodRhPeriodHoldingDto::marketValue)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new RobinhoodRhPeriodHoldingAccountDto(
                row.getAccountSuffix(),
                row.getLabel(),
                row.getAccountKind(),
                row.getSourceSnapshotDate(),
                row.getOpeningBasis(),
                accountNote(row),
                row.getTotalAccountValue(),
                row.getCashBalance(),
                row.getEquityMarketValue(),
                money(holdingsValue),
                holdings);
    }

    static List<RobinhoodRhPeriodHoldingDto> readHoldings(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            JsonNode root = HOLDINGS.readTree(json);
            if (root == null || !root.isArray()) {
                return List.of();
            }
            List<RobinhoodRhPeriodHoldingDto> out = new ArrayList<>();
            for (JsonNode row : root) {
                if (row == null || !row.isObject()) {
                    continue;
                }
                String symbol = text(row, "symbol");
                if (symbol == null || symbol.isBlank()) {
                    continue;
                }
                boolean option = isOption(row);
                String expiry = expiry(row);
                out.add(new RobinhoodRhPeriodHoldingDto(
                        displayName(row, symbol, option),
                        detail(row, option, expiry),
                        symbol,
                        text(row, "positionType", "position_type"),
                        decimal(row, "quantity"),
                        decimal(row, "averageBuyPrice", "average_buy_price"),
                        decimal(row, "currentUnitPrice", "current_unit_price"),
                        decimal(row, "marketValue", "market_value"),
                        decimal(row, "costBasis", "cost_basis"),
                        decimal(row, "unrealizedPnL", "unrealized_pnl", "unrealizedPnL")));
            }
            return out;
        } catch (Exception e) {
            return List.of();
        }
    }

    private static String displayName(JsonNode row, String symbol, boolean option) {
        if (!option) {
            return symbol.toUpperCase(Locale.US);
        }
        String chain = text(row, "chainSymbol", "chain_symbol");
        String name = (chain == null ? symbol : chain).toUpperCase(Locale.US);
        BigDecimal strike = decimal(row, "strikePrice", "strike_price", "strike");
        String kind = text(row, "optionType", "option_type");
        StringBuilder label = new StringBuilder(name);
        if (strike != null) {
            label.append(" $").append(strike.stripTrailingZeros().toPlainString());
        }
        if (kind != null && (kind.equalsIgnoreCase("call") || kind.equalsIgnoreCase("put")
                || kind.equalsIgnoreCase("c") || kind.equalsIgnoreCase("p"))) {
            label.append(' ').append(kind.toLowerCase(Locale.US).startsWith("p") ? "put" : "call");
        } else {
            label.append(" option");
        }
        return label.toString();
    }

    private static String detail(JsonNode row, boolean option, String expiry) {
        if (!option) {
            return "Stock";
        }
        String side = text(row, "optionType", "option_type");
        StringBuilder detail = new StringBuilder();
        if (side != null && (side.equalsIgnoreCase("long") || side.equalsIgnoreCase("short"))) {
            detail.append(side.substring(0, 1).toUpperCase(Locale.US))
                    .append(side.substring(1).toLowerCase(Locale.US));
        } else {
            detail.append("Option");
        }
        if (expiry != null) {
            detail.append(" · expires ").append(formatDay(expiry));
        }
        return detail.toString();
    }

    private static boolean isOption(JsonNode row) {
        String type = text(row, "positionType", "position_type");
        return (type != null && type.equalsIgnoreCase("option"))
                || decimal(row, "strikePrice", "strike_price", "strike") != null
                || expiry(row) != null;
    }

    private static String expiry(JsonNode row) {
        JsonNode node = row.get("expirationDate");
        if (node == null || node.isNull()) {
            node = row.get("expiration_date");
        }
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isArray() && node.size() >= 3) {
            return LocalDate.of(node.get(0).asInt(), node.get(1).asInt(), node.get(2).asInt()).toString();
        }
        String text = node.asText(null);
        return text == null || text.isBlank() ? null : text;
    }

    private static String formatDay(String iso) {
        try {
            return DAY.format(LocalDate.parse(iso));
        } catch (Exception e) {
            return iso;
        }
    }

    private static String text(JsonNode row, String... keys) {
        for (String key : keys) {
            JsonNode node = row.get(key);
            if (node != null && !node.isNull() && !node.asText("").isBlank()) {
                return node.asText();
            }
        }
        return null;
    }

    private static BigDecimal decimal(JsonNode row, String... keys) {
        for (String key : keys) {
            JsonNode node = row.get(key);
            if (node == null || node.isNull()) {
                continue;
            }
            if (node.isNumber()) {
                return node.decimalValue();
            }
            String text = node.asText(null);
            if (text != null && !text.isBlank()) {
                try {
                    return new BigDecimal(text);
                } catch (NumberFormatException ignored) {
                    // Try the next alias.
                }
            }
        }
        return null;
    }

    private static Map<String, List<RobinhoodRhDailySnapshot>> groupBySuffix(List<RobinhoodRhDailySnapshot> rows) {
        Map<String, List<RobinhoodRhDailySnapshot>> bySuffix = new LinkedHashMap<>();
        for (RobinhoodRhDailySnapshot row : rows) {
            if (row.getAccountSuffix() == null || row.getAccountSuffix().isBlank()) {
                continue;
            }
            bySuffix.computeIfAbsent(row.getAccountSuffix(), key -> new ArrayList<>()).add(row);
        }
        return bySuffix;
    }

    private static List<LocalDate> yearStarts(LocalDate firstSnapshot, LocalDate today) {
        List<LocalDate> starts = new ArrayList<>();
        LocalDate cursor = LocalDate.of(firstSnapshot.getYear(), 1, 1);
        LocalDate last = LocalDate.of(today.getYear(), 1, 1);
        while (!cursor.isAfter(last)) {
            starts.add(cursor);
            cursor = cursor.plusYears(1);
        }
        return starts;
    }

    private static List<LocalDate> monthStarts(LocalDate firstSnapshot, LocalDate today) {
        List<LocalDate> starts = new ArrayList<>();
        LocalDate cursor = firstSnapshot.withDayOfMonth(1);
        LocalDate last = today.withDayOfMonth(1);
        while (!cursor.isAfter(last)) {
            starts.add(cursor);
            cursor = cursor.plusMonths(1);
        }
        return starts;
    }

    private static String title(String kind, LocalDate start) {
        if (RobinhoodRhPeriodHoldingSnapshot.KIND_YEAR.equals(kind)) {
            return start.getYear() + " year start";
        }
        return start.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.US)) + " start";
    }

    private static String periodNote(String kind, LocalDate start, List<RobinhoodRhPeriodHoldingAccountDto> accounts) {
        boolean midnight = accounts.stream()
                .anyMatch(a -> RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT.equals(a.openingBasis()));
        if (midnight) {
            return "Holdings from the capture nearest 12 midnight Central on " + DAY.format(start) + ".";
        }
        return "N/A. No midnight holdings were saved for " + DAY.format(start) + ".";
    }

    private static String accountNote(RobinhoodRhPeriodHoldingSnapshot row) {
        if (RobinhoodRhPeriodHoldingSnapshot.BASIS_MIDNIGHT.equals(row.getOpeningBasis())) {
            String clock = row.getSourceSnapshotAt() == null
                    ? "12:00 AM"
                    : CLOCK.format(row.getSourceSnapshotAt().atZone(CENTRAL));
            if ("12:00 AM".equals(clock)) {
                return "Captured 12:00 AM Central, " + DAY.format(row.getSourceSnapshotDate());
            }
            return "Nearest capture to midnight, " + clock + " Central, " + DAY.format(row.getSourceSnapshotDate());
        }
        if (RobinhoodRhPeriodHoldingSnapshot.BASIS_PRIOR_CLOSE.equals(row.getOpeningBasis())) {
            return "No midnight capture; close of " + DAY.format(row.getSourceSnapshotDate());
        }
        return "First saved close, " + DAY.format(row.getSourceSnapshotDate());
    }

    static String displayLabel(String suffix, String fallback) {
        return switch (suffix) {
            case "3370" -> "Individual";
            case "3550" -> "Agentic";
            case "2835" -> "Roth IRA";
            case "8696" -> "Ammu's";
            case "4123" -> "Managed";
            default -> fallback == null || fallback.isBlank() ? "Account ••••" + suffix : fallback;
        };
    }

    private static int accountRank(String suffix) {
        int idx = ACCOUNT_ORDER.indexOf(suffix);
        return idx < 0 ? ACCOUNT_ORDER.size() : idx;
    }

    private static BigDecimal money(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    record SourcePick(RobinhoodRhDailySnapshot snapshot, String basis) {}
}
