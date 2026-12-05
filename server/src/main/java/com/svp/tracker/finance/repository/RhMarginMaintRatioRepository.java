package com.svp.tracker.finance.repository;

import com.svp.tracker.finance.domain.RhMarginMaintRatio;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RhMarginMaintRatioRepository extends JpaRepository<RhMarginMaintRatio, Long> {

    List<RhMarginMaintRatio> findByOwnerUserIdAndAccountSuffixOrderBySymbolAsc(long ownerUserId, String accountSuffix);

    Optional<RhMarginMaintRatio> findByOwnerUserIdAndAccountSuffixAndSymbol(
            long ownerUserId, String accountSuffix, String symbol);
}
