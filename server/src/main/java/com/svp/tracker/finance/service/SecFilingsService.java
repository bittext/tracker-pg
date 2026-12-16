package com.svp.tracker.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.config.RobinhoodAgenticProperties;
import com.svp.tracker.finance.domain.FinanceCompanyResearch;
import com.svp.tracker.finance.domain.RobinhoodAgenticConnection;
import com.svp.tracker.finance.dto.SecFilingsDtos.Filing;
import com.svp.tracker.finance.dto.SecFilingsDtos.FilingBody;
import com.svp.tracker.finance.dto.SecFilingsDtos.FilingSection;
import com.svp.tracker.finance.dto.SecFilingsDtos.ImpactEvent;
import com.svp.tracker.finance.dto.SecFilingsDtos.ImpactReview;
import com.svp.tracker.finance.dto.SecFilingsDtos.RecentResponse;
import com.svp.tracker.finance.dto.SecFilingsDtos.SymbolFilingsResponse;
import com.svp.tracker.finance.dto.SecFilingsDtos.WatchSymbol;
import com.svp.tracker.finance.repository.FinanceCompanyResearchRepository;
import com.svp.tracker.finance.repository.RobinhoodAgenticConnectionRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * US SEC filings for Research: recent 10-K / 10-Q / 8-K for Watch symbols, plus how the stock tended to move after
 * the same form type in the past.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SecFilingsService {

    private static final ZoneId EASTERN = ZoneId.of("America/New_York");
    private static final List<String> DEFAULT_FORMS = List.of("10-K", "10-Q", "8-K");
    private static final Set<String> WATCH_STATUSES = Set.of("WATCHING", "CONSIDERING", "BOUGHT", "REVISIT");
    private static final List<String> PRESETS = List.of("AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "MRVL", "MU");

    private final CurrentUserService currentUser;
    private final RobinhoodAgenticProperties agenticProps;
    private final RobinhoodAgenticConnectionRepository connectionRepository;
    private final RobinhoodAgenticTokenService tokenService;
    private final FinanceCompanyResearchRepository researchRepository;
    private final MarketBenchmarkPeriodsService benchmarks;

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RecentResponse recent(String formsCsv, int limitPerSymbol) {
        long owner = currentUser.requireUserId();
        List<String> forms = parseForms(formsCsv);
        List<WatchSymbol> watched = watchedSymbols(owner);
        List<String> symbols = watched.stream().map(WatchSymbol::symbol).toList();
        if (symbols.isEmpty()) {
            symbols = PRESETS;
        }
        int cap = Math.max(1, Math.min(limitPerSymbol, 12));
        LocalDate since = LocalDate.now(EASTERN).minusYears(1);
        List<String> warnings = new ArrayList<>();
        List<Filing> filings = new ArrayList<>();
        RobinhoodAgenticConnection conn = requireConnection(owner, warnings);
        if (conn == null) {
            return new RecentResponse(false, watched, List.of(), warnings);
        }
        ExecutorService pool = Executors.newFixedThreadPool(Math.min(4, Math.max(1, symbols.size())));
        try {
            List<CompletableFuture<List<Filing>>> futures = new ArrayList<>();
            for (String symbol : symbols) {
                String sym = symbol;
                futures.add(CompletableFuture.supplyAsync(
                        () -> indexForSymbol(conn, sym, forms, since.toString(), null, null, warnings, cap), pool));
            }
            for (CompletableFuture<List<Filing>> future : futures) {
                filings.addAll(future.get(90, TimeUnit.SECONDS));
            }
        } catch (Exception e) {
            log.warn("SEC recent filings failed: {}", e.toString());
            warnings.add("Could not load some filings: " + rootMessage(e));
        } finally {
            pool.shutdownNow();
        }
        filings.sort(Comparator.comparing(Filing::dateFiled, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(Filing::symbol));
        if (filings.size() > 80) {
            filings = new ArrayList<>(filings.subList(0, 80));
        }
        return new RecentResponse(true, watched, filings, distinct(warnings));
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public SymbolFilingsResponse forSymbol(String symbol, String formsCsv, String since, String cursor) {
        long owner = currentUser.requireUserId();
        String ticker = normalizeSymbol(symbol);
        List<String> forms = parseForms(formsCsv);
        List<String> warnings = new ArrayList<>();
        RobinhoodAgenticConnection conn = requireConnection(owner, warnings);
        if (conn == null) {
            return new SymbolFilingsResponse(false, ticker, List.of(), null, warnings);
        }
        String sinceDate = since != null && !since.isBlank() ? since.trim() : LocalDate.now(EASTERN).minusYears(3).toString();
        try {
            JsonNode root = tokenService.fetchSecFilingIndex(conn, ticker, forms, sinceDate, null, cursor);
            List<Filing> filings = parseFilings(root, ticker);
            String next = text(root, "next");
            warnings.addAll(parseWarnings(root));
            return new SymbolFilingsResponse(true, ticker, filings, next, distinct(warnings));
        } catch (Exception e) {
            warnings.add(rootMessage(e));
            return new SymbolFilingsResponse(false, ticker, List.of(), null, distinct(warnings));
        }
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ImpactReview impact(String symbol, String formType, int limit) {
        long owner = currentUser.requireUserId();
        String ticker = normalizeSymbol(symbol);
        String form = (formType == null || formType.isBlank() ? "10-Q" : formType.trim()).toUpperCase(Locale.ROOT);
        int cap = Math.max(3, Math.min(limit, 24));
        List<String> warnings = new ArrayList<>();
        RobinhoodAgenticConnection conn = requireConnection(owner, warnings);
        if (conn == null) {
            return emptyImpact(ticker, form, warnings);
        }
        LocalDate since = LocalDate.now(EASTERN).minusYears(5);
        List<Filing> filings;
        try {
            JsonNode root = tokenService.fetchSecFilingIndex(conn, ticker, List.of(form), since.toString(), null, null);
            filings = parseFilings(root, ticker);
            warnings.addAll(parseWarnings(root));
        } catch (Exception e) {
            warnings.add(rootMessage(e));
            return emptyImpact(ticker, form, warnings);
        }
        LocalDate today = LocalDate.now(EASTERN);
        List<ImpactEvent> events = new ArrayList<>();
        for (Filing filing : filings) {
            if (events.size() >= cap) {
                break;
            }
            LocalDate filed = parseDate(filing.dateFiled());
            if (filed == null || !filed.isBefore(today.minusDays(1))) {
                // Skip today's or tomorrow's filings — not enough sessions to measure.
                continue;
            }
            Double r1 = benchmarks.returnsAfter(ticker, filed, 1);
            Double r5 = benchmarks.returnsAfter(ticker, filed, 5);
            Double r20 = benchmarks.returnsAfter(ticker, filed, 20);
            events.add(new ImpactEvent(
                    filing.filingId(), filing.dateFiled(), filing.formType(), r1, r5, r20, filing.edgarUrl()));
        }
        return summarize(ticker, form, events, warnings);
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public FilingBody body(String filingId, String section) {
        long owner = currentUser.requireUserId();
        List<String> warnings = new ArrayList<>();
        RobinhoodAgenticConnection conn = requireConnection(owner, warnings);
        if (conn == null) {
            return new FilingBody(false, filingId, section, List.of(), null, warnings);
        }
        try {
            JsonNode root = tokenService.fetchSecFiling(conn, filingId, section);
            warnings.addAll(parseWarnings(root));
            List<FilingSection> sections = new ArrayList<>();
            JsonNode toc = root.get("sections");
            if (toc != null && toc.isArray()) {
                for (JsonNode row : toc) {
                    String id = text(row, "id");
                    if (id != null) {
                        sections.add(new FilingSection(id, text(row, "title") == null ? id : text(row, "title")));
                    }
                }
            }
            return new FilingBody(true, filingId, section, sections, text(root, "text"), distinct(warnings));
        } catch (Exception e) {
            warnings.add(rootMessage(e));
            return new FilingBody(false, filingId, section, List.of(), null, distinct(warnings));
        }
    }

    private List<Filing> indexForSymbol(
            RobinhoodAgenticConnection conn,
            String symbol,
            List<String> forms,
            String since,
            String until,
            String cursor,
            List<String> warnings,
            int cap) {
        try {
            JsonNode root = tokenService.fetchSecFilingIndex(conn, symbol, forms, since, until, cursor);
            synchronized (warnings) {
                warnings.addAll(parseWarnings(root));
            }
            List<Filing> all = parseFilings(root, symbol);
            return all.size() <= cap ? all : all.subList(0, cap);
        } catch (Exception e) {
            synchronized (warnings) {
                warnings.add(symbol + ": " + rootMessage(e));
            }
            return List.of();
        }
    }

    private List<WatchSymbol> watchedSymbols(long owner) {
        List<WatchSymbol> out = new ArrayList<>();
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        for (FinanceCompanyResearch row : researchRepository.findByOwnerUserIdOrderByUpdatedAtDesc(owner)) {
            String symbol = normalizeSymbol(row.getSymbol());
            String status = row.getDecisionStatus() == null ? "" : row.getDecisionStatus().trim().toUpperCase(Locale.ROOT);
            if (symbol.isEmpty() || !WATCH_STATUSES.contains(status) || !seen.add(symbol)) {
                continue;
            }
            String name = row.getCompanyName() == null || row.getCompanyName().isBlank() ? symbol : row.getCompanyName();
            out.add(new WatchSymbol(symbol, name, status));
            if (out.size() >= 12) {
                break;
            }
        }
        return out;
    }

    private RobinhoodAgenticConnection requireConnection(long owner, List<String> warnings) {
        if (!agenticProps.serviceConfigured()) {
            warnings.add("Robinhood connection is not configured on this server.");
            return null;
        }
        return connectionRepository
                .findByOwnerUserId(owner)
                .orElseGet(() -> {
                    warnings.add("Connect Robinhood Agentic to load SEC filings.");
                    return null;
                });
    }

    private static List<Filing> parseFilings(JsonNode root, String symbol) {
        List<Filing> out = new ArrayList<>();
        if (root == null) {
            return out;
        }
        JsonNode rows = root.get("filings");
        if (rows == null || !rows.isArray()) {
            return out;
        }
        for (JsonNode row : rows) {
            String id = text(row, "filing_id");
            if (id == null) {
                continue;
            }
            String cik = text(row, "cik") == null ? "" : text(row, "cik");
            String accession = text(row, "accession_number") == null ? "" : text(row, "accession_number");
            out.add(new Filing(
                    id,
                    symbol,
                    text(row, "form_type") == null ? "" : text(row, "form_type"),
                    text(row, "description") == null ? "" : text(row, "description"),
                    text(row, "date_filed") == null ? "" : text(row, "date_filed"),
                    row.path("has_content").asBoolean(false),
                    cik,
                    accession,
                    edgarUrl(cik, accession, symbol)));
        }
        return out;
    }

    private static ImpactReview summarize(String symbol, String form, List<ImpactEvent> events, List<String> warnings) {
        if (events.isEmpty()) {
            warnings.add("No past " + form + " filings with enough trading days after them.");
            return emptyImpact(symbol, form, warnings);
        }
        Double avg1 = avg(events.stream().map(ImpactEvent::ret1d).toList());
        Double avg5 = avg(events.stream().map(ImpactEvent::ret5d).toList());
        Double avg20 = avg(events.stream().map(ImpactEvent::ret20d).toList());
        Double win1 = winRate(events.stream().map(ImpactEvent::ret1d).toList());
        Double win5 = winRate(events.stream().map(ImpactEvent::ret5d).toList());
        Double win20 = winRate(events.stream().map(ImpactEvent::ret20d).toList());
        return new ImpactReview(
                true,
                symbol,
                form,
                events.size(),
                avg1,
                avg5,
                avg20,
                win1,
                win5,
                win20,
                summaryText(symbol, form, events.size(), avg1, avg5, avg20, win5),
                events,
                distinct(warnings));
    }

    private static String summaryText(
            String symbol, String form, int n, Double avg1, Double avg5, Double avg20, Double win5) {
        String horizon = avg5 != null ? "5 sessions" : avg1 != null ? "the next session" : "20 sessions";
        Double focus = avg5 != null ? avg5 : avg1 != null ? avg1 : avg20;
        if (focus == null) {
            return symbol + " has " + n + " past " + form + " filings, but closes were missing for a clear read.";
        }
        String direction = focus >= 0 ? "up" : "down";
        String win = win5 == null ? "" : " It finished higher after " + Math.round(win5) + "% of those filings.";
        return "After the last " + n + " " + form + " filings, " + symbol + " was typically " + direction + " about "
                + formatPct(Math.abs(focus)) + " over " + horizon + "." + win
                + " Past moves are not a forecast.";
    }

    private static ImpactReview emptyImpact(String symbol, String form, List<String> warnings) {
        return new ImpactReview(
                false, symbol, form, 0, null, null, null, null, null, null, null, List.of(), distinct(warnings));
    }

    private static Double avg(List<Double> values) {
        List<Double> known = values.stream().filter(v -> v != null).toList();
        if (known.isEmpty()) {
            return null;
        }
        double sum = 0;
        for (Double v : known) {
            sum += v;
        }
        return Math.round((sum / known.size()) * 10.0) / 10.0;
    }

    private static Double winRate(List<Double> values) {
        List<Double> known = values.stream().filter(v -> v != null).toList();
        if (known.isEmpty()) {
            return null;
        }
        long wins = known.stream().filter(v -> v > 0).count();
        return Math.round((wins * 1000.0) / known.size()) / 10.0;
    }

    private static String edgarUrl(String cik, String accession, String symbol) {
        if (cik != null && !cik.isBlank() && accession != null && !accession.isBlank()) {
            String bareCik = cik.replaceFirst("^0+(?!$)", "");
            String folder = accession.replace("-", "");
            return "https://www.sec.gov/Archives/edgar/data/" + bareCik + "/" + folder + "/" + accession + "-index.htm";
        }
        String ticker = symbol == null ? "" : symbol.trim().toUpperCase(Locale.ROOT);
        return "https://www.sec.gov/edgar/search/#/entityName=" + ticker;
    }

    private static List<String> parseForms(String formsCsv) {
        if (formsCsv == null || formsCsv.isBlank()) {
            return DEFAULT_FORMS;
        }
        List<String> out = new ArrayList<>();
        for (String part : formsCsv.split(",")) {
            String form = part.trim().toUpperCase(Locale.ROOT);
            if (!form.isEmpty()) {
                out.add(form);
            }
        }
        return out.isEmpty() ? DEFAULT_FORMS : out;
    }

    private static String normalizeSymbol(String symbol) {
        return symbol == null ? "" : symbol.trim().toUpperCase(Locale.ROOT);
    }

    private static LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim().substring(0, Math.min(10, value.trim().length())));
        } catch (Exception e) {
            return null;
        }
    }

    private static List<String> parseWarnings(JsonNode root) {
        List<String> out = new ArrayList<>();
        if (root == null) {
            return out;
        }
        JsonNode warnings = root.get("warnings");
        if (warnings != null && warnings.isArray()) {
            for (JsonNode w : warnings) {
                if (w != null && w.isTextual() && !w.asText().isBlank()) {
                    out.add(w.asText());
                }
            }
        }
        return out;
    }

    private static List<String> distinct(List<String> warnings) {
        return warnings.stream().filter(w -> w != null && !w.isBlank()).distinct().toList();
    }

    private static String text(JsonNode node, String field) {
        if (node == null) {
            return null;
        }
        JsonNode v = node.get(field);
        if (v == null || v.isNull()) {
            return null;
        }
        String s = v.asText().trim();
        return s.isEmpty() ? null : s;
    }

    private static String formatPct(double value) {
        return String.format(Locale.US, "%.1f%%", value);
    }

    private static String rootMessage(Throwable e) {
        Throwable root = e;
        while (root.getCause() != null) {
            root = root.getCause();
        }
        String message = root.getMessage();
        return message == null || message.isBlank() ? e.getClass().getSimpleName() : message;
    }
}
