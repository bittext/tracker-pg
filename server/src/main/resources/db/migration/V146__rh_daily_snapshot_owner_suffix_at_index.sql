-- "Latest capture per account" (findLatestTotalsBySuffix) runs MAX(snapshot_at) per account for every row the
-- owner has. Without an index on snapshot_at each of those lookups scanned the owner's rows, which pinned the
-- database CPU and held pooled connections for minutes. This index makes each lookup a single index probe.
CREATE INDEX IF NOT EXISTS idx_rh_daily_snapshot_owner_suffix_at
    ON robinhood_rh_daily_snapshot (owner_user_id, account_suffix, snapshot_at DESC);
