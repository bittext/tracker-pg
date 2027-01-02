package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.MarketsPersonalAccountCapture;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketsPersonalAccountCaptureRepository extends JpaRepository<MarketsPersonalAccountCapture, Long> {

    List<MarketsPersonalAccountCapture> findByOwnerUserIdOrderByAsOfDescIdDesc(long ownerUserId);

    List<MarketsPersonalAccountCapture> findByAccountIdOrderByAsOfDescIdDesc(long accountId);

    Optional<MarketsPersonalAccountCapture> findByAccountIdAndAsOf(long accountId, LocalDate asOf);
}
