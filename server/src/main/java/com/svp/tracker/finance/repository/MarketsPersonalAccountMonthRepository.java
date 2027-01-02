package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.MarketsPersonalAccountMonth;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketsPersonalAccountMonthRepository extends JpaRepository<MarketsPersonalAccountMonth, Long> {

    List<MarketsPersonalAccountMonth> findByOwnerUserIdAndYearAndMonth(long ownerUserId, int year, int month);

    Optional<MarketsPersonalAccountMonth> findByAccountIdAndYearAndMonth(long accountId, int year, int month);
}
