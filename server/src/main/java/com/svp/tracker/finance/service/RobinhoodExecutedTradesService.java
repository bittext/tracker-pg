package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RobinhoodAgenticSyncedOrder;
import com.svp.tracker.finance.domain.RobinhoodRhDailyCaptureKind;
import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.dto.RobinhoodBrokerCloseDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerPnlDto;
import com.svp.tracker.finance.dto.RobinhoodExecutedTradeDto;
import com.svp.tracker.finance.dto.RobinhoodExecutedTradesDto;
import com.svp.tracker.finance.dto.RobinhoodRhDailyTradeDto;
import com.svp.tracker.finance.dto.RobinhoodRhPeriodAccountColumnDto;
import com.svp.tracker.finance.repository.RobinhoodAgenticSyncedOrderRepository;
import com.svp.tracker.finance.repository.RobinhoodRhDailySnapshotRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Year-long executed buy/sell list from synced Robinhood orders (filled only). */
@Service
@RequiredArgsConstructor
public class RobinhoodExecutedTradesService {

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");
    private static final List<String> PREFERRED_SUFFIX_ORDER =
            List.of("3370", "3550", "4123", "8696", "2835", "4190", "7581");
    /** Individual, Agentic, Ammu, Roth IRA — only these accounts appear on Trades. */
    private static final Set<String> TRADE_LIST_SUFFIXES = Set.of("3370", "3550", "8696", "2835");

    private final CurrentUserService currentUser;
    private final RobinhoodAgenticSyncedOrderRepository syncedOrderRepository;
    private final RobinhoodRhDailySnapshotRepository snapshotRepository;
    private final RobinhoodAccountTrackerConfigService accountTrackerConfigService;
    private final RobinhoodBrokerPnlTradesService brokerPnlService;

    @Transactional(readOnly = true)
    public RobinhoodExecutedTradesDto build(int year) {
        return buildForOwner(currentUser.requireUserId(), year);
    }

    @Transactional(readOnly = true)
    public RobinhoodExecutedTradesDto buildForOwner(long ownerUserId, int year) {
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate yearEnd = LocalDate.of(year, 12, 31);

        Map<String, WorkingTrade> unique = new LinkedHashMap<>();
        Set<String> suffixes = new LinkedHashSet<>();
        Set<String> tradedSymbols = new LinkedHashSet<>();
        for (String pinned : TRADE_LIST_SUFFIXES) {
            if (accountTrackerConfigService.isDailyTrackerSuffix(ownerUserId, pinned)) {
                suffixes.add(pinned);
            }
        }
        for (RobinhoodAgenticSyncedOrder order :
                syncedOrderRepository.findByOwnerUserIdOrderByUpdatedAtRhDescCreatedAtRhDesc(ownerUserId)) {
            if (!isExecutedTrade(order.getState())) {
                continue;
            }
            String suffix = lastFour(order.getAccountNumber());
            if (suffix == null
                    || !TRADE_LIST_SUFFIXES.contains(suffix)
                    || !accountTrackerConfigService.isDailyTrackerSuffix(ownerUserId, suffix)) {
                continue;
            }
            Instant executedAt = order.getUpdatedAtRh() != null ? order.getUpdatedAtRh() : order.getCreatedAtRh();
            if (executedAt == null) {
                continue;
            }
            BigDecimal qty = order.getQuantity();
            BigDecimal price = order.getAveragePrice() != null ? order.getAveragePrice() : order.getLimitPrice();
            rememberTrade(
                    unique,
                    new WorkingTrade(
                            order.getSymbol(),
                            order.getSide(),
                            order.getOrderType(),
                            qty,
                            price,
                            notional(order.getSymbol(), qty, price, order.getSide(), order.getOrderType()),
                            order.getState(),
                            executedAt,
                            executedAt.atZone(CENTRAL).toLocalDate(),
                            suffix,
                            RobinhoodRhDailyTrackerAccountPolicy.displayLabel(suffix)));
        }
        for (RobinhoodRhDailySnapshot snap :
                snapshotRepository.findByOwnerUserIdAndSnapshotDateBetweenOrderBySnapshotDateDescAccountSuffixAsc(
                        ownerUserId, yearStart, yearEnd)) {
            if (!RobinhoodRhDailyCaptureKind.SCHEDULED.equals(snap.getCaptureKind())) {
                continue;
            }
            String suffix = snap.getAccountSuffix() == null ? null : snap.getAccountSuffix().trim();
            if (suffix == null
                    || !TRADE_LIST_SUFFIXES.contains(suffix)
                    || !accountTrackerConfigService.isDailyTrackerSuffix(ownerUserId, suffix)) {
                continue;
            }
            for (RobinhoodRhDailyTradeDto trade : RobinhoodRhSnapshotTradeReader.read(snap.getTradesJson())) {
                if (!isExecutedTrade(trade.state())) {
                    continue;
                }
                Instant executedAt = trade.executedAt();
                if (executedAt == null) {
                    continue;
                }
                String tradeSuffix = trade.accountSuffix() == null || trade.accountSuffix().isBlank()
                        ? suffix
                        : trade.accountSuffix().trim();
                if (!TRADE_LIST_SUFFIXES.contains(tradeSuffix)) {
                    continue;
                }
                rememberTrade(
                        unique,
                        new WorkingTrade(
                                trade.symbol(),
                                trade.side(),
                                trade.orderType(),
                                trade.quantity(),
                                trade.averagePrice() != null ? trade.averagePrice() : trade.limitPrice(),
                                notional(
                                        trade.symbol(),
                                        trade.quantity(),
                                        trade.averagePrice() != null ? trade.averagePrice() : trade.limitPrice(),
                                        trade.side(),
                                        trade.orderType()),
                                trade.state(),
                                executedAt,
                                executedAt.atZone(CENTRAL).toLocalDate(),
                                tradeSuffix,
                                RobinhoodRhDailyTrackerAccountPolicy.displayLabel(tradeSuffix)));
            }
        }
        List<WorkingTrade> history = new ArrayList<>(unique.values());
        history.sort(Comparator.comparing(WorkingTrade::executedAt, Comparator.nullsLast(Comparator.naturalOrder())));

        Map<String, ArrayDeque<Lot>> books = new HashMap<>();
        List<RobinhoodExecutedTradeDto> trades = new ArrayList<>();
        for (WorkingTrade row : history) {
            RealizedPnl realized = null;
            String side = row.side() == null ? "" : row.side().trim().toLowerCase(Locale.ROOT);
            String bookKey = fifoKey(row.suffix(), row.symbol());
            if (side.equals("buy") || side.startsWith("buy")) {
                addLot(
                        books.computeIfAbsent(bookKey, k -> new ArrayDeque<>()),
                        row.symbol(),
                        row.qty(),
                        row.price(),
                        row.executedAt());
            } else if (side.equals("sell") || side.startsWith("sell")) {
                realized = consumeSell(
                        books.computeIfAbsent(bookKey, k -> new ArrayDeque<>()),
                        row.symbol(),
                        row.qty(),
                        row.price());
            }
            if (row.tradeDate().isBefore(yearStart) || row.tradeDate().isAfter(yearEnd)) {
                continue;
            }
            String ticker = underlyingSymbol(row.symbol());
            if (ticker != null) {
                tradedSymbols.add(ticker);
            }
            trades.add(new RobinhoodExecutedTradeDto(
                    row.symbol(),
                    row.side(),
                    row.orderType(),
                    row.qty(),
                    scaleMoney(row.price()),
                    row.notional(),
                    row.state(),
                    row.executedAt(),
                    row.suffix(),
                    row.label(),
                    realized == null ? null : realized.pnl(),
                    realized == null ? null : realized.percent(),
                    null,
                    realized == null ? null : realized.firstBuyAt(),
                    realized == null ? null : realized.lastBuyAt()));
        }
        trades.sort(Comparator.comparing(
                RobinhoodExecutedTradeDto::executedAt, Comparator.nullsLast(Comparator.naturalOrder())));

        List<RobinhoodRhPeriodAccountColumnDto> accounts = orderSuffixes(suffixes).stream()
                .map(s -> new RobinhoodRhPeriodAccountColumnDto(
                        s, RobinhoodRhDailyTrackerAccountPolicy.displayLabel(s)))
                .toList();

        List<String> symbolChoices = tradedSymbols.stream().sorted().toList();
        String note = trades.isEmpty()
                ? "No filled buys or sells in " + year + " yet. Sync Robinhood orders from Finance if this looks short."
                : "Filled buys and sells, newest first — live synced orders plus fills frozen on each Daily Tracker close. "
                        + "Times are America/Chicago. Individual, Agentic, Ammu's, and Roth IRA accounts. "
                        + "Same-day hops stay listed even after the position is gone. "
                        + "Sell gain/loss is FIFO against earlier buys on the same account and symbol.";
        return new RobinhoodExecutedTradesDto(year, note, accounts, symbolChoices, trades, null);
    }

    /**
     * Ledger view: the same fills, with gain/loss taken from Robinhood's realized P&L instead of the
     * FIFO estimate. Runs outside a transaction because the Robinhood pull can take a while.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RobinhoodExecutedTradesDto attachBroker(RobinhoodExecutedTradesDto base, boolean refresh) {
        RobinhoodBrokerPnlDto broker = brokerPnlService.fetch(currentUser.requireUserId(), base.year(), refresh);
        return withBroker(base, broker);
    }

    /**
     * Puts a failed or skipped order sync at the front of the note. A successful sync adds nothing,
     * but a failed one means the list may be missing recent fills, which the user must be told.
     */
    public static RobinhoodExecutedTradesDto withSyncNotes(RobinhoodExecutedTradesDto base, List<String> syncNotes) {
        List<String> problems = syncNotes == null
                ? List.of()
                : syncNotes.stream()
                        .filter(n -> n != null && n.startsWith("Live sync"))
                        .toList();
        if (problems.isEmpty()) {
            return base;
        }
        String warning = "Latest orders were not pulled: " + String.join(" ", problems);
        String note = base.note() == null || base.note().isBlank() ? warning : warning + " " + base.note();
        return new RobinhoodExecutedTradesDto(
                base.year(), note, base.accounts(), base.tradedSymbols(), base.trades(), base.broker());
    }

    static RobinhoodExecutedTradesDto withBroker(RobinhoodExecutedTradesDto base, RobinhoodBrokerPnlDto broker) {
        if (!broker.available()) {
            return new RobinhoodExecutedTradesDto(
                    base.year(),
                    unavailableNote(base, broker),
                    base.accounts(),
                    base.tradedSymbols(),
                    base.trades(),
                    broker);
        }
        List<RobinhoodExecutedTradeDto> fills = base.trades();
        List<LedgerFill> ledger = new ArrayList<>();
        for (int i = 0; i < fills.size(); i++) {
            RobinhoodExecutedTradeDto t = fills.get(i);
            ledger.add(new LedgerFill(
                    i, t.accountSuffix(), underlyingSymbol(t.symbol()), t.side(), t.executedAt(), t.quantity()));
        }
        BrokerMatch match = matchCloses(ledger, broker.closes());
        List<RobinhoodExecutedTradeDto> rows = new ArrayList<>(fills.size());
        for (int i = 0; i < fills.size(); i++) {
            RobinhoodExecutedTradeDto t = fills.get(i);
            BigDecimal pnl = match.pnlByFill().get(i);
            rows.add(new RobinhoodExecutedTradeDto(
                    t.symbol(),
                    t.side(),
                    t.orderType(),
                    t.quantity(),
                    t.averagePrice(),
                    t.notional(),
                    t.state(),
                    t.executedAt(),
                    t.accountSuffix(),
                    t.accountLabel(),
                    // FIFO estimate stays for the other panels that read this endpoint; the ledger
                    // uses brokerRealizedPnl.
                    t.realizedPnl(),
                    t.realizedPnlPercent(),
                    pnl == null ? null : pnl.setScale(2, RoundingMode.HALF_UP),
                    t.firstBuyAt(),
                    t.lastBuyAt()));
        }
        List<RobinhoodBrokerCloseDto> enriched = new ArrayList<>(match.closes().size());
        for (int i = 0; i < match.closes().size(); i++) {
            enriched.add(withFillDetail(match.closes().get(i), match.fillByClose().get(i), fills));
        }
        Set<String> symbols = new LinkedHashSet<>(base.tradedSymbols());
        for (RobinhoodBrokerCloseDto c : enriched) {
            String ticker = underlyingSymbol(c.symbol());
            if (ticker != null) {
                symbols.add(ticker);
            }
        }
        RobinhoodBrokerPnlDto marked = new RobinhoodBrokerPnlDto(
                true,
                broker.pulledAt(),
                broker.total(),
                broker.closings(),
                broker.reconciled(),
                broker.warnings(),
                enriched,
                broker.accounts());
        String note = "Filled buys and sells, newest first — live synced orders plus fills frozen on each Daily "
                + "Tracker close. Times are America/Chicago. Individual, Agentic, Ammu's, and Roth IRA accounts. "
                + "Gains, losses and net are Robinhood's own realized P&L for stocks and options "
                + (broker.reconciled() ? "(reconciled to Robinhood's window totals). " : "(see warnings). ")
                + "Event contracts are not included, same as Robinhood's realized figure. "
                + "Closings with no fill in this list (for example options that expired) are added as their own rows.";
        return new RobinhoodExecutedTradesDto(
                base.year(),
                base.trades().isEmpty() && enriched.isEmpty() ? base.note() : note,
                base.accounts(),
                symbols.stream().sorted().toList(),
                rows,
                marked);
    }

    /**
     * Adds the buys behind a close, the fill's full symbol and order type, and, when Robinhood did
     * not say, whether it was an option.
     */
    static RobinhoodBrokerCloseDto withFillDetail(
            RobinhoodBrokerCloseDto close, int fillIndex, List<RobinhoodExecutedTradeDto> fills) {
        if (fillIndex < 0 || fillIndex >= fills.size()) {
            return close;
        }
        RobinhoodExecutedTradeDto fill = fills.get(fillIndex);
        String type = close.assetType();
        if (type == null && fill.symbol() != null && !fill.symbol().isBlank()) {
            type = isOptionSymbol(fill.symbol()) ? "option" : "stock";
        }
        return new RobinhoodBrokerCloseDto(
                close.executedAt(),
                close.accountSuffix(),
                close.accountLabel(),
                close.symbol(),
                close.side(),
                close.quantity(),
                close.realizedPnl(),
                close.matched(),
                close.price(),
                type,
                fill.firstBuyAt(),
                fill.lastBuyAt(),
                fill.symbol(),
                fill.orderType());
    }

    private static String unavailableNote(RobinhoodExecutedTradesDto base, RobinhoodBrokerPnlDto broker) {
        String reason = broker.warnings().isEmpty() ? "" : " (" + broker.warnings().get(0) + ")";
        return "Filled buys and sells, newest first. Robinhood's realized P&L could not be loaded" + reason
                + ", so gains, losses and net are not shown. Refresh to try again.";
    }

    /** How close in time a Robinhood closing trade must be to a listed fill to be matched with it. */
    static final Duration MATCH_WINDOW = Duration.ofMinutes(10);

    record LedgerFill(int index, String suffix, String underlying, String side, Instant at, BigDecimal quantity) {}

    /** {@code fillByClose.get(i)} is the ledger index the i-th close was folded into, or -1. */
    record BrokerMatch(
            Map<Integer, BigDecimal> pnlByFill, List<RobinhoodBrokerCloseDto> closes, List<Integer> fillByClose) {}

    /**
     * Folds each Robinhood closing trade into the listed sell it belongs to: same account, same
     * underlying, within {@link #MATCH_WINDOW}. A matching quantity wins, then the nearest time.
     * Sells are preferred; a fill with no side (stored option legs) is only used when no sell fits
     * and the quantity is equal. Closings left over come back with {@code matched=false}.
     */
    static BrokerMatch matchCloses(List<LedgerFill> fills, List<RobinhoodBrokerCloseDto> closes) {
        Map<Integer, BigDecimal> pnlByFill = new HashMap<>();
        List<RobinhoodBrokerCloseDto> out = new ArrayList<>(closes.size());
        List<Integer> fillByClose = new ArrayList<>(closes.size());
        for (RobinhoodBrokerCloseDto close : closes) {
            LedgerFill best = null;
            int bestRank = Integer.MAX_VALUE;
            long bestGap = Long.MAX_VALUE;
            for (LedgerFill fill : fills) {
                if (fill.at() == null
                        || close.executedAt() == null
                        || !java.util.Objects.equals(fill.suffix(), close.accountSuffix())
                        || fill.underlying() == null
                        || !fill.underlying().equals(underlyingSymbol(close.symbol()))) {
                    continue;
                }
                String side = fill.side() == null ? "" : fill.side().trim().toLowerCase(Locale.ROOT);
                if (side.startsWith("buy")) {
                    continue;
                }
                boolean sell = side.startsWith("sell");
                boolean sameQty = fill.quantity() != null
                        && close.quantity() != null
                        && fill.quantity().compareTo(close.quantity()) == 0;
                if (!sell && !sameQty) {
                    continue;
                }
                long gap = Math.abs(Duration.between(fill.at(), close.executedAt()).toMillis());
                if (gap > MATCH_WINDOW.toMillis()) {
                    continue;
                }
                int rank = (sell ? 0 : 2) + (sameQty ? 0 : 1);
                if (rank < bestRank || (rank == bestRank && gap < bestGap)) {
                    best = fill;
                    bestRank = rank;
                    bestGap = gap;
                }
            }
            if (best != null) {
                pnlByFill.merge(best.index(), close.realizedPnl(), BigDecimal::add);
            }
            out.add(new RobinhoodBrokerCloseDto(
                    close.executedAt(),
                    close.accountSuffix(),
                    close.accountLabel(),
                    close.symbol(),
                    close.side(),
                    close.quantity(),
                    close.realizedPnl(),
                    best != null,
                    close.price(),
                    close.assetType(),
                    close.firstBuyAt(),
                    close.lastBuyAt(),
                    close.fillSymbol(),
                    close.orderType()));
            fillByClose.add(best == null ? -1 : best.index());
        }
        return new BrokerMatch(pnlByFill, out, fillByClose);
    }

    static boolean isExecutedTrade(String state) {
        if (state == null) {
            return false;
        }
        String s = state.trim().toLowerCase(Locale.ROOT);
        return s.equals("filled")
                || s.equals("partially_filled")
                || s.equals("completed")
                || s.equals("executed")
                || (s.contains("fill") && !s.contains("cancel") && !s.contains("reject"));
    }

    static String lastFour(String accountNumber) {
        if (accountNumber == null) {
            return null;
        }
        String digits = accountNumber.replaceAll("\\D", "");
        if (digits.length() < 4) {
            return null;
        }
        return digits.substring(digits.length() - 4);
    }

    static String underlyingSymbol(String symbol) {
        if (symbol == null || symbol.isBlank()) {
            return null;
        }
        String trimmed = symbol.trim();
        int space = trimmed.indexOf(' ');
        String ticker = (space < 0 ? trimmed : trimmed.substring(0, space)).toUpperCase(Locale.ROOT);
        return ticker.isBlank() ? null : ticker;
    }

    static boolean isOptionSymbol(String symbol) {
        if (symbol == null || symbol.isBlank()) {
            return false;
        }
        String s = symbol.trim().toUpperCase(Locale.ROOT);
        if (s.contains(" CALL") || s.contains(" PUT") || s.contains(" $")) {
            return true;
        }
        String compact = s.replace(" ", "");
        return compact.matches("[A-Z]{1,6}\\d{6}[CP]\\d{8}");
    }

    static boolean isTickerOnly(String symbol) {
        String ticker = underlyingSymbol(symbol);
        if (ticker == null || symbol == null) {
            return false;
        }
        return ticker.equals(symbol.trim().toUpperCase(Locale.ROOT));
    }

    static boolean isWholeQuantity(BigDecimal quantity) {
        if (quantity == null) {
            return false;
        }
        return quantity.stripTrailingZeros().scale() <= 0;
    }

    /**
     * Option cash is premium × 100. Labels like {@code MRNA $155 CALL} are enough. Stored option
     * fills from Robinhood still arrive as the ticker plus a missing side (the side lives on the
     * option leg), so those are treated as contracts too.
     */
    static boolean isOptionTrade(String symbol, String side, BigDecimal quantity, String orderType) {
        if (isOptionSymbol(symbol)) {
            return true;
        }
        if (!isTickerOnly(symbol) || !isWholeQuantity(quantity)) {
            return false;
        }
        String s = side == null ? "" : side.trim().toLowerCase(Locale.ROOT).replace(' ', '_');
        if (s.contains("to_open") || s.contains("to_close") || s.equals("bto") || s.equals("btc")
                || s.equals("sto") || s.equals("stc")) {
            return true;
        }
        String type = orderType == null ? "" : orderType.trim().toLowerCase(Locale.ROOT);
        return s.isEmpty() && (type.equals("limit") || type.equals("market"));
    }

    static BigDecimal notional(String symbol, BigDecimal quantity, BigDecimal price) {
        return notional(symbol, quantity, price, null, null);
    }

    static BigDecimal notional(
            String symbol, BigDecimal quantity, BigDecimal price, String side, String orderType) {
        if (quantity == null || price == null) {
            return null;
        }
        BigDecimal raw = quantity.multiply(price);
        if (isOptionTrade(symbol, side, quantity, orderType)) {
            raw = raw.multiply(BigDecimal.valueOf(100));
        }
        return raw.setScale(2, RoundingMode.HALF_UP);
    }

    private static List<String> orderSuffixes(Set<String> suffixes) {
        List<String> out = new ArrayList<>();
        for (String preferred : PREFERRED_SUFFIX_ORDER) {
            if (suffixes.contains(preferred)) {
                out.add(preferred);
            }
        }
        suffixes.stream().filter(s -> !out.contains(s)).sorted().forEach(out::add);
        return out;
    }

    static void addLot(ArrayDeque<Lot> lots, String symbol, BigDecimal quantity, BigDecimal price) {
        addLot(lots, symbol, quantity, price, null);
    }

    /** {@code openedAt} is when the buy filled, so a later sell can report how long it was held. */
    static void addLot(
            ArrayDeque<Lot> lots, String symbol, BigDecimal quantity, BigDecimal price, Instant openedAt) {
        if (lots == null || quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0 || price == null) {
            return;
        }
        BigDecimal cost = notional(symbol, quantity, price);
        if (cost == null) {
            return;
        }
        BigDecimal unit = cost.divide(quantity, 8, RoundingMode.HALF_UP);
        lots.addLast(new Lot(quantity, unit, openedAt));
    }

    static RealizedPnl consumeSell(ArrayDeque<Lot> lots, String symbol, BigDecimal sellQty, BigDecimal sellPrice) {
        if (lots == null
                || sellQty == null
                || sellQty.compareTo(BigDecimal.ZERO) <= 0
                || sellPrice == null) {
            return new RealizedPnl(null, null);
        }
        BigDecimal remaining = sellQty;
        BigDecimal cost = BigDecimal.ZERO;
        BigDecimal matched = BigDecimal.ZERO;
        Instant firstBuy = null;
        Instant lastBuy = null;
        while (remaining.compareTo(BigDecimal.ZERO) > 0 && !lots.isEmpty()) {
            Lot lot = lots.removeFirst();
            BigDecimal take = lot.quantity().min(remaining);
            cost = cost.add(take.multiply(lot.unitCost()));
            matched = matched.add(take);
            if (lot.openedAt() != null) {
                if (firstBuy == null || lot.openedAt().isBefore(firstBuy)) {
                    firstBuy = lot.openedAt();
                }
                if (lastBuy == null || lot.openedAt().isAfter(lastBuy)) {
                    lastBuy = lot.openedAt();
                }
            }
            BigDecimal leftover = lot.quantity().subtract(take);
            if (leftover.compareTo(BigDecimal.ZERO) > 0) {
                lots.addFirst(new Lot(leftover, lot.unitCost(), lot.openedAt()));
            }
            remaining = remaining.subtract(take);
        }
        if (matched.compareTo(BigDecimal.ZERO) <= 0) {
            return new RealizedPnl(null, null);
        }
        BigDecimal proceeds = notional(symbol, matched, sellPrice);
        if (proceeds == null) {
            return new RealizedPnl(null, null);
        }
        BigDecimal pnl = proceeds.subtract(cost).setScale(2, RoundingMode.HALF_UP);
        BigDecimal percent = null;
        if (cost.compareTo(BigDecimal.ZERO) != 0) {
            percent = pnl.divide(cost, 6, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(1, RoundingMode.HALF_UP);
        }
        return new RealizedPnl(pnl, percent, firstBuy, lastBuy);
    }

    private static void rememberTrade(Map<String, WorkingTrade> unique, WorkingTrade row) {
        String key = tradeKey(row);
        WorkingTrade existing = unique.get(key);
        if (existing == null || richerTrade(row, existing)) {
            unique.put(key, row);
        }
    }

    static boolean richerTrade(WorkingTrade candidate, WorkingTrade existing) {
        int candidateScore = optionDetailScore(candidate.symbol());
        int existingScore = optionDetailScore(existing.symbol());
        if (candidateScore != existingScore) {
            return candidateScore > existingScore;
        }
        boolean candidateSide = candidate.side() != null && !candidate.side().isBlank();
        boolean existingSide = existing.side() != null && !existing.side().isBlank();
        return candidateSide && !existingSide;
    }

    static int optionDetailScore(String symbol) {
        if (isOptionSymbol(symbol)) {
            return 2;
        }
        if (symbol != null && symbol.trim().contains(" ")) {
            return 1;
        }
        return 0;
    }

    static String tradeKey(WorkingTrade row) {
        return tradeKey(row.suffix(), row.symbol(), row.qty(), row.price(), row.executedAt());
    }

    static String tradeKey(String suffix, String symbol, BigDecimal qty, BigDecimal price, Instant executedAt) {
        String second = "";
        if (executedAt != null) {
            second = Instant.ofEpochSecond(executedAt.getEpochSecond()).toString();
        }
        String qtyText = qty == null ? "" : qty.stripTrailingZeros().toPlainString();
        String priceText = "";
        if (price != null) {
            priceText = price.setScale(2, RoundingMode.HALF_UP).toPlainString();
        }
        String under = underlyingSymbol(symbol);
        return String.join(
                "|",
                suffix == null ? "" : suffix,
                under == null ? "" : under,
                qtyText,
                priceText,
                second);
    }

    private static String fifoKey(String suffix, String symbol) {
        return (suffix == null ? "" : suffix)
                + "\0"
                + (symbol == null ? "" : symbol.trim().toUpperCase(Locale.ROOT));
    }

    private static BigDecimal scaleMoney(BigDecimal v) {
        return v == null ? null : v.setScale(2, RoundingMode.HALF_UP);
    }

    record WorkingTrade(
            String symbol,
            String side,
            String orderType,
            BigDecimal qty,
            BigDecimal price,
            BigDecimal notional,
            String state,
            Instant executedAt,
            LocalDate tradeDate,
            String suffix,
            String label) {}

    record Lot(BigDecimal quantity, BigDecimal unitCost, Instant openedAt) {}

    /** {@code firstBuyAt} / {@code lastBuyAt}: oldest and newest buy the sell was matched against. */
    record RealizedPnl(BigDecimal pnl, BigDecimal percent, Instant firstBuyAt, Instant lastBuyAt) {
        RealizedPnl(BigDecimal pnl, BigDecimal percent) {
            this(pnl, percent, null, null);
        }
    }

}
