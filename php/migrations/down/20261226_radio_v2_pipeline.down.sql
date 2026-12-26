-- Removes only the Phase 2-5 Radio v2 pipeline tables. Export evidence first.
DROP TABLE IF EXISTS database_log_retention_runs;
DROP TABLE IF EXISTS radio_v2_metrics_minute;
DROP TABLE IF EXISTS mobile_activity_daily_summaries;
