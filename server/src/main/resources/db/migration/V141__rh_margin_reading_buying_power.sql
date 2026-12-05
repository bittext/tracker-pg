-- What Robinhood's account sidebar adds to the margin page: buying power, the cash-only
-- buying power (options, futures, crypto) and the cash balance.
ALTER TABLE rh_margin_reading ADD COLUMN buying_power NUMERIC(19, 2);
ALTER TABLE rh_margin_reading ADD COLUMN cash_buying_power NUMERIC(19, 2);
ALTER TABLE rh_margin_reading ADD COLUMN cash_balance NUMERIC(19, 2);

-- Individual sidebar, Dec 5, 2026 12:34 AM CT. "Margin available" there equals buying power
-- (4 x excess equity), which is not the $24.18 shown on the margin page.
-- Predictions is the part of cash that is not margin used: -40,215.82 + 38,996.88.
INSERT INTO rh_margin_reading (owner_user_id, account_suffix, read_at, portfolio_value, maintenance_requirement,
                               buffer_amount, buffer_percent, margin_used, margin_available, predictions_value,
                               buying_power, cash_buying_power, cash_balance, note)
SELECT o.owner_user_id, '3370', TIMESTAMPTZ '2026-12-05 06:34:00+00', 29505.87, 20961.54,
       11802.64, 38.41, 38996.88, 34177.31, -1218.94,
       34177.31, 8544.33, -40215.82,
       'Robinhood account sidebar, Dec 5, 2026 12:34 AM CT. Margin available here is buying power (4 x excess equity of 8,544.33).'
FROM (SELECT DISTINCT owner_user_id FROM robinhood_rh_daily_snapshot WHERE account_suffix = '3370') o;
