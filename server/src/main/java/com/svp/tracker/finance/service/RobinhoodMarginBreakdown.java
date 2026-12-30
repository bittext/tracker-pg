package com.svp.tracker.finance.service;

import com.svp.tracker.finance.dto.RobinhoodMarginPositionLineDto;
import com.svp.tracker.finance.dto.RobinhoodRhHoldingDto;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Rebuilds the maintenance requirement holding by holding: market value × the ratio Robinhood shows for that
 * stock. Robinhood does not publish these through its API, so ratios are entered in the app; any stock
 * without one uses the default.
 */
public final class RobinhoodMarginBreakdown {

    public static final BigDecimal DEFAULT_STOCK_RATIO_PERCENT = new BigDecimal("30.00");
    /**
     * A long option is paid in full when it is bought, so it adds no maintenance requirement; its value still
     * counts toward the account. Short options are not covered here.
     */
    public static final BigDecimal DEFAULT_OPTION_RATIO_PERCENT = new BigDecimal("0.00");

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private RobinhoodMarginBreakdown() {}

    public static List<RobinhoodMarginPositionLineDto> lines(
            List<RobinhoodRhHoldingDto> holdings, Map<String, BigDecimal> ratiosBySymbol) {
        List<RobinhoodMarginPositionLineDto> out = new ArrayList<>();
        if (holdings == null) {
            return out;
        }
        for (RobinhoodRhHoldingDto h : holdings) {
            if (h == null || h.marketValue() == null || h.marketValue().signum() == 0) {
                continue;
            }
            boolean option = isOption(h);
            String symbol = symbolOf(h, option);
            if (symbol.isEmpty()) {
                continue;
            }
            BigDecimal entered = option ? null : ratiosBySymbol == null ? null : ratiosBySymbol.get(symbol);
            BigDecimal ratio = entered != null
                    ? entered
                    : option ? DEFAULT_OPTION_RATIO_PERCENT : DEFAULT_STOCK_RATIO_PERCENT;
            BigDecimal value = h.marketValue().setScale(2, RoundingMode.HALF_UP);
            BigDecimal requirement = value.abs().multiply(ratio).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            out.add(new RobinhoodMarginPositionLineDto(
                    symbol,
                    option ? "OPTION" : "STOCK",
                    h.quantity(),
                    h.currentUnitPrice(),
                    value,
                    ratio.setScale(2, RoundingMode.HALF_UP),
                    entered == null,
                    requirement));
        }
        out.sort(Comparator.comparing(RobinhoodMarginPositionLineDto::requirement).reversed());
        return out;
    }

    public static BigDecimal total(List<RobinhoodMarginPositionLineDto> lines) {
        BigDecimal sum = BigDecimal.ZERO;
        for (RobinhoodMarginPositionLineDto l : lines) {
            sum = sum.add(l.requirement());
        }
        return sum.setScale(2, RoundingMode.HALF_UP);
    }

    public static String normalizeSymbol(String symbol) {
        return symbol == null ? "" : symbol.trim().toUpperCase(Locale.ROOT);
    }

    private static boolean isOption(RobinhoodRhHoldingDto h) {
        return "option".equalsIgnoreCase(h.positionType()) || h.expirationDate() != null || h.optionType() != null;
    }

    private static String symbolOf(RobinhoodRhHoldingDto h, boolean option) {
        if (option) {
            String chain = h.chainSymbol() != null ? h.chainSymbol() : h.symbol();
            String label = normalizeSymbol(chain);
            if (h.optionType() != null && h.strikePrice() != null && h.expirationDate() != null) {
                return label
                        + " "
                        + h.expirationDate()
                        + " "
                        + h.strikePrice().stripTrailingZeros().toPlainString()
                        + " "
                        + h.optionType().toUpperCase(Locale.ROOT);
            }
            return label;
        }
        return normalizeSymbol(h.symbol());
    }
}
