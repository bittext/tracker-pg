package com.svp.tracker.finance.service;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Reads a balance and a short transcript from a personal-account screenshot. */
@Component
public class MarketsPersonalScreenshotReader {

    private static final Logger log = LoggerFactory.getLogger(MarketsPersonalScreenshotReader.class);
    private static final Pattern MONEY = Pattern.compile(
            "(?<![\\d.])([+\\-−])?\\s*(\\$\\s*)?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\\.([0-9]{2})(?![\\d])");
    private static final List<String> BALANCE_WORDS = List.of(
            "available balance",
            "current balance",
            "statement balance",
            "account balance",
            "total balance",
            "total checking",
            "total savings",
            "ending balance",
            "new balance",
            "balance due",
            "amount due",
            "payoff",
            "outstanding",
            "balance");
    private static final List<String> NOT_BALANCE = List.of(
            "available credit",
            "credit limit",
            "minimum payment",
            "minimum due",
            "min payment",
            "rewards",
            "points",
            "deposit",
            "withdrawal",
            "this month");

    public Reading read(byte[] image, String contentType, String side) {
        if (image == null || image.length == 0) {
            return Reading.empty();
        }
        String text = ocr(image, extension(contentType));
        Reading reading = parse(text, side);
        if (reading.balance() != null && (!"PAYABLE".equals(side) || reading.payBy() != null)) {
            return reading;
        }
        byte[] larger = upscale(image);
        if (larger == null) {
            return reading;
        }
        Reading retry = parse(ocr(larger, "png"), side);
        if (retry.balance() != null && (!"PAYABLE".equals(side) || retry.payBy() != null || reading.payBy() == null)) {
            return retry.payBy() == null && reading.payBy() != null
                    ? new Reading(retry.balance(), retry.contents(), reading.payBy(), first(retry.institution(), reading.institution()), first(retry.last4(), reading.last4()))
                    : retry;
        }
        return reading;
    }

    static Reading parse(String text, String side) {
        if (text == null || text.isBlank()) {
            return Reading.empty();
        }
        String contents = transcript(text);
        LocalDate payBy = "PAYABLE".equals(side) ? payBy(text) : null;
        String institution = institution(text);
        String last4 = last4(text);
        List<Candidate> candidates = candidates(text, side);
        if (candidates.isEmpty()) {
            return new Reading(null, contents, payBy, institution, last4);
        }
        candidates.sort(Comparator.comparingInt(Candidate::score).reversed().thenComparing(Candidate::amount, Comparator.reverseOrder()));
        Candidate best = candidates.get(0);
        if (best.score() < 2 && candidates.stream().filter(c -> c.amount().signum() > 0).count() != 1) {
            return new Reading(null, contents, payBy, institution, last4);
        }
        return new Reading(best.amount(), contents, payBy, institution, last4);
    }

    private String ocr(byte[] image, String extension) {
        String bin = tesseract();
        if (bin == null) {
            log.warn("Screenshot reading skipped because tesseract is not installed");
            return "";
        }
        Path file = null;
        try {
            file = Files.createTempFile("personal-shot-", "." + extension);
            Files.write(file, image);
            Process process = new ProcessBuilder(bin, file.toAbsolutePath().toString(), "stdout", "-l", "eng", "--psm", "6")
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();
            String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            if (!process.waitFor(25, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                log.warn("Screenshot reading timed out");
                return "";
            }
            if (process.exitValue() != 0) {
                log.warn("Screenshot reading failed");
                return "";
            }
            return output;
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.warn("Screenshot reading failed");
            return "";
        } finally {
            if (file != null) {
                try {
                    Files.deleteIfExists(file);
                } catch (IOException ignored) {
                    // Temp cleanup is best effort.
                }
            }
        }
    }

    private static List<Candidate> candidates(String text, String side) {
        String[] lines = text.split("\\R");
        List<Candidate> found = new ArrayList<>();
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i];
            String next = i + 1 < lines.length ? lines[i + 1].toLowerCase(Locale.ROOT) : "";
            String window = ((i > 0 ? lines[i - 1] : "") + " " + line + " " + next).toLowerCase(Locale.ROOT);
            Matcher matcher = MONEY.matcher(line);
            int amountIndex = 0;
            int amountCount = 0;
            Matcher counter = MONEY.matcher(line);
            while (counter.find()) {
                amountCount++;
            }
            while (matcher.find()) {
                boolean lastOnLine = amountIndex == amountCount - 1;
                amountIndex++;
                if (lastOnLine && amountCount > 1 && next.contains("available credit")) {
                    continue;
                }
                BigDecimal amount = money(matcher.group(3), matcher.group(4));
                if (amount == null) {
                    continue;
                }
                int score = 1;
                boolean dollar = matcher.group(2) != null;
                boolean signed = matcher.group(1) != null;
                if (dollar) {
                    score += 4;
                }
                if (signed) {
                    score -= 4;
                }
                if (containsAny(window, BALANCE_WORDS)) {
                    score += 6;
                }
                if (i > 0 && containsAny(lines[i - 1].toLowerCase(Locale.ROOT), BALANCE_WORDS)) {
                    score += 3;
                }
                if (containsAny(window, NOT_BALANCE)) {
                    score -= 6;
                }
                if ("PAYABLE".equals(side) && window.contains("available credit")) {
                    score -= 6;
                }
                if (amount.signum() == 0) {
                    score -= 3;
                }
                found.add(new Candidate(amount, score));
            }
        }
        boolean anyPositive = found.stream().anyMatch(c -> c.amount().signum() > 0);
        if (anyPositive) {
            found.removeIf(c -> c.amount().signum() == 0);
        }
        return found;
    }

    private static BigDecimal money(String whole, String cents) {
        try {
            return new BigDecimal(whole.replace(",", "") + "." + cents).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String transcript(String text) {
        StringBuilder sb = new StringBuilder();
        for (String raw : text.split("\\R")) {
            String line = raw.replaceAll("\\s+", " ").trim();
            String lower = line.toLowerCase(Locale.ROOT);
            if (line.length() < 2
                    || lower.contains("browse")
                    || lower.contains("no file selected")
                    || lower.contains("save capture")
                    || lower.contains("bookmarks")
                    || lower.contains("dashboard")
                    || lower.contains("statements & documents")) {
                continue;
            }
            if (sb.length() > 0) {
                sb.append('\n');
            }
            sb.append(line);
            if (sb.length() >= 1800) {
                break;
            }
        }
        String value = sb.toString();
        return value.length() > 1800 ? value.substring(0, 1800) : value;
    }

    private static boolean containsAny(String text, List<String> words) {
        for (String word : words) {
            if (text.contains(word)) {
                return true;
            }
        }
        return false;
    }

    private static byte[] upscale(byte[] image) {
        try {
            BufferedImage source = ImageIO.read(new ByteArrayInputStream(image));
            if (source == null || source.getWidth() >= 1600) {
                return null;
            }
            int width = source.getWidth() * 2;
            int height = source.getHeight() * 2;
            BufferedImage scaled = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            Graphics2D graphics = scaled.createGraphics();
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.drawImage(source, 0, 0, width, height, null);
            graphics.dispose();
            var out = new java.io.ByteArrayOutputStream();
            if (!ImageIO.write(scaled, "png", out)) {
                return null;
            }
            return out.toByteArray();
        } catch (IOException e) {
            return null;
        }
    }

    private static String tesseract() {
        for (String candidate : List.of("/opt/homebrew/bin/tesseract", "/usr/bin/tesseract", "/usr/local/bin/tesseract", "tesseract")) {
            if ("tesseract".equals(candidate) || Files.isExecutable(Path.of(candidate))) {
                return candidate;
            }
        }
        return null;
    }

    private static String extension(String contentType) {
        String type = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        if (type.contains("jpeg") || type.contains("jpg")) {
            return "jpg";
        }
        if (type.contains("webp")) {
            return "webp";
        }
        if (type.contains("gif")) {
            return "gif";
        }
        return "png";
    }

    private static LocalDate payBy(String text) {
        String[] lines = text.split("\\R");
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].toLowerCase(Locale.ROOT);
            if (!(line.contains("payment due") || line.contains("due date") || line.contains("pay by") || line.contains("due on"))) {
                continue;
            }
            LocalDate found = firstDate(lines[i]);
            if (found == null && i > 0) {
                found = firstDate(lines[i - 1]);
            }
            if (found == null && i + 1 < lines.length) {
                found = firstDate(lines[i + 1]);
            }
            if (found != null) {
                return found;
            }
        }
        Matcher scheduled = Pattern.compile("(?i)(?:automatic payment|payment) for ([A-Za-z]{3,9} \\d{1,2}, \\d{4})").matcher(text);
        if (scheduled.find()) {
            return parseDate(scheduled.group(1));
        }
        return null;
    }

    private static LocalDate firstDate(String text) {
        Matcher named = Pattern.compile("(?i)\\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+(\\d{1,2}),?\\s+(\\d{4})\\b")
                .matcher(text);
        if (named.find()) {
            return parseDate(named.group(1) + " " + named.group(2) + ", " + named.group(3));
        }
        Matcher numeric = Pattern.compile("\\b(\\d{1,2})/(\\d{1,2})/(\\d{2,4})\\b").matcher(text);
        if (numeric.find()) {
            int year = Integer.parseInt(numeric.group(3));
            if (year < 100) {
                year += 2000;
            }
            try {
                return LocalDate.of(year, Integer.parseInt(numeric.group(1)), Integer.parseInt(numeric.group(2)));
            } catch (RuntimeException e) {
                return null;
            }
        }
        return null;
    }

    private static LocalDate parseDate(String text) {
        String normalized = text.trim().replaceAll("\\s+", " ");
        for (DateTimeFormatter formatter : List.of(
                DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.US),
                DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.US),
                DateTimeFormatter.ofPattern("MMM d yyyy", Locale.US))) {
            try {
                return LocalDate.parse(normalized, formatter);
            } catch (DateTimeParseException ignored) {
                // Try the next written form.
            }
        }
        String[] parts = normalized.replace(",", "").split(" ");
        if (parts.length == 3) {
            Month month = month(parts[0]);
            if (month != null) {
                try {
                    return LocalDate.of(Integer.parseInt(parts[2]), month, Integer.parseInt(parts[1]));
                } catch (RuntimeException e) {
                    return null;
                }
            }
        }
        return null;
    }

    private static Month month(String value) {
        String key = value.toLowerCase(Locale.ROOT);
        for (Month month : Month.values()) {
            String name = month.name().toLowerCase(Locale.ROOT);
            if (name.startsWith(key) || key.startsWith(name.substring(0, 3))) {
                return month;
            }
        }
        return null;
    }

    private static String institution(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        if (lower.contains("chase")) {
            return "Chase";
        }
        if (lower.contains("american express") || lower.contains("amex")) {
            return "American Express";
        }
        if (lower.contains("capital one")) {
            return "Capital One";
        }
        if (lower.contains("bank of america")) {
            return "Bank of America";
        }
        if (lower.contains("wells fargo")) {
            return "Wells Fargo";
        }
        if (lower.contains("discover")) {
            return "Discover";
        }
        if (lower.contains("citi")) {
            return "Citi";
        }
        return "";
    }

    private static String last4(String text) {
        Matcher matcher = Pattern.compile("(?:\\.{2,}|•{2,}|\\*{2,}|ending(?:\\s+in)?|x{2,})\\s*\\(?\\s*(\\d{4})", Pattern.CASE_INSENSITIVE)
                .matcher(text);
        if (matcher.find()) {
            return matcher.group(1);
        }
        Matcher paren = Pattern.compile("\\(\\s*\\.{2,}\\s*(\\d{4})\\s*\\)").matcher(text);
        return paren.find() ? paren.group(1) : "";
    }

    private static String first(String primary, String fallback) {
        return primary == null || primary.isBlank() ? (fallback == null ? "" : fallback) : primary;
    }

    public record Reading(BigDecimal balance, String contents, LocalDate payBy, String institution, String last4) {
        static Reading empty() {
            return new Reading(null, "", null, "", "");
        }
    }

    private record Candidate(BigDecimal amount, int score) {}
}
