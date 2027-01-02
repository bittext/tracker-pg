-- One saved balance and screenshot per account per day. The month picture uses the latest day.

CREATE TABLE markets_personal_account_capture (
    id                       BIGSERIAL PRIMARY KEY,
    owner_user_id            BIGINT         NOT NULL,
    account_id               BIGINT         NOT NULL REFERENCES markets_personal_account (id) ON DELETE CASCADE,
    as_of                    DATE           NOT NULL,
    balance                  NUMERIC(19, 2),
    contents                 TEXT           NOT NULL DEFAULT '',
    screenshot_key           TEXT,
    screenshot_content_type  TEXT,
    screenshot_filename      TEXT,
    created_at               TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_markets_personal_account_capture UNIQUE (account_id, as_of)
);

CREATE INDEX idx_markets_personal_account_capture_owner
    ON markets_personal_account_capture (owner_user_id, as_of);

CREATE INDEX idx_markets_personal_account_capture_account
    ON markets_personal_account_capture (account_id, as_of DESC);

INSERT INTO markets_personal_account_capture (
    owner_user_id,
    account_id,
    as_of,
    balance,
    contents,
    screenshot_key,
    screenshot_content_type,
    screenshot_filename,
    created_at,
    updated_at
)
SELECT
    owner_user_id,
    account_id,
    COALESCE(as_of, make_date(year, month, 1)),
    balance,
    COALESCE(contents, ''),
    screenshot_key,
    screenshot_content_type,
    screenshot_filename,
    created_at,
    updated_at
FROM markets_personal_account_month
ON CONFLICT (account_id, as_of) DO NOTHING;
