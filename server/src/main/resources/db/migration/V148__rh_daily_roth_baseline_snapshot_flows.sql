-- The Roth IRA (2835) was first captured on 2026-11-28. With no earlier snapshot, its lifetime transfers
-- ($9,585.77) were booked into that one period. Reset those first-capture rows to a clean baseline.
UPDATE robinhood_rh_daily_snapshot
SET period_added = 0,
    period_removed = 0,
    period_value_change = 0,
    flows_json = '[]'
WHERE account_suffix = '2835'
  AND snapshot_date = DATE '2026-11-28'
  AND period_start_date IS NULL;
