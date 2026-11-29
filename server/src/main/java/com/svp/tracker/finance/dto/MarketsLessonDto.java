package com.svp.tracker.finance.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record MarketsLessonDto(
        long id,
        String topic,
        String question,
        String summary,
        List<String> takeaways,
        String reportKey,
        LocalDate lessonDate,
        Instant updatedAt) {}
