package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.MarketsLesson;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketsLessonRepository extends JpaRepository<MarketsLesson, Long> {

    List<MarketsLesson> findByOwnerUserIdOrderByLessonDateDescIdDesc(long ownerUserId);

    Optional<MarketsLesson> findByIdAndOwnerUserId(long id, long ownerUserId);
}
