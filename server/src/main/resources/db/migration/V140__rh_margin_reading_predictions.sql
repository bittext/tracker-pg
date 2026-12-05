-- Robinhood's margin page also lists the Predictions balance next to Equity and Margin used.
ALTER TABLE rh_margin_reading ADD COLUMN predictions_value NUMERIC(19, 2);

-- Dec 4, 2026 reading: Predictions -$1,272.58.
UPDATE rh_margin_reading
SET predictions_value = -1272.58
WHERE read_at = TIMESTAMPTZ '2026-12-05 04:30:00+00'
  AND margin_used = 38996.88;
