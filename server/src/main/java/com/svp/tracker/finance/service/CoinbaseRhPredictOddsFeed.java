package com.svp.tracker.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Component;

/** Coinbase Exchange public market data (no key). Same host the BTC 15-minute page already uses. */
@Component
public class CoinbaseRhPredictOddsFeed implements RhPredictOddsFeed {

    private static final String BASE = "https://api.exchange.coinbase.com/products/BTC-USD";
    /** Coinbase returns at most 300 candles per call. */
    private static final int LOOKBACK_HOURS = 299;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    @Override
    public List<Double> hourlyCloses() {
        Instant end = Instant.now();
        Instant start = end.minus(Duration.ofHours(LOOKBACK_HOURS));
        JsonNode root = getJson(BASE + "/candles?granularity=3600&start=" + start + "&end=" + end);
        List<JsonNode> rows = new ArrayList<>();
        if (root.isArray()) {
            for (JsonNode row : root) {
                if (row.isArray() && row.size() >= 5) {
                    rows.add(row);
                }
            }
        }
        rows.sort(Comparator.comparingLong(row -> row.get(0).asLong()));
        List<Double> closes = new ArrayList<>(rows.size());
        for (JsonNode row : rows) {
            closes.add(row.get(4).asDouble());
        }
        return closes;
    }

    @Override
    public double spot() {
        JsonNode root = getJson(BASE + "/ticker");
        double price = root.path("price").asDouble(0);
        if (price <= 0) {
            throw new IllegalStateException("BTC ticker had no price");
        }
        return price;
    }

    private JsonNode getJson(String url) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .GET()
                    .timeout(Duration.ofSeconds(15))
                    .header("Accept", "application/json")
                    .header("User-Agent", "tracker-pg/predict-odds")
                    .build();
            HttpResponse<String> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("BTC price feed returned HTTP " + response.statusCode());
            }
            return objectMapper.readTree(response.body());
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("BTC price feed was interrupted", ex);
        } catch (Exception ex) {
            throw new IllegalStateException("BTC price feed could not be read", ex);
        }
    }
}
