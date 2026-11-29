package com.svp.tracker.finance.dto;

import java.time.LocalDate;
import java.util.List;

public record MarketsLessonWriteRequest(
        String topic, String question, String summary, List<String> takeaways, LocalDate lessonDate) {}
