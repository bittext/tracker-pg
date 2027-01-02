package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.MarketsPersonalAccount;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketsPersonalAccountRepository extends JpaRepository<MarketsPersonalAccount, Long> {

    List<MarketsPersonalAccount> findByOwnerUserIdAndArchivedFalseOrderBySideAscSortOrderAscIdAsc(long ownerUserId);

    Optional<MarketsPersonalAccount> findByIdAndOwnerUserId(long id, long ownerUserId);
}
