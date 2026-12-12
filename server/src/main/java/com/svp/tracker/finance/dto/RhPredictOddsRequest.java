package com.svp.tracker.finance.dto;

import java.time.LocalDate;
import java.util.List;

/** Inputs for the BTC "price at 5 PM ET" odds panel. Prices are in cents. */
public record RhPredictOddsRequest(
        List<Contract> contracts,
        LocalDate settleDate,
        int settleHourEt,
        double feeCents,
        double minEdgeCents,
        Double bankroll,
        double maxFraction,
        double volMultiplier) {

    public record Contract(
            String kind, Double strike, Double low, Double high, Double yesPriceCents, Double noPriceCents) {}

    /**
     * Compact query form: {@code above:48000[:yes[:no]]}, {@code below:46500:15},
     * {@code between:46800-48000:35}. Prices are cents; commas in numbers are ignored.
     */
    public static Contract parseContract(String text) {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("empty contract");
        }
        String[] parts = text.trim().replace(",", "").split(":", -1);
        if (parts.length < 2 || parts.length > 4) {
            throw new IllegalArgumentException("contract must look like above:48000:30 (got '" + text + "')");
        }
        String kind = parts[0].trim().toLowerCase();
        Double strike = null;
        Double low = null;
        Double high = null;
        switch (kind) {
            case "above", "below" -> strike = number(parts[1], "strike");
            case "between" -> {
                String[] range = parts[1].split("-", -1);
                if (range.length != 2) {
                    throw new IllegalArgumentException("between needs low-high, like between:46800-48000");
                }
                low = number(range[0], "low");
                high = number(range[1], "high");
            }
            default -> throw new IllegalArgumentException("unknown kind '" + parts[0] + "'; use above, below or between");
        }
        Double yes = parts.length > 2 ? optional(parts[2], "yes price") : null;
        Double no = parts.length > 3 ? optional(parts[3], "no price") : null;
        return new Contract(kind, strike, low, high, yes, no);
    }

    private static Double optional(String raw, String name) {
        return raw == null || raw.isBlank() ? null : number(raw, name);
    }

    private static Double number(String raw, String name) {
        try {
            double value = Double.parseDouble(raw.trim());
            if (!Double.isFinite(value) || value < 0) {
                throw new IllegalArgumentException(name + " must be a positive number");
            }
            return value;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException(name + " is not a number: '" + raw + "'");
        }
    }
}
