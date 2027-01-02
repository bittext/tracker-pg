package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.MarketsPersonalAccount;
import com.svp.tracker.finance.domain.MarketsPersonalAccountMonth;
import com.svp.tracker.finance.dto.MarketsPersonalAccountCardDto;
import com.svp.tracker.finance.dto.MarketsPersonalAccountWriteDto;
import com.svp.tracker.finance.dto.MarketsPersonalMonthPageDto;
import com.svp.tracker.finance.dto.MarketsPersonalMonthWriteDto;
import com.svp.tracker.finance.repository.MarketsPersonalAccountMonthRepository;
import com.svp.tracker.finance.repository.MarketsPersonalAccountRepository;
import com.svp.tracker.fitness.exception.NotFoundException;
import com.svp.tracker.journal.service.JournalBlobStore;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class MarketsPersonalAccountService {

    static final String RECEIVABLE = "RECEIVABLE";
    static final String PAYABLE = "PAYABLE";
    private static final Set<String> RECEIVABLE_KINDS = Set.of("BANK", "BROKERAGE", "RETIREMENT", "CASH", "OTHER");
    private static final Set<String> PAYABLE_KINDS = Set.of("CREDIT_CARD", "LOAN", "OTHER");
    private static final Set<String> IMAGE_TYPES = Set.of("image/png", "image/jpeg", "image/webp", "image/gif");
    private static final long MAX_SCREENSHOT_BYTES = 8L * 1024 * 1024;

    private final MarketsPersonalAccountRepository accounts;
    private final MarketsPersonalAccountMonthRepository months;
    private final CurrentUserService currentUser;
    private final JournalBlobStore blobStore;
    private final MarketsPersonalScreenshotReader screenshotReader;

    @Transactional(readOnly = true)
    public MarketsPersonalMonthPageDto load(int year, int month) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto create(int year, int month, MarketsPersonalAccountWriteDto body) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        Instant now = Instant.now();
        MarketsPersonalAccount row = new MarketsPersonalAccount();
        row.setOwnerUserId(owner);
        applyAccount(row, body);
        row.setSortOrder(accounts.findByOwnerUserIdAndArchivedFalseOrderBySideAscSortOrderAscIdAsc(owner).size());
        row.setArchived(false);
        row.setCreatedAt(now);
        row.setUpdatedAt(now);
        accounts.save(row);
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto update(long id, int year, int month, MarketsPersonalAccountWriteDto body) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        MarketsPersonalAccount row = requireAccount(id, owner);
        applyAccount(row, body);
        row.setUpdatedAt(Instant.now());
        accounts.save(row);
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto archive(long id, int year, int month) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        MarketsPersonalAccount row = requireAccount(id, owner);
        row.setArchived(true);
        row.setUpdatedAt(Instant.now());
        accounts.save(row);
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto saveMonth(long id, int year, int month, MarketsPersonalMonthWriteDto body) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        requireAccount(id, owner);
        MarketsPersonalAccountMonth row = monthRow(owner, id, year, month);
        if (body.balance() != null && body.balance().signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Balance cannot be negative");
        }
        row.setBalance(body.balance() == null ? null : body.balance().setScale(2, RoundingMode.HALF_UP));
        row.setAsOf(body.asOf());
        row.setContents(body.contents() == null ? "" : body.contents().trim());
        if (row.getBalance() == null) {
            applyScreenshotReading(owner, id, row);
        }
        row.setUpdatedAt(Instant.now());
        months.save(row);
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto saveScreenshot(
            long id, int year, int month, MultipartFile file, String contents) {
        validatePeriod(year, month);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Screenshot image required");
        }
        if (file.getSize() > MAX_SCREENSHOT_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Screenshot must be 8 MB or smaller");
        }
        String type = contentType(file);
        if (!IMAGE_TYPES.contains(type)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Upload a PNG, JPEG, WebP, or GIF screenshot");
        }
        long owner = currentUser.requireUserId();
        requireAccount(id, owner);
        MarketsPersonalAccountMonth row = monthRow(owner, id, year, month);
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        String newKey;
        try (var in = new ByteArrayInputStream(bytes)) {
            newKey = blobStore.put(owner, row.getId(), in, bytes.length);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        String oldKey = row.getScreenshotKey();
        row.setScreenshotKey(newKey);
        row.setScreenshotContentType(type);
        row.setScreenshotFilename(file.getOriginalFilename() == null ? "screenshot" : file.getOriginalFilename());
        if (contents != null && !contents.isBlank()) {
            row.setContents(contents.trim());
        }
        applyScreenshotReading(owner, id, row);
        row.setUpdatedAt(Instant.now());
        months.save(row);
        if (oldKey != null && !oldKey.equals(newKey)) {
            try {
                blobStore.delete(oldKey);
            } catch (IOException ignored) {
                // The new capture is already saved.
            }
        }
        return build(owner, year, month);
    }

    @Transactional
    public MarketsPersonalMonthPageDto readScreenshot(long id, int year, int month) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        requireAccount(id, owner);
        MarketsPersonalAccountMonth row = months.findByAccountIdAndYearAndMonth(id, year, month)
                .orElseThrow(() -> new NotFoundException("No screenshot for this month"));
        if (row.getScreenshotKey() == null || row.getScreenshotKey().isBlank()) {
            throw new NotFoundException("No screenshot for this month");
        }
        applyScreenshotReading(owner, id, row);
        row.setUpdatedAt(Instant.now());
        months.save(row);
        return build(owner, year, month);
    }

    @Transactional(readOnly = true)
    public ScreenshotFile screenshot(long id, int year, int month) {
        validatePeriod(year, month);
        long owner = currentUser.requireUserId();
        requireAccount(id, owner);
        MarketsPersonalAccountMonth row = months.findByAccountIdAndYearAndMonth(id, year, month)
                .orElseThrow(() -> new NotFoundException("No screenshot for this month"));
        if (row.getScreenshotKey() == null || row.getScreenshotKey().isBlank()) {
            throw new NotFoundException("No screenshot for this month");
        }
        try {
            return new ScreenshotFile(
                    blobStore.readAllBytes(row.getScreenshotKey()),
                    row.getScreenshotContentType() == null ? "image/png" : row.getScreenshotContentType(),
                    row.getScreenshotFilename() == null ? "screenshot" : row.getScreenshotFilename());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private MarketsPersonalMonthPageDto build(long owner, int year, int month) {
        List<MarketsPersonalAccount> rows =
                accounts.findByOwnerUserIdAndArchivedFalseOrderBySideAscSortOrderAscIdAsc(owner);
        Map<Long, MarketsPersonalAccountMonth> current = index(months.findByOwnerUserIdAndYearAndMonth(owner, year, month));
        LocalDate prior = LocalDate.of(year, month, 1).minusMonths(1);
        Map<Long, MarketsPersonalAccountMonth> previous =
                index(months.findByOwnerUserIdAndYearAndMonth(owner, prior.getYear(), prior.getMonthValue()));

        List<MarketsPersonalAccountCardDto> receivables = new ArrayList<>();
        List<MarketsPersonalAccountCardDto> payables = new ArrayList<>();
        for (MarketsPersonalAccount account : rows) {
            MarketsPersonalAccountCardDto card = card(account, current.get(account.getId()), previous.get(account.getId()));
            if (PAYABLE.equals(account.getSide())) {
                payables.add(card);
            } else {
                receivables.add(card);
            }
        }

        BigDecimal receivablesTotal = sum(receivables);
        BigDecimal payablesTotal = sum(payables);
        BigDecimal net = receivablesTotal.subtract(payablesTotal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal priorNet = priorNet(rows, previous);
        BigDecimal netChange = priorNet == null ? null : net.subtract(priorNet).setScale(2, RoundingMode.HALF_UP);

        return new MarketsPersonalMonthPageDto(
                year,
                month,
                receivablesTotal,
                payablesTotal,
                net,
                priorNet,
                netChange,
                updatedCount(receivables),
                receivables.size(),
                updatedCount(payables),
                payables.size(),
                receivables,
                payables,
                report(year, month, receivables, payables, receivablesTotal, payablesTotal, net, netChange));
    }

    private static BigDecimal priorNet(
            List<MarketsPersonalAccount> rows, Map<Long, MarketsPersonalAccountMonth> previous) {
        boolean any = false;
        BigDecimal receivables = BigDecimal.ZERO;
        BigDecimal payables = BigDecimal.ZERO;
        for (MarketsPersonalAccount account : rows) {
            MarketsPersonalAccountMonth month = previous.get(account.getId());
            if (month == null || month.getBalance() == null) {
                continue;
            }
            any = true;
            if (PAYABLE.equals(account.getSide())) {
                payables = payables.add(month.getBalance());
            } else {
                receivables = receivables.add(month.getBalance());
            }
        }
        if (!any) {
            return null;
        }
        return receivables.subtract(payables).setScale(2, RoundingMode.HALF_UP);
    }

    private static MarketsPersonalAccountCardDto card(
            MarketsPersonalAccount account, MarketsPersonalAccountMonth current, MarketsPersonalAccountMonth prior) {
        BigDecimal balance = current == null ? null : current.getBalance();
        BigDecimal priorBalance = prior == null ? null : prior.getBalance();
        BigDecimal change = balance == null || priorBalance == null
                ? null
                : balance.subtract(priorBalance).setScale(2, RoundingMode.HALF_UP);
        boolean shot = current != null && current.getScreenshotKey() != null && !current.getScreenshotKey().isBlank();
        return new MarketsPersonalAccountCardDto(
                account.getId(),
                account.getSide(),
                account.getKind(),
                account.getName(),
                account.getInstitution(),
                account.getLast4(),
                account.getNotes(),
                balance,
                priorBalance,
                change,
                current == null ? null : current.getAsOf(),
                current == null || current.getContents() == null ? "" : current.getContents(),
                shot,
                shot ? current.getScreenshotFilename() : null);
    }

    private void applyScreenshotReading(long owner, long accountId, MarketsPersonalAccountMonth row) {
        if (row.getScreenshotKey() == null || row.getScreenshotKey().isBlank()) {
            return;
        }
        boolean needsBalance = row.getBalance() == null;
        boolean needsContents = row.getContents() == null || row.getContents().isBlank();
        if (!needsBalance && !needsContents) {
            return;
        }
        MarketsPersonalAccount account = requireAccount(accountId, owner);
        byte[] bytes;
        try {
            bytes = blobStore.readAllBytes(row.getScreenshotKey());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        MarketsPersonalScreenshotReader.Reading reading =
                screenshotReader.read(bytes, row.getScreenshotContentType(), account.getSide());
        if (needsBalance && reading.balance() != null) {
            row.setBalance(reading.balance());
        }
        if (needsContents && reading.contents() != null && !reading.contents().isBlank()) {
            row.setContents(reading.contents());
        }
    }

    private MarketsPersonalAccountMonth monthRow(long owner, long accountId, int year, int month) {
        return months.findByAccountIdAndYearAndMonth(accountId, year, month).orElseGet(() -> {
            Instant now = Instant.now();
            MarketsPersonalAccountMonth row = new MarketsPersonalAccountMonth();
            row.setOwnerUserId(owner);
            row.setAccountId(accountId);
            row.setYear(year);
            row.setMonth(month);
            row.setContents("");
            row.setCreatedAt(now);
            row.setUpdatedAt(now);
            return months.save(row);
        });
    }

    private void applyAccount(MarketsPersonalAccount row, MarketsPersonalAccountWriteDto body) {
        String side = normalize(body.side());
        if (!RECEIVABLE.equals(side) && !PAYABLE.equals(side)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Side must be receivable or payable");
        }
        String kind = normalize(body.kind());
        Set<String> allowed = RECEIVABLE.equals(side) ? RECEIVABLE_KINDS : PAYABLE_KINDS;
        if (!allowed.contains(kind)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a kind that matches this side");
        }
        String name = body.name() == null ? "" : body.name().trim();
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Account name is required");
        }
        String last4 = body.last4() == null ? "" : body.last4().replaceAll("\\D", "");
        if (last4.length() > 4) {
            last4 = last4.substring(last4.length() - 4);
        }
        row.setSide(side);
        row.setKind(kind);
        row.setName(name);
        row.setInstitution(body.institution() == null ? "" : body.institution().trim());
        row.setLast4(last4);
        row.setNotes(body.notes() == null ? "" : body.notes().trim());
    }

    private MarketsPersonalAccount requireAccount(long id, long owner) {
        MarketsPersonalAccount row = accounts.findByIdAndOwnerUserId(id, owner)
                .orElseThrow(() -> new NotFoundException("Personal account not found"));
        if (row.isArchived()) {
            throw new NotFoundException("Personal account not found");
        }
        return row;
    }

    private static Map<Long, MarketsPersonalAccountMonth> index(List<MarketsPersonalAccountMonth> rows) {
        Map<Long, MarketsPersonalAccountMonth> map = new HashMap<>();
        for (MarketsPersonalAccountMonth row : rows) {
            map.put(row.getAccountId(), row);
        }
        return map;
    }

    private static BigDecimal sum(List<MarketsPersonalAccountCardDto> cards) {
        BigDecimal total = BigDecimal.ZERO;
        for (MarketsPersonalAccountCardDto card : cards) {
            if (card.balance() != null) {
                total = total.add(card.balance());
            }
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private static int updatedCount(List<MarketsPersonalAccountCardDto> cards) {
        int n = 0;
        for (MarketsPersonalAccountCardDto card : cards) {
            if (card.balance() != null) {
                n++;
            }
        }
        return n;
    }

    private static String report(
            int year,
            int month,
            List<MarketsPersonalAccountCardDto> receivables,
            List<MarketsPersonalAccountCardDto> payables,
            BigDecimal receivablesTotal,
            BigDecimal payablesTotal,
            BigDecimal net,
            BigDecimal netChange) {
        String label = Month.of(month).getDisplayName(TextStyle.FULL, Locale.US) + " " + year;
        StringBuilder sb = new StringBuilder();
        sb.append("Personal accounts — ").append(label).append('\n');
        sb.append("Receivables ").append(money(receivablesTotal)).append('\n');
        for (MarketsPersonalAccountCardDto card : receivables) {
            sb.append("  ").append(line(card)).append('\n');
        }
        sb.append("Payables ").append(money(payablesTotal)).append('\n');
        for (MarketsPersonalAccountCardDto card : payables) {
            sb.append("  ").append(line(card)).append('\n');
        }
        sb.append("Net picture ").append(money(net));
        if (netChange != null) {
            sb.append(" (").append(signed(netChange)).append(" from the prior month)");
        }
        sb.append('\n');
        sb.append("Receivables are money held. Payables are amounts owed. Net picture is receivables minus payables.");
        return sb.toString();
    }

    private static String line(MarketsPersonalAccountCardDto card) {
        String name = card.name();
        if (card.last4() != null && !card.last4().isBlank()) {
            name = name + " ••••" + card.last4();
        }
        String amount = card.balance() == null ? "not updated" : money(card.balance());
        String shot = card.hasScreenshot() ? "; screenshot saved" : "";
        return name + "  " + amount + shot;
    }

    private static String money(BigDecimal value) {
        return NumberFormat.getCurrencyInstance(Locale.US).format(value);
    }

    private static String signed(BigDecimal value) {
        String plain = money(value.abs());
        return value.signum() < 0 ? "−" + plain : "+" + plain;
    }

    private static void validatePeriod(int year, int month) {
        if (year < 2020 || year > 2100 || month < 1 || month > 12) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid month");
        }
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private static String contentType(MultipartFile file) {
        String type = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (IMAGE_TYPES.contains(type)) {
            return type;
        }
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (name.endsWith(".png")) {
            return "image/png";
        }
        if (name.endsWith(".jpg") || name.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        if (name.endsWith(".webp")) {
            return "image/webp";
        }
        if (name.endsWith(".gif")) {
            return "image/gif";
        }
        return type;
    }

    public record ScreenshotFile(byte[] bytes, String contentType, String filename) {}
}
