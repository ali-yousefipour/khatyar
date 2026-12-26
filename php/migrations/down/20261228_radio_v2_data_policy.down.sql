-- Remove only the two config keys introduced by 20261228_radio_v2_data_policy.sql.
DELETE FROM mobile_config WHERE config_key IN ('telemetry.upload_windows','retention.daily_summary_days');
