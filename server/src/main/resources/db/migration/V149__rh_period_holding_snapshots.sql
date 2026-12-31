-- Opening holdings for each month start and year start, copied from Daily Tracker closes.

CREATE TABLE robinhood_rh_period_holding_snapshot (
    id                    BIGSERIAL PRIMARY KEY,
    owner_user_id         BIGINT         NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE,
    period_kind           VARCHAR(8)     NOT NULL,
    period_start          DATE           NOT NULL,
    account_suffix        VARCHAR(8)     NOT NULL,
    label                 VARCHAR(128)   NOT NULL,
    account_kind          VARCHAR(16)    NOT NULL,
    source_snapshot_id    BIGINT,
    source_snapshot_date  DATE           NOT NULL,
    source_snapshot_at    TIMESTAMPTZ    NOT NULL,
    opening_basis         VARCHAR(24)    NOT NULL,
    total_account_value   NUMERIC(19, 2) NOT NULL,
    cash_balance          NUMERIC(19, 2) NOT NULL,
    equity_market_value   NUMERIC(19, 2) NOT NULL,
    holdings_json         TEXT           NOT NULL DEFAULT '[]',
    captured_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_rh_period_holding_owner_kind_start_suffix
        UNIQUE (owner_user_id, period_kind, period_start, account_suffix),
    CONSTRAINT chk_rh_period_holding_kind CHECK (period_kind IN ('MONTH', 'YEAR')),
    CONSTRAINT chk_rh_period_holding_basis CHECK (opening_basis IN ('PRIOR_CLOSE', 'FIRST_AVAILABLE'))
);

CREATE INDEX idx_rh_period_holding_owner_start
    ON robinhood_rh_period_holding_snapshot (owner_user_id, period_start DESC, period_kind);
