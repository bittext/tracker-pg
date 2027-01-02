-- Personal receivables and payables, with one monthly balance and screenshot per account.

CREATE TABLE markets_personal_account (
    id              BIGSERIAL PRIMARY KEY,
    owner_user_id   BIGINT         NOT NULL,
    side            TEXT           NOT NULL,
    kind            TEXT           NOT NULL,
    name            TEXT           NOT NULL,
    institution     TEXT           NOT NULL DEFAULT '',
    last4           TEXT           NOT NULL DEFAULT '',
    notes           TEXT           NOT NULL DEFAULT '',
    sort_order      INT            NOT NULL DEFAULT 0,
    archived        BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_markets_personal_account_side CHECK (side IN ('RECEIVABLE', 'PAYABLE'))
);

CREATE INDEX idx_markets_personal_account_owner
    ON markets_personal_account (owner_user_id, archived, side, sort_order, id);

CREATE TABLE markets_personal_account_month (
    id                       BIGSERIAL PRIMARY KEY,
    owner_user_id            BIGINT         NOT NULL,
    account_id               BIGINT         NOT NULL REFERENCES markets_personal_account (id) ON DELETE CASCADE,
    year                     INT            NOT NULL,
    month                    INT            NOT NULL,
    balance                  NUMERIC(19, 2),
    as_of                    DATE,
    contents                 TEXT           NOT NULL DEFAULT '',
    screenshot_key           TEXT,
    screenshot_content_type  TEXT,
    screenshot_filename      TEXT,
    created_at               TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_markets_personal_account_month UNIQUE (account_id, year, month),
    CONSTRAINT chk_markets_personal_account_month CHECK (month BETWEEN 1 AND 12)
);

CREATE INDEX idx_markets_personal_account_month_owner
    ON markets_personal_account_month (owner_user_id, year, month);
