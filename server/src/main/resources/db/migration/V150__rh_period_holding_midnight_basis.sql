-- Month and year holdings can now come from the 12 midnight Central capture.

ALTER TABLE robinhood_rh_period_holding_snapshot
    DROP CONSTRAINT chk_rh_period_holding_basis;

ALTER TABLE robinhood_rh_period_holding_snapshot
    ADD CONSTRAINT chk_rh_period_holding_basis
        CHECK (opening_basis IN ('PRIOR_CLOSE', 'FIRST_AVAILABLE', 'MIDNIGHT'));
