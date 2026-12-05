package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.dto.RobinhoodRothContributionsDto;
import com.svp.tracker.finance.repository.RobinhoodAccountCashIoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Map.Entry;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Splits a retirement account's Inputs / Outputs into contributions and transfers.
 *
 * <ul>
 *   <li>CONTRIBUTION: an input from an outside account (a bank, or no source recorded). Counts toward the limit.
 *   <li>TRANSFER_IN / TRANSFER_OUT: money moved to or from another of your own Robinhood accounts. Does not count.
 *   <li>WITHDRAWAL: an output to an outside account.
 * </ul>
 *
 * The year is the calendar year of the activity date. A deposit made between January 1 and the tax-filing deadline
 * can be designated for the prior year at Robinhood; that designation is not recorded here.
 */
@Service
@RequiredArgsConstructor
public class RobinhoodRothContributionsService {

    static final String CONTRIBUTION = "CONTRIBUTION";
    static final String TRANSFER_IN = "TRANSFER_IN";
    static final String TRANSFER_OUT = "TRANSFER_OUT";
    static final String WITHDRAWAL = "WITHDRAWAL";

    /** Standard IRA contribution limits by tax year (under age 50). Later years use the latest known value. */
    private static final TreeMap<Integer, BigDecimal> ANNUAL_LIMITS = new TreeMap<>(Map.of(
            2022, new BigDecimal("6000"),
            2023, new BigDecimal("6500"),
            2024, new BigDecimal("7000"),
            2025, new BigDecimal("7000"),
            2026, new BigDecimal("7500")));

    private static final Pattern MASKED_SUFFIX = Pattern.compile("••••\\s*(\\d{3,8})");

    private final CurrentUserService currentUser;
    private final RobinhoodAccountCashIoRepository repository;
    private final RobinhoodCashIoService cashIoService;

    @Transactional(readOnly = true)
    public RobinhoodRothContributionsDto summary(int year, String accountSuffix) {
        if (year < 2000 || year > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "year out of range");
        }
        String suffix = RobinhoodCashIoService.normalizeRequiredSuffix(accountSuffix);
        long uid = currentUser.requireUserId();
        Map<String, String> labels = cashIoService.accountLabelMap(uid);
        List<RobinhoodAccountCashIo> rows =
                repository.findByOwnerUserIdAndAccountSuffixAndActivityDateBetweenOrderByActivityDateDescIdDesc(
                        uid, suffix, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
        String label = labels.getOrDefault(suffix, RobinhoodRhDailyTrackerAccountPolicy.named(suffix, "Account"));
        return build(year, suffix, label, rows, labels);
    }

    static RobinhoodRothContributionsDto build(
            int year,
            String suffix,
            String label,
            List<RobinhoodAccountCashIo> rows,
            Map<String, String> ownAccountLabels) {
        BigDecimal contributions = BigDecimal.ZERO;
        BigDecimal transfersIn = BigDecimal.ZERO;
        BigDecimal transfersOut = BigDecimal.ZERO;
        BigDecimal withdrawals = BigDecimal.ZERO;
        List<RobinhoodRothContributionsDto.Entry> entries = new ArrayList<>();
        for (RobinhoodAccountCashIo row : rows) {
            String kind = classify(row, suffix, ownAccountLabels);
            switch (kind) {
                case CONTRIBUTION -> contributions = contributions.add(row.getAmount());
                case TRANSFER_IN -> transfersIn = transfersIn.add(row.getAmount());
                case TRANSFER_OUT -> transfersOut = transfersOut.add(row.getAmount());
                default -> withdrawals = withdrawals.add(row.getAmount());
            }
            entries.add(new RobinhoodRothContributionsDto.Entry(
                    row.getId() == null ? 0L : row.getId(),
                    row.getActivityDate(),
                    kind,
                    row.getDirection(),
                    scale(row.getAmount()),
                    row.getCounterparty() == null || row.getCounterparty().isBlank() ? null : row.getCounterparty().trim(),
                    row.getNote()));
        }
        BigDecimal limit = annualLimit(year);
        BigDecimal room = limit.subtract(contributions).max(BigDecimal.ZERO);
        BigDecimal over = contributions.subtract(limit).max(BigDecimal.ZERO);
        BigDecimal in = contributions.add(transfersIn);
        BigDecimal out = transfersOut.add(withdrawals);
        return new RobinhoodRothContributionsDto(
                year,
                suffix,
                label,
                scale(limit),
                scale(contributions),
                scale(room),
                scale(over),
                scale(transfersIn),
                scale(transfersOut),
                scale(withdrawals),
                scale(in.subtract(out)),
                entries);
    }

    static BigDecimal annualLimit(int year) {
        Entry<Integer, BigDecimal> floor = ANNUAL_LIMITS.floorEntry(year);
        return floor != null ? floor.getValue() : ANNUAL_LIMITS.firstEntry().getValue();
    }

    /** Sorts one ledger entry into a contribution, a transfer between your accounts, or a withdrawal. */
    static String classify(RobinhoodAccountCashIo row, String ownSuffix, Map<String, String> ownAccountLabels) {
        boolean in = "IN".equalsIgnoreCase(row.getDirection());
        boolean internal = isOwnAccount(row.getCounterparty(), ownSuffix, ownAccountLabels);
        if (in) {
            return internal ? TRANSFER_IN : CONTRIBUTION;
        }
        return internal ? TRANSFER_OUT : WITHDRAWAL;
    }

    /**
     * True when the counterparty names one of your own Robinhood accounts: a saved account label, a masked number
     * ending in one of your suffixes, or the generic names an import uses ("Another Robinhood account", "Roth IRA").
     * Banks such as "Robinhood Coastal Banking ••••6310" are outside accounts.
     */
    static boolean isOwnAccount(String counterparty, String ownSuffix, Map<String, String> ownAccountLabels) {
        if (counterparty == null || counterparty.isBlank()) {
            return false;
        }
        String key = counterparty.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
        for (String label : ownAccountLabels.values()) {
            if (label != null && key.equals(label.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        if (key.contains("robinhood account") || key.contains("roth ira")) {
            return true;
        }
        Matcher m = MASKED_SUFFIX.matcher(counterparty);
        while (m.find()) {
            String digits = m.group(1);
            if (digits.equals(ownSuffix) || ownAccountLabels.containsKey(digits)) {
                return true;
            }
        }
        return false;
    }

    private static BigDecimal scale(BigDecimal v) {
        return v == null ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP) : v.setScale(2, RoundingMode.HALF_UP);
    }
}
