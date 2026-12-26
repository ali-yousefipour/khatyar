-- Reversing this migration discards device-scoped summary rows. Export this
-- table before rollback if those summaries must be retained.
DROP TABLE IF EXISTS user_activity_daily_summaries;
DELETE FROM mobile_config WHERE config_key IN ('telemetry.upload_windows','retention.daily_summary_days');
