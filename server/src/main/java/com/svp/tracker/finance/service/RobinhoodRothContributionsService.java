package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.dto.RobinhoodRothContributionsDto;
import com.svp.tracker.finance.repository.RobinhoodAccountCashIoRepository;
import com.svp.tracker.member.domain.MemberProfile;
import com.svp.tracker.member.repository.MemberProfileRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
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
 * Splits a retirement account's Inputs / Outputs into contributions, Robinhood's match, and money taken out.
 *
 * <ul>
 *   <li>CONTRIBUTION: every input you made, from an outside account or from another of your own Robinhood accounts.
 *       Counts toward the limit.
 *   <li>ROBINHOOD_MATCH: an input from Robinhood itself (its IRA match). Shown apart; does not count toward the limit.
 *   <li>TRANSFER_OUT: money moved out to another of your own Robinhood accounts.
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
    static final String ROBINHOOD_MATCH = "ROBINHOOD_MATCH";
    static final String TRANSFER_OUT = "TRANSFER_OUT";
    static final String WITHDRAWAL = "WITHDRAWAL";

    /** Standard IRA contribution limits by tax year (before any catch-up). Later years use the latest known value. */
    private static final TreeMap<Integer, BigDecimal> ANNUAL_LIMITS = new TreeMap<>(Map.of(
            2022, new BigDecimal("6000"),
            2023, new BigDecimal("6500"),
            2024, new BigDecimal("7000"),
            2025, new BigDecimal("7000"),
            2026, new BigDecimal("7500")));

    /** Extra IRA amount allowed once you are 50 or older by the end of the tax year. */
    private static final TreeMap<Integer, BigDecimal> CATCH_UP_LIMITS = new TreeMap<>(Map.of(
            2022, new BigDecimal("1000"),
            2023, new BigDecimal("1000"),
            2024, new BigDecimal("1000"),
            2025, new BigDecimal("1000"),
            2026, new BigDecimal("1100")));

    static final int CATCH_UP_AGE = 50;

    private static final Pattern MASKED_SUFFIX = Pattern.compile("••••\\s*(\\d{3,8})");

    private final CurrentUserService currentUser;
    private final RobinhoodAccountCashIoRepository repository;
    private final RobinhoodCashIoService cashIoService;
    private final MemberProfileRepository memberProfiles;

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
        LocalDate dateOfBirth = memberProfiles.findByUserId(uid).map(MemberProfile::getDateOfBirth).orElse(null);
        return build(year, suffix, label, rows, labels, dateOfBirth);
    }

    /** Age reached by December 31 of the tax year, or null when no birth date is on file. */
    static Integer ageAtYearEnd(LocalDate dateOfBirth, int year) {
        if (dateOfBirth == null) {
            return null;
        }
        return Math.max(0, Period.between(dateOfBirth, LocalDate.of(year, 12, 31)).getYears());
    }

    /** The catch-up amount allowed for the year: nothing under 50, or with no birth date on file. */
    static BigDecimal catchUpLimit(int year, Integer ageAtYearEnd) {
        if (ageAtYearEnd == null || ageAtYearEnd < CATCH_UP_AGE) {
            return BigDecimal.ZERO;
        }
        Entry<Integer, BigDecimal> floor = CATCH_UP_LIMITS.floorEntry(year);
        return floor != null ? floor.getValue() : CATCH_UP_LIMITS.firstEntry().getValue();
    }

    static RobinhoodRothContributionsDto build(
            int year,
            String suffix,
            String label,
            List<RobinhoodAccountCashIo> rows,
            Map<String, String> ownAccountLabels,
            LocalDate dateOfBirth) {
        BigDecimal fromOwn = BigDecimal.ZERO;
        BigDecimal fromOutside = BigDecimal.ZERO;
        BigDecimal match = BigDecimal.ZERO;
        BigDecimal transfersOut = BigDecimal.ZERO;
        BigDecimal withdrawals = BigDecimal.ZERO;
        List<RobinhoodRothContributionsDto.Entry> entries = new ArrayList<>();
        for (RobinhoodAccountCashIo row : rows) {
            String kind = classify(row, suffix, ownAccountLabels);
            boolean fromOwnAccount = CONTRIBUTION.equals(kind)
                    && isOwnAccount(row.getCounterparty(), suffix, ownAccountLabels);
            switch (kind) {
                case CONTRIBUTION -> {
                    if (fromOwnAccount) {
                        fromOwn = fromOwn.add(row.getAmount());
                    } else {
                        fromOutside = fromOutside.add(row.getAmount());
                    }
                }
                case ROBINHOOD_MATCH -> match = match.add(row.getAmount());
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
                    row.getNote(),
                    fromOwnAccount));
        }
        BigDecimal contributions = fromOwn.add(fromOutside);
        Integer age = ageAtYearEnd(dateOfBirth, year);
        BigDecimal standard = annualLimit(year);
        BigDecimal catchUp = catchUpLimit(year, age);
        BigDecimal limit = standard.add(catchUp);
        BigDecimal room = limit.subtract(contributions).max(BigDecimal.ZERO);
        BigDecimal over = contributions.subtract(limit).max(BigDecimal.ZERO);
        BigDecimal in = contributions.add(match);
        BigDecimal out = transfersOut.add(withdrawals);
        return new RobinhoodRothContributionsDto(
                year,
                suffix,
                label,
                scale(limit),
                scale(standard),
                scale(catchUp),
                age,
                scale(contributions),
                scale(fromOwn),
                scale(fromOutside),
                scale(match),
                scale(room),
                scale(over),
                scale(transfersOut),
                scale(withdrawals),
                scale(in.subtract(out)),
                entries);
    }

    static BigDecimal annualLimit(int year) {
        Entry<Integer, BigDecimal> floor = ANNUAL_LIMITS.floorEntry(year);
        return floor != null ? floor.getValue() : ANNUAL_LIMITS.firstEntry().getValue();
    }

    /** Sorts one ledger entry into a contribution, Robinhood's match, a transfer out, or a withdrawal. */
    static String classify(RobinhoodAccountCashIo row, String ownSuffix, Map<String, String> ownAccountLabels) {
        boolean in = "IN".equalsIgnoreCase(row.getDirection());
        if (in) {
            return isRobinhoodMatch(row) ? ROBINHOOD_MATCH : CONTRIBUTION;
        }
        return isOwnAccount(row.getCounterparty(), ownSuffix, ownAccountLabels) ? TRANSFER_OUT : WITHDRAWAL;
    }

    /** True when an input is what Robinhood itself added (its IRA match): the word "match" in the source or note. */
    static boolean isRobinhoodMatch(RobinhoodAccountCashIo row) {
        if (!"IN".equalsIgnoreCase(row.getDirection())) {
            return false;
        }
        return mentionsMatch(row.getCounterparty()) || mentionsMatch(row.getNote());
    }

    private static boolean mentionsMatch(String text) {
        return text != null && text.toLowerCase(Locale.ROOT).contains("match");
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
