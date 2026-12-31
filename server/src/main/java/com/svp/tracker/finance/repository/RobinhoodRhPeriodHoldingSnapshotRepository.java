package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.RobinhoodRhPeriodHoldingSnapshot;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RobinhoodRhPeriodHoldingSnapshotRepository
        extends JpaRepository<RobinhoodRhPeriodHoldingSnapshot, Long> {

    Optional<RobinhoodRhPeriodHoldingSnapshot>
            findByOwnerUserIdAndPeriodKindAndPeriodStartAndAccountSuffix(
                    long ownerUserId, String periodKind, LocalDate periodStart, String accountSuffix);

    List<RobinhoodRhPeriodHoldingSnapshot> findByOwnerUserIdAndPeriodStartBetweenOrderByPeriodStartAscAccountSuffixAsc(
            long ownerUserId, LocalDate from, LocalDate to);

    List<RobinhoodRhPeriodHoldingSnapshot> findByOwnerUserIdAndOpeningBasisNot(long ownerUserId, String openingBasis);
}
