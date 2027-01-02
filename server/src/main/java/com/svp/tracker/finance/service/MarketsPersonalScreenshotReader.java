package com.svp.tracker.finance.service;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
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
        if (reading.balance() != null) {
            return reading;
        }
        byte[] larger = upscale(image);
        if (larger == null) {
            return reading;
        }
        Reading retry = parse(ocr(larger, "png"), side);
        return retry.balance() != null ? retry : reading;
    }

    static Reading parse(String text, String side) {
        if (text == null || text.isBlank()) {
            return Reading.empty();
        }
        String contents = transcript(text);
        List<Candidate> candidates = candidates(text, side);
        if (candidates.isEmpty()) {
            return new Reading(null, contents);
        }
        candidates.sort(Comparator.comparingInt(Candidate::score).reversed().thenComparing(Candidate::amount, Comparator.reverseOrder()));
        Candidate best = candidates.get(0);
        if (best.score() < 2 && candidates.stream().filter(c -> c.amount().signum() > 0).count() != 1) {
            return new Reading(null, contents);
        }
        return new Reading(best.amount(), contents);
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
            String window = ((i > 0 ? lines[i - 1] : "") + " " + line + " " + (i + 1 < lines.length ? lines[i + 1] : ""))
                    .toLowerCase(Locale.ROOT);
            Matcher matcher = MONEY.matcher(line);
            while (matcher.find()) {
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

    public record Reading(BigDecimal balance, String contents) {
        static Reading empty() {
            return new Reading(null, "");
        }
    }

    private record Candidate(BigDecimal amount, int score) {}
}
