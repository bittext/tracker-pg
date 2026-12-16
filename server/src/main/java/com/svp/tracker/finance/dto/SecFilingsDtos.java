package com.svp.tracker.finance.dto;

import java.util.List;

/** SEC filing feeds for the Research tab: recent filings and how the stock moved after the same form before. */
public final class SecFilingsDtos {
    private SecFilingsDtos() {}

    public record WatchSymbol(String symbol, String name, String status) {}

    public record Filing(
            String filingId,
            String symbol,
            String formType,
            String description,
            String dateFiled,
            boolean hasContent,
            String cik,
            String accessionNumber,
            String edgarUrl) {}

    public record RecentResponse(
            boolean available, List<WatchSymbol> watched, List<Filing> filings, List<String> warnings) {}

    public record SymbolFilingsResponse(
            boolean available, String symbol, List<Filing> filings, String next, List<String> warnings) {}

    public record ImpactEvent(
            String filingId,
            String dateFiled,
            String formType,
            Double ret1d,
            Double ret5d,
            Double ret20d,
            String edgarUrl) {}

    /**
     * How this form type has tended to play out for the symbol: average and win-rate of 1 / 5 / 20 session moves
     * after past filings of the same kind.
     */
    public record ImpactReview(
            boolean available,
            String symbol,
            String formType,
            int sampleSize,
            Double avg1d,
            Double avg5d,
            Double avg20d,
            Double winRate1d,
            Double winRate5d,
            Double winRate20d,
            String summary,
            List<ImpactEvent> events,
            List<String> warnings) {}

    public record FilingBody(
            boolean available,
            String filingId,
            String section,
            List<FilingSection> sections,
            String text,
            List<String> warnings) {}

    public record FilingSection(String id, String title) {}
}
