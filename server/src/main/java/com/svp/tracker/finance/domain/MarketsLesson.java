package com.svp.tracker.finance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "markets_lesson")
@Getter
@Setter
@NoArgsConstructor
public class MarketsLesson {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "topic", nullable = false, length = 200)
    private String topic;

    @Column(name = "question", nullable = false, columnDefinition = "TEXT")
    private String question;

    @Column(name = "summary", nullable = false, columnDefinition = "TEXT")
    private String summary;

    /** One takeaway per line. */
    @Column(name = "takeaways", nullable = false, columnDefinition = "TEXT")
    private String takeaways;

    /** Names a full review page in the web app; null for plain lessons. */
    @Column(name = "report_key", length = 64)
    private String reportKey;

    @Column(name = "lesson_date", nullable = false)
    private LocalDate lessonDate;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
