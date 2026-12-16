package com.svp.tracker.finance.controller;

import com.svp.tracker.finance.dto.SecFilingsDtos.FilingBody;
import com.svp.tracker.finance.dto.SecFilingsDtos.ImpactReview;
import com.svp.tracker.finance.dto.SecFilingsDtos.RecentResponse;
import com.svp.tracker.finance.dto.SecFilingsDtos.SymbolFilingsResponse;
import com.svp.tracker.finance.service.SecFilingsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** US SEC filings for Research: recent filings for Watch symbols and past-outcome reviews. */
@RestController
@RequestMapping({"/api/markets/sec-filings", "/api/finance/robinhood/sec-filings"})
@RequiredArgsConstructor
@Slf4j
public class SecFilingsController {

    private final SecFilingsService secFilingsService;

    @GetMapping("/recent")
    public RecentResponse recent(
            @RequestParam(defaultValue = "10-K,10-Q,8-K") String forms,
            @RequestParam(defaultValue = "6") int limit) {
        log.info("GET /api/markets/sec-filings/recent forms={} limit={}", forms, limit);
        return secFilingsService.recent(forms, limit);
    }

    @GetMapping("/symbol")
    public SymbolFilingsResponse forSymbol(
            @RequestParam String symbol,
            @RequestParam(defaultValue = "10-K,10-Q,8-K") String forms,
            @RequestParam(required = false) String since,
            @RequestParam(required = false) String cursor) {
        log.info("GET /api/markets/sec-filings/symbol symbol={} forms={}", symbol, forms);
        return secFilingsService.forSymbol(symbol, forms, since, cursor);
    }

    @GetMapping("/impact")
    public ImpactReview impact(
            @RequestParam String symbol,
            @RequestParam(defaultValue = "10-Q") String formType,
            @RequestParam(defaultValue = "12") int limit) {
        log.info("GET /api/markets/sec-filings/impact symbol={} formType={}", symbol, formType);
        return secFilingsService.impact(symbol, formType, limit);
    }

    @GetMapping("/{filingId}")
    public FilingBody body(@PathVariable String filingId, @RequestParam(required = false) String section) {
        log.info("GET /api/markets/sec-filings/{} section={}", filingId, section);
        return secFilingsService.body(filingId, section);
    }
}
