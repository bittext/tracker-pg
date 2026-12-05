-- Individual ••••3370: per-stock maintenance ratios and Robinhood's own margin readings.
-- Robinhood's API gives portfolio value, cash and equity but not the maintenance requirement, so the app keeps
-- the ratios shown on robinhood.com/margin/status and the totals typed in from that page.

CREATE TABLE rh_margin_maint_ratio (
    id             BIGSERIAL PRIMARY KEY,
    owner_user_id  BIGINT        NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE,
    account_suffix VARCHAR(8)    NOT NULL DEFAULT '3370',
    symbol         VARCHAR(32)   NOT NULL,
    ratio_percent  NUMERIC(6, 2) NOT NULL CHECK (ratio_percent >= 0 AND ratio_percent <= 100),
    source         VARCHAR(16)   NOT NULL DEFAULT 'ENTERED',
    note           TEXT,
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_rh_margin_maint_ratio UNIQUE (owner_user_id, account_suffix, symbol)
);

CREATE TABLE rh_margin_reading (
    id                      BIGSERIAL PRIMARY KEY,
    owner_user_id           BIGINT         NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE,
    account_suffix          VARCHAR(8)     NOT NULL DEFAULT '3370',
    read_at                 TIMESTAMPTZ    NOT NULL,
    portfolio_value         NUMERIC(19, 2),
    maintenance_requirement NUMERIC(19, 2),
    buffer_amount           NUMERIC(19, 2),
    buffer_percent          NUMERIC(8, 2),
    margin_used             NUMERIC(19, 2),
    margin_available        NUMERIC(19, 2),
    note                    TEXT,
    created_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rh_margin_reading_owner_at
    ON rh_margin_reading (owner_user_id, account_suffix, read_at DESC);

-- First reading and ratios: robinhood.com/margin/status, Dec 4, 2026 10:30 PM CT.
INSERT INTO rh_margin_maint_ratio (owner_user_id, account_suffix, symbol, ratio_percent, source, note)
SELECT o.owner_user_id, '3370', r.symbol, r.ratio_percent, 'ENTERED', 'Robinhood margin page, Dec 4, 2026'
FROM (SELECT DISTINCT owner_user_id FROM robinhood_rh_daily_snapshot WHERE account_suffix = '3370') o
CROSS JOIN (VALUES ('SNDK', 30.00), ('MRNA', 25.00), ('ANT', 100.00)) AS r (symbol, ratio_percent);

INSERT INTO rh_margin_reading (owner_user_id, account_suffix, read_at, portfolio_value, maintenance_requirement,
                               buffer_amount, buffer_percent, margin_used, margin_available, note)
SELECT o.owner_user_id, '3370', TIMESTAMPTZ '2026-12-05 04:30:00+00', 30724.81, 20961.54, 11802.64, 38.41,
       38996.88, 24.18, 'Robinhood margin page, Dec 4, 2026 10:30 PM CT'
FROM (SELECT DISTINCT owner_user_id FROM robinhood_rh_daily_snapshot WHERE account_suffix = '3370') o;
