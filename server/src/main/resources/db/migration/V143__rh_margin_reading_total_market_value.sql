-- Total market value ("Total margin" on Robinhood's margin page): equity plus margin used.
-- The live margin figures scale Robinhood's maintenance requirement by this, so they follow the
-- printed number instead of a flat estimate.
ALTER TABLE rh_margin_reading ADD COLUMN total_market_value NUMERIC(19, 2);

-- Total market value on the earlier margin page reading: equity 30,724.81 + margin used 38,996.88.
UPDATE rh_margin_reading
SET total_market_value = 69721.69
WHERE account_suffix = '3370' AND read_at = TIMESTAMPTZ '2026-12-05 04:30:00+00';

-- Margin page, Dec 5, 2026: Total margin 69,362.22, margin used 38,996.88, margin maintenance 21,625.97,
-- rate 5.25%, Gold fee 4.17 a month, unpaid interest 0.00. The time is when this was added.
INSERT INTO rh_margin_reading (owner_user_id, account_suffix, read_at, maintenance_requirement, margin_used,
                               total_market_value, note)
SELECT o.owner_user_id, '3370', now(), 21625.97, 38996.88, 69362.22,
       'Robinhood margin page, Dec 5, 2026 (typed from screenshot, time approximate): total margin 69,362.22, margin maintenance 21,625.97, rate 5.25%, Gold fee 4.17/mo, unpaid interest 0.00.'
FROM (SELECT DISTINCT owner_user_id FROM robinhood_rh_daily_snapshot WHERE account_suffix = '3370') o;
