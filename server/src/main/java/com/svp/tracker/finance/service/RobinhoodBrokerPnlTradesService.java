package com.svp.tracker.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.svp.tracker.config.RobinhoodAgenticProperties;
import com.svp.tracker.finance.domain.RobinhoodAgenticConnection;
import com.svp.tracker.finance.dto.RobinhoodBrokerAccountPnlDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerCloseDto;
import com.svp.tracker.finance.dto.RobinhoodBrokerPnlDto;
import com.svp.tracker.finance.repository.RobinhoodAgenticConnectionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Per-closing-trade realized P&L for the Trades ledger, pulled from Robinhood's own P&L hub
 * (Individual, Agentic, Ammu, Roth IRA). Event contracts are not included, matching Robinhood's
 * realized total. Results are cached briefly because the pull pages through Robinhood's history.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class RobinhoodBrokerPnlTradesService {

    static final Duration CACHE_TTL = Duration.ofMinutes(15);
    private static final List<String> LEDGER_SUFFIXES = List.of("3370", "3550", "8696", "2835");

    private final RobinhoodAgenticProperties agenticProps;
    private final RobinhoodAgenticConnectionRepository connectionRepository;
    private final RobinhoodAgenticTokenService tokenService;

    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(Instant at, RobinhoodBrokerPnlDto value) {}

    /**
     * Robinhood closing trades for the year. Never throws: when Robinhood cannot be reached the
     * result has {@code available=false} so the ledger shows no figures instead of estimates.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RobinhoodBrokerPnlDto fetch(long owner, int year, boolean refresh) {
        String key = owner + ":" + year;
        Cached hit = cache.get(key);
        Instant now = Instant.now();
        if (!refresh && hit != null && Duration.between(hit.at(), now).compareTo(CACHE_TTL) < 0) {
            return hit.value();
        }
        if (!agenticProps.serviceConfigured()) {
            return unavailable(now, "Robinhood sync service is not configured.");
        }
        RobinhoodAgenticConnection conn = connectionRepository.findByOwnerUserId(owner).orElse(null);
        if (conn == null) {
            return unavailable(now, "Robinhood is not connected.");
        }
        try {
            JsonNode root = tokenService.fetchPnlTrades(conn, year, LEDGER_SUFFIXES);
            RobinhoodBrokerPnlDto parsed = parse(root, now);
            if (parsed.available()) {
                cache.put(key, new Cached(now, parsed));
            } else if (hit != null) {
                // Keep showing the last good pull rather than blanking the page on a hiccup.
                List<String> warnings = new ArrayList<>(parsed.warnings());
                warnings.add("Showing the Robinhood pull from " + hit.at() + "; refresh failed.");
                return new RobinhoodBrokerPnlDto(
                        true,
                        hit.value().pulledAt(),
                        hit.value().total(),
                        hit.value().closings(),
                        hit.value().reconciled(),
                        List.copyOf(warnings),
                        hit.value().closes(),
                        hit.value().accounts());
            }
            return parsed;
        } catch (Exception e) {
            String reason = describeFailure(e);
            log.warn("Robinhood closing-trade pull failed for user {} year {}: {}", owner, year, reason, e);
            if (hit != null) {
                return new RobinhoodBrokerPnlDto(
                        true,
                        hit.value().pulledAt(),
                        hit.value().total(),
                        hit.value().closings(),
                        hit.value().reconciled(),
                        List.of("Showing the Robinhood pull from " + hit.at() + "; refresh failed: " + reason),
                        hit.value().closes(),
                        hit.value().accounts());
            }
            return unavailable(now, "Could not load realized P&L from Robinhood: " + reason);
        }
    }

    /** The actual cause (HTTP status and sidecar detail, timeout, refused connection), kept short. */
    static String describeFailure(Throwable e) {
        String message = e.getMessage();
        if (message == null || message.isBlank()) {
            message = e.getClass().getSimpleName();
        }
        message = message.replaceAll("\\s+", " ").trim();
        return message.length() > 300 ? message.substring(0, 300) + "…" : message;
    }

    static RobinhoodBrokerPnlDto parse(JsonNode root, Instant pulledAt) {
        List<String> warnings = new ArrayList<>();
        if (root == null || root.isNull() || root.isMissingNode()) {
            return unavailable(pulledAt, "Robinhood returned no realized P&L.");
        }
        JsonNode warnNode = root.get("warnings");
        if (warnNode != null && warnNode.isArray()) {
            for (JsonNode w : warnNode) {
                if (w != null && w.isTextual() && !w.asText().isBlank()) {
                    warnings.add(w.asText());
                }
            }
        }
        List<RobinhoodBrokerCloseDto> closes = new ArrayList<>();
        List<RobinhoodBrokerAccountPnlDto> accountTotals = new ArrayList<>();
        boolean allReconciled = true;
        int accountCount = 0;
        JsonNode accounts = root.get("accounts");
        if (accounts != null && accounts.isArray()) {
            for (JsonNode acct : accounts) {
                String suffix = text(acct, "suffix");
                if (suffix == null) {
                    continue;
                }
                accountCount++;
                String label = text(acct, "label");
                if (label == null) {
                    label = suffix;
                }
                boolean acctReconciled = acct.path("reconciled").asBoolean(false);
                allReconciled &= acctReconciled;
                BigDecimal windowTotal = decimal(acct, "window_total");
                accountTotals.add(new RobinhoodBrokerAccountPnlDto(
                        suffix,
                        label,
                        windowTotal == null ? null : windowTotal.setScale(2, RoundingMode.HALF_UP),
                        decimal(acct, "window_rate"),
                        acct.path("window_closing_trades").asInt(0),
                        acctReconciled));
                JsonNode rows = acct.get("closes");
                if (rows == null || !rows.isArray()) {
                    continue;
                }
                for (JsonNode row : rows) {
                    BigDecimal realized = decimal(row, "realized");
                    Instant at = instant(text(row, "timestamp"));
                    if (realized == null || at == null) {
                        continue;
                    }
                    String symbol = text(row, "symbol");
                    closes.add(new RobinhoodBrokerCloseDto(
                            at,
                            suffix,
                            label,
                            symbol == null ? "" : symbol,
                            text(row, "side") == null ? "" : text(row, "side"),
                            decimal(row, "quantity"),
                            realized.setScale(2, RoundingMode.HALF_UP),
                            false,
                            decimal(row, "price"),
                            assetType(text(row, "asset_type")),
                            null,
                            null,
                            null,
                            null));
                }
            }
        }
        if (accountCount == 0) {
            warnings.add("Robinhood returned no accounts for realized P&L.");
            return new RobinhoodBrokerPnlDto(
                    false, pulledAt, BigDecimal.ZERO, 0, false, List.copyOf(warnings), List.of(), List.of());
        }
        closes.sort(Comparator.comparing(RobinhoodBrokerCloseDto::executedAt));
        BigDecimal total = closes.stream()
                .map(RobinhoodBrokerCloseDto::realizedPnl)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        return new RobinhoodBrokerPnlDto(
                true,
                pulledAt,
                total,
                closes.size(),
                allReconciled,
                List.copyOf(warnings),
                List.copyOf(closes),
                List.copyOf(accountTotals));
    }

    private static RobinhoodBrokerPnlDto unavailable(Instant at, String warning) {
        return new RobinhoodBrokerPnlDto(false, at, BigDecimal.ZERO, 0, false, List.of(warning), List.of(), List.of());
    }

    private static String assetType(String raw) {
        if (raw == null) {
            return null;
        }
        String v = raw.trim().toLowerCase(java.util.Locale.ROOT);
        return v.equals("stock") || v.equals("option") ? v : null;
    }

    private static Instant instant(String text) {
        if (text == null) {
            return null;
        }
        try {
            return Instant.parse(text);
        } catch (Exception e) {
            return null;
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode v = node == null ? null : node.get(field);
        if (v == null || v.isNull()) {
            return null;
        }
        String s = v.asText().trim();
        return s.isEmpty() ? null : s;
    }

    private static BigDecimal decimal(JsonNode node, String field) {
        String s = text(node, field);
        if (s == null) {
            return null;
        }
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
