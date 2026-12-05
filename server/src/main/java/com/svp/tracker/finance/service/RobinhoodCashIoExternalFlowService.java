package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.RobinhoodAccountCashIo;
import com.svp.tracker.finance.dto.RobinhoodCashIoExternalFlowDto;
import com.svp.tracker.finance.repository.RobinhoodAccountCashIoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * How much left Robinhood for banks and other outside accounts (and how much came in from them), from Inputs /
 * Outputs. A move to or from another of your own Robinhood accounts is not counted as leaving.
 */
@Service
@RequiredArgsConstructor
public class RobinhoodCashIoExternalFlowService {

    static final String NOT_RECORDED = "Destination not recorded";

    private final CurrentUserService currentUser;
    private final RobinhoodAccountCashIoRepository repository;
    private final RobinhoodCashIoService cashIoService;

    @Transactional(readOnly = true)
    public RobinhoodCashIoExternalFlowDto summary(int year, Integer month, String accountSuffix) {
        if (year < 2000 || year > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "year out of range");
        }
        if (month != null && (month < 1 || month > 12)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "month must be 1–12");
        }
        LocalDate from = month == null ? LocalDate.of(year, 1, 1) : YearMonth.of(year, month).atDay(1);
        LocalDate to = month == null ? LocalDate.of(year, 12, 31) : YearMonth.of(year, month).atEndOfMonth();
        long uid = currentUser.requireUserId();
        String suffix = accountSuffix == null || accountSuffix.isBlank()
                ? null
                : RobinhoodCashIoService.normalizeRequiredSuffix(accountSuffix);
        List<RobinhoodAccountCashIo> rows = suffix == null
                ? repository.findByOwnerUserIdAndActivityDateBetweenOrderByActivityDateDescIdDesc(uid, from, to)
                : repository.findByOwnerUserIdAndAccountSuffixAndActivityDateBetweenOrderByActivityDateDescIdDesc(
                        uid, suffix, from, to);
        return build(year, month, suffix, rows, cashIoService.accountLabelMap(uid));
    }

    static RobinhoodCashIoExternalFlowDto build(
            int year,
            Integer month,
            String suffix,
            List<RobinhoodAccountCashIo> rows,
            Map<String, String> ownAccountLabels) {
        BigDecimal takenOut = BigDecimal.ZERO;
        BigDecimal putIn = BigDecimal.ZERO;
        BigDecimal ownTransfers = BigDecimal.ZERO;
        int count = 0;
        int unrecorded = 0;
        Map<String, BigDecimal> amountByName = new LinkedHashMap<>();
        Map<String, Integer> countByName = new LinkedHashMap<>();
        Map<String, String> displayByKey = new LinkedHashMap<>();
        for (RobinhoodAccountCashIo row : rows) {
            boolean own = RobinhoodRothContributionsService.isOwnAccount(
                    row.getCounterparty(), row.getAccountSuffix(), ownAccountLabels);
            boolean out = "OUT".equalsIgnoreCase(row.getDirection());
            if (RobinhoodRothContributionsService.isRobinhoodMatch(row)) {
                continue;
            }
            if (own) {
                if (out) {
                    ownTransfers = ownTransfers.add(row.getAmount());
                }
                continue;
            }
            if (!out) {
                putIn = putIn.add(row.getAmount());
                continue;
            }
            takenOut = takenOut.add(row.getAmount());
            count++;
            String raw = row.getCounterparty() == null ? "" : row.getCounterparty().trim().replaceAll("\\s+", " ");
            if (raw.isEmpty()) {
                unrecorded++;
            }
            String display = raw.isEmpty() ? NOT_RECORDED : raw;
            String key = display.toLowerCase(Locale.ROOT);
            displayByKey.putIfAbsent(key, display);
            amountByName.merge(key, row.getAmount(), BigDecimal::add);
            countByName.merge(key, 1, Integer::sum);
        }
        List<RobinhoodCashIoExternalFlowDto.Destination> destinations = amountByName.entrySet().stream()
                .map(e -> new RobinhoodCashIoExternalFlowDto.Destination(
                        displayByKey.get(e.getKey()), scale(e.getValue()), countByName.get(e.getKey())))
                .sorted(Comparator.comparing(RobinhoodCashIoExternalFlowDto.Destination::amount).reversed())
                .toList();
        return new RobinhoodCashIoExternalFlowDto(
                year,
                month,
                suffix,
                scale(takenOut),
                scale(putIn),
                scale(takenOut.subtract(putIn)),
                scale(ownTransfers),
                count,
                unrecorded,
                destinations);
    }

    private static BigDecimal scale(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }
}
