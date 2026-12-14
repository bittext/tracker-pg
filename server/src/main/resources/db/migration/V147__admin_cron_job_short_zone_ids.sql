-- "CST" is a fixed offset the scheduler could not read, so the Robinhood capture job never ran. Use the Central region zone.
UPDATE admin_cron_job SET zone_id = 'America/Chicago' WHERE zone_id IN ('CST', 'CDT', 'CT');
UPDATE admin_cron_job SET zone_id = 'America/New_York' WHERE zone_id IN ('EST', 'EDT', 'ET');
