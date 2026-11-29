package com.svp.tracker.finance.service;

import com.svp.tracker.auth.security.CurrentUserService;
import com.svp.tracker.finance.domain.MarketsLesson;
import com.svp.tracker.finance.dto.MarketsLessonDto;
import com.svp.tracker.finance.dto.MarketsLessonWriteRequest;
import com.svp.tracker.finance.repository.MarketsLessonRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class MarketsLessonService {

    private static final ZoneId CENTRAL = ZoneId.of("America/Chicago");

    private final CurrentUserService currentUser;
    private final MarketsLessonRepository repository;

    @Transactional(readOnly = true)
    public List<MarketsLessonDto> list() {
        return repository.findByOwnerUserIdOrderByLessonDateDescIdDesc(currentUser.requireUserId()).stream()
                .map(MarketsLessonService::toDto)
                .toList();
    }

    @Transactional
    public MarketsLessonDto create(MarketsLessonWriteRequest body) {
        MarketsLesson row = new MarketsLesson();
        row.setOwnerUserId(currentUser.requireUserId());
        row.setCreatedAt(Instant.now());
        apply(row, body);
        return toDto(repository.save(row));
    }

    @Transactional
    public MarketsLessonDto update(long id, MarketsLessonWriteRequest body) {
        MarketsLesson row = find(id);
        apply(row, body);
        return toDto(repository.save(row));
    }

    @Transactional
    public void delete(long id) {
        repository.delete(find(id));
    }

    private MarketsLesson find(long id) {
        return repository
                .findByIdAndOwnerUserId(id, currentUser.requireUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
    }

    private static void apply(MarketsLesson row, MarketsLessonWriteRequest body) {
        if (body == null || body.topic() == null || body.topic().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A topic is required");
        }
        row.setTopic(clip(body.topic().trim(), 200));
        row.setQuestion(body.question() == null ? "" : body.question().trim());
        row.setSummary(body.summary() == null ? "" : body.summary().trim());
        row.setTakeaways(joinTakeaways(body.takeaways()));
        row.setLessonDate(body.lessonDate() == null ? LocalDate.now(CENTRAL) : body.lessonDate());
        row.setUpdatedAt(Instant.now());
    }

    static String joinTakeaways(List<String> takeaways) {
        if (takeaways == null) {
            return "";
        }
        return takeaways.stream()
                .filter(t -> t != null && !t.isBlank())
                .map(t -> t.replace('\n', ' ').trim())
                .reduce((a, b) -> a + "\n" + b)
                .orElse("");
    }

    static List<String> splitTakeaways(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return Arrays.stream(text.split("\n")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    private static String clip(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max);
    }

    private static MarketsLessonDto toDto(MarketsLesson r) {
        return new MarketsLessonDto(
                r.getId(),
                r.getTopic(),
                r.getQuestion(),
                r.getSummary(),
                splitTakeaways(r.getTakeaways()),
                r.getReportKey(),
                r.getLessonDate(),
                r.getUpdatedAt());
    }
}
