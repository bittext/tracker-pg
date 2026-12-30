package com.svp.tracker.finance.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RhMarginMaintRatio;
import com.svp.tracker.finance.domain.RhMarginReading;
import com.svp.tracker.finance.domain.RobinhoodRhDailyCaptureKind;
import com.svp.tracker.finance.domain.RobinhoodRhDailySnapshot;
import com.svp.tracker.finance.dto.RobinhoodMarginHistoryDto;
import com.svp.tracker.finance.dto.RobinhoodMarginHistoryPointDto;
import com.svp.tracker.finance.dto.RobinhoodMarginPositionLineDto;
import com.svp.tracker.finance.dto.RobinhoodMarginRatioDto;
import com.svp.tracker.finance.dto.RobinhoodMarginRatioSaveRequestDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingDto;
import com.svp.tracker.finance.dto.RobinhoodMarginReadingSaveRequestDto;
import com.svp.tracker.finance.dto.RobinhoodRhHoldingDto;
import com.svp.tracker.finance.dto.RobinhoodMarginUtilizationDayDto;
import com.svp.tracker.finance.repository.RhMarginMaintRatioRepository;
import com.svp.tracker.finance.repository.RhMarginReadingRepository;
import com.svp.tracker.finance.repository.RhPredictCloseRepository;
import com.svp.tracker.finance.repository.RobinhoodRhDailySnapshotRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Margin history for the Individual account: each daily close rebuilt holding by holding, the per-stock ratios
 * behind it, and the figures typed in from Robinhood's own margin page.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class RobinhoodMarginHistoryService {

    private static final String SUFFIX = RobinhoodIndividualMarginMath.ACCOUNT_SUFFIX;

    private final CurrentUserService currentUser;
    private final RobinhoodRhDailySnapshotRepository snapshotRepository;
    private final RhMarginMaintRatioRepository ratioRepository;
    private final RhMarginReadingRepository readingRepository;
    private final RhPredictCloseRepository predictCloseRepository;
    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @Transactional(readOnly = true)
    public RobinhoodMarginHistoryDto history(int year) {
        long owner = currentUser.requireUserId();
        Map<String, BigDecimal> ratios = ratioMap(owner);
        List<RobinhoodMarginHistoryPointDto> points = new ArrayList<>();
        List<RobinhoodRhDailySnapshot> closes =
                snapshotRepository
                        .findByOwnerUserIdAndAccountSuffixAndCaptureKindAndSnapshotDateBetweenOrderBySnapshotDateAsc(
                                owner,
                                SUFFIX,
                                RobinhoodRhDailyCaptureKind.SCHEDULED,
                                LocalDate.of(year, 1, 1),
                                LocalDate.of(year, 12, 31));
        for (RobinhoodRhDailySnapshot row : closes) {
            points.add(point(row, ratios));
        }
        snapshotRepository
                .findTopByOwnerUserIdAndAccountSuffixOrderBySnapshotAtDescIdDesc(owner, SUFFIX)
                .filter(latest -> latest.getSnapshotAt() != null
                        && latest.getSnapshotDate() != null
                        && latest.getSnapshotDate().getYear() == year
                        && (points.isEmpty()
                                || latest.getSnapshotAt().isAfter(points.get(points.size() - 1).capturedAt())))
                .ifPresent(latest -> points.add(point(latest, ratios)));

        List<RobinhoodMarginRatioDto> ratioDtos = new ArrayList<>();
        for (RhMarginMaintRatio r :
                ratioRepository.findByOwnerUserIdAndAccountSuffixOrderBySymbolAsc(owner, SUFFIX)) {
            ratioDtos.add(new RobinhoodMarginRatioDto(
                    r.getSymbol(), r.getRatioPercent(), r.getSource(), r.getNote(), r.getUpdatedAt()));
        }
        List<RobinhoodMarginReadingDto> readings = new ArrayList<>();
        for (RhMarginReading r : readingRepository.findByOwnerUserIdAndAccountSuffixOrderByReadAtDesc(owner, SUFFIX)) {
            readings.add(toDto(r));
        }
        List<RobinhoodMarginUtilization.PredictClose> predictCloses = predictCloseRepository
                .findByOwnerUserIdOrderByClosedAtDescIdDesc(owner)
                .stream()
                .map(c -> new RobinhoodMarginUtilization.PredictClose(c.getClosedAt(), c.getRealized()))
                .toList();
        List<RobinhoodMarginUtilizationDayDto> utilization =
                RobinhoodMarginUtilization.build(points, readings, predictCloses);
        return new RobinhoodMarginHistoryDto(
                year,
                RobinhoodIndividualMarginMath.ACCOUNT_LABEL,
                RobinhoodMarginBreakdown.DEFAULT_STOCK_RATIO_PERCENT,
                RobinhoodMarginBreakdown.DEFAULT_OPTION_RATIO_PERCENT,
                ratioDtos,
                readings,
                points,
                List.of(
                        "Requirement = market value × the maintenance ratio for each stock. Past days use today's ratios.",
                        "Stocks with no entered ratio use "
                                + RobinhoodMarginBreakdown.DEFAULT_STOCK_RATIO_PERCENT.stripTrailingZeros().toPlainString()
                                + "%. Options use "
                                + RobinhoodMarginBreakdown.DEFAULT_OPTION_RATIO_PERCENT.stripTrailingZeros().toPlainString()
                                + "%: long options are paid in full, so they add no requirement.",
                        "Buffer here is account value minus the requirement. Robinhood's own buffer figure can differ, so enter its readings to compare."),
                utilization);
    }

    @Transactional
    public RobinhoodMarginRatioDto saveRatio(RobinhoodMarginRatioSaveRequestDto body) {
        long owner = currentUser.requireUserId();
        String symbol = RobinhoodMarginBreakdown.normalizeSymbol(body == null ? null : body.symbol());
        if (symbol.isEmpty() || symbol.length() > 32) {
            throw new IllegalArgumentException("Enter a stock symbol.");
        }
        BigDecimal ratio = body.ratioPercent();
        if (ratio == null || ratio.signum() < 0 || ratio.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException("The maintenance ratio must be between 0 and 100 percent.");
        }
        RhMarginMaintRatio row = ratioRepository
                .findByOwnerUserIdAndAccountSuffixAndSymbol(owner, SUFFIX, symbol)
                .orElseGet(RhMarginMaintRatio::new);
        row.setOwnerUserId(owner);
        row.setAccountSuffix(SUFFIX);
        row.setSymbol(symbol);
        row.setRatioPercent(ratio.setScale(2, RoundingMode.HALF_UP));
        row.setSource("ENTERED");
        row.setNote(blankToNull(body.note()));
        row.setUpdatedAt(Instant.now());
        RhMarginMaintRatio saved = ratioRepository.save(row);
        return new RobinhoodMarginRatioDto(
                saved.getSymbol(), saved.getRatioPercent(), saved.getSource(), saved.getNote(), saved.getUpdatedAt());
    }

    @Transactional
    public void deleteRatio(String symbol) {
        long owner = currentUser.requireUserId();
        ratioRepository
                .findByOwnerUserIdAndAccountSuffixAndSymbol(owner, SUFFIX, RobinhoodMarginBreakdown.normalizeSymbol(symbol))
                .ifPresent(ratioRepository::delete);
    }

    @Transactional
    public RobinhoodMarginReadingDto saveReading(RobinhoodMarginReadingSaveRequestDto body) {
        long owner = currentUser.requireUserId();
        if (body == null
                || (body.portfolioValue() == null
                        && body.maintenanceRequirement() == null
                        && body.bufferAmount() == null
                        && body.bufferPercent() == null
                        && body.marginUsed() == null
                        && body.predictionsValue() == null
                        && body.buyingPower() == null
                        && body.cashBuyingPower() == null
                        && body.cashBalance() == null
                        && body.totalMarketValue() == null)) {
            throw new IllegalArgumentException("Enter at least one figure from Robinhood's margin page.");
        }
        Instant at = body.readAt() == null ? Instant.now() : body.readAt();
        if (at.isAfter(Instant.now().plusSeconds(3600))) {
            throw new IllegalArgumentException("The reading time cannot be in the future.");
        }
        RhMarginReading row = new RhMarginReading();
        row.setOwnerUserId(owner);
        row.setAccountSuffix(SUFFIX);
        row.setReadAt(at);
        row.setPortfolioValue(money(body.portfolioValue()));
        row.setMaintenanceRequirement(money(body.maintenanceRequirement()));
        row.setBufferAmount(money(body.bufferAmount()));
        row.setBufferPercent(body.bufferPercent() == null ? null : body.bufferPercent().setScale(2, RoundingMode.HALF_UP));
        row.setMarginUsed(money(body.marginUsed()));
        row.setMarginAvailable(money(body.marginAvailable()));
        row.setPredictionsValue(money(body.predictionsValue()));
        row.setBuyingPower(money(body.buyingPower()));
        row.setCashBuyingPower(money(body.cashBuyingPower()));
        row.setCashBalance(money(body.cashBalance()));
        row.setTotalMarketValue(money(body.totalMarketValue()));
        row.setNote(blankToNull(body.note()));
        row.setCreatedAt(Instant.now());
        return toDto(readingRepository.save(row));
    }

    @Transactional
    public void deleteReading(long id) {
        long owner = currentUser.requireUserId();
        readingRepository.findByIdAndOwnerUserId(id, owner).ifPresent(readingRepository::delete);
    }

    private Map<String, BigDecimal> ratioMap(long owner) {
        Map<String, BigDecimal> ratios = new LinkedHashMap<>();
        for (RhMarginMaintRatio r : ratioRepository.findByOwnerUserIdAndAccountSuffixOrderBySymbolAsc(owner, SUFFIX)) {
            ratios.put(r.getSymbol(), r.getRatioPercent());
        }
        return ratios;
    }

    private RobinhoodMarginHistoryPointDto point(RobinhoodRhDailySnapshot row, Map<String, BigDecimal> ratios) {
        List<RobinhoodMarginPositionLineDto> lines = RobinhoodMarginBreakdown.lines(readHoldings(row), ratios);
        BigDecimal equity = RobinhoodIndividualMarginMath.scaleMoney(row.getEquityMarketValue());
        BigDecimal portfolio = RobinhoodIndividualMarginMath.scaleMoney(row.getTotalAccountValue());
        BigDecimal maint = lines.isEmpty()
                ? RobinhoodIndividualMarginMath.estimatedMaintenance(equity)
                : RobinhoodMarginBreakdown.total(lines);
        BigDecimal buffer = RobinhoodIndividualMarginMath.bufferAmount(portfolio, maint);
        BigDecimal bufferPct = RobinhoodIndividualMarginMath.bufferPercent(buffer, portfolio);
        String status = RobinhoodIndividualMarginMath.riskStatus(bufferPct);
        return new RobinhoodMarginHistoryPointDto(
                row.getSnapshotAt(),
                row.getSnapshotDate(),
                row.getCaptureKind(),
                portfolio,
                equity,
                RobinhoodIndividualMarginMath.marginDebit(row.getCashBalance()),
                maint,
                buffer,
                bufferPct,
                status,
                RobinhoodIndividualMarginMath.riskLabel(status),
                lines);
    }

    private List<RobinhoodRhHoldingDto> readHoldings(RobinhoodRhDailySnapshot row) {
        try {
            List<RobinhoodRhHoldingDto> raw =
                    objectMapper.readValue(row.getHoldingsJson(), new TypeReference<List<RobinhoodRhHoldingDto>>() {});
            return RobinhoodRhHoldingValues.normalizeStoredSnapshotHoldings(raw);
        } catch (Exception e) {
            log.debug("Margin history: could not read holdings for snapshot {}: {}", row.getId(), e.getMessage());
            return List.of();
        }
    }

    static RobinhoodMarginReadingDto toDto(RhMarginReading r) {
        return new RobinhoodMarginReadingDto(
                r.getId(),
                r.getReadAt(),
                r.getPortfolioValue(),
                r.getMaintenanceRequirement(),
                r.getBufferAmount(),
                r.getBufferPercent(),
                r.getMarginUsed(),
                r.getMarginAvailable(),
                r.getPredictionsValue(),
                r.getBuyingPower(),
                r.getCashBuyingPower(),
                r.getCashBalance(),
                r.getTotalMarketValue(),
                r.getNote());
    }

    private static BigDecimal money(BigDecimal v) {
        return v == null ? null : v.setScale(2, RoundingMode.HALF_UP);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
