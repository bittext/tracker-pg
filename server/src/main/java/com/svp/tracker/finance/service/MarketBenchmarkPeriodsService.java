package com.svp.tracker.finance.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Weekly and monthly percent moves of the S&P 500, NASDAQ 100 and semiconductors (SMH) from Yahoo daily
 * closes: last close in the period against the last close before it (Friday against the prior Friday).
 */
@Service
@Slf4j
public class MarketBenchmarkPeriodsService {

    public static final String SPX = "^GSPC";
    public static final String NDX = "^NDX";
    public static final String SMH = "SMH";

    private static final String CHART_URL =
            "https://query1.finance.yahoo.com/v8/finance/chart/%s"
                    + "?period1=%d&period2=%d&interval=1d&includeAdjustedClose=true";
    private static final String USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    + "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    private static final Duration CACHE_TTL = Duration.ofHours(1);
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(15);

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient =
            HttpClient.newBuilder().connectTimeout(REQUEST_TIMEOUT).build();
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(Instant at, TreeMap<LocalDate, BigDecimal> closes) {}

    /** Percent move for the week starting {@code monday}; null when the market was closed all week. */
    public Double weekPct(String symbol, LocalDate monday) {
        return pct(symbol, monday, monday.plusDays(6));
    }

    /** Percent move for the calendar month containing {@code first}; null when there is no trading. */
    public Double monthPct(String symbol, LocalDate first) {
        return pct(symbol, first, first.plusMonths(1).minusDays(1));
    }

    /**
     * Percent move from the last close on or before {@code filingDate} to the close {@code tradingDays} sessions
     * later. Null when either close is missing.
     */
    public Double returnsAfter(String symbol, LocalDate filingDate, int tradingDays) {
        if (symbol == null || symbol.isBlank() || filingDate == null || tradingDays <= 0) {
            return null;
        }
        TreeMap<LocalDate, BigDecimal> closes = closesAcross(symbol, filingDate.getYear() - 1, filingDate.getYear() + 1);
        if (closes.isEmpty()) {
            return null;
        }
        Map.Entry<LocalDate, BigDecimal> start = closes.floorEntry(filingDate);
        if (start == null || start.getValue().signum() == 0) {
            return null;
        }
        Map.Entry<LocalDate, BigDecimal> cursor = start;
        for (int i = 0; i < tradingDays; i++) {
            Map.Entry<LocalDate, BigDecimal> next = closes.higherEntry(cursor.getKey());
            if (next == null) {
                return null;
            }
            cursor = next;
        }
        double move = cursor.getValue().doubleValue() / start.getValue().doubleValue() - 1.0;
        return Math.round(move * 1000.0) / 10.0;
    }

    private TreeMap<LocalDate, BigDecimal> closesAcross(String symbol, int fromYear, int toYear) {
        TreeMap<LocalDate, BigDecimal> all = new TreeMap<>();
        for (int year = fromYear; year <= toYear; year++) {
            all.putAll(closes(symbol, year));
        }
        return all;
    }

    private Double pct(String symbol, LocalDate from, LocalDate to) {
        TreeMap<LocalDate, BigDecimal> closes = closes(symbol, from.getYear());
        if (closes.isEmpty()) {
            return null;
        }
        Map.Entry<LocalDate, BigDecimal> last = closes.floorEntry(to);
        Map.Entry<LocalDate, BigDecimal> prior = closes.lowerEntry(from);
        if (last == null || prior == null || last.getKey().isBefore(from) || prior.getValue().signum() == 0) {
            return null;
        }
        double move = last.getValue().doubleValue() / prior.getValue().doubleValue() - 1.0;
        return Math.round(move * 1000.0) / 10.0;
    }

    private TreeMap<LocalDate, BigDecimal> closes(String symbol, int year) {
        String key = symbol + ":" + year;
        Cached hit = cache.get(key);
        if (hit != null && hit.at().plus(CACHE_TTL).isAfter(Instant.now())) {
            return hit.closes();
        }
        try {
            TreeMap<LocalDate, BigDecimal> fresh = fetch(symbol, year);
            if (!fresh.isEmpty()) {
                cache.put(key, new Cached(Instant.now(), fresh));
                return fresh;
            }
        } catch (Exception e) {
            log.warn("Market benchmark fetch failed for {} {}: {}", symbol, year, e.toString());
        }
        return hit != null ? hit.closes() : new TreeMap<>();
    }

    private TreeMap<LocalDate, BigDecimal> fetch(String symbol, int year) throws Exception {
        long period1 = LocalDate.of(year, 1, 1).minusDays(10).atStartOfDay(ZoneOffset.UTC).toEpochSecond();
        long period2 = LocalDate.of(year + 1, 1, 1).plusDays(1).atStartOfDay(ZoneOffset.UTC).toEpochSecond();
        String encoded = URLEncoder.encode(symbol, StandardCharsets.UTF_8).replace("+", "%20");
        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(String.format(Locale.ROOT, CHART_URL, encoded, period1, period2)))
                .GET()
                .timeout(REQUEST_TIMEOUT)
                .header("Accept", "application/json")
                .header("User-Agent", USER_AGENT)
                .build();
        HttpResponse<String> response =
                httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Yahoo chart HTTP " + response.statusCode());
        }
        return Sp500DailyBenchmarkService.parseCloses(objectMapper.readTree(response.body()));
    }
}
