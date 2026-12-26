-- Radio v2 Data & Log Policy: non-destructive config seeds only.
-- Does not enable the summary cutover or alter existing administrator values.
INSERT INTO mobile_config (config_key,config_value,classification,description) VALUES
 ('telemetry.upload_windows','[{"start":"10:00","end":"12:00"},{"start":"15:00","end":"16:00"}]','sensitive','Local-time windows for daily summary upload, outside protected attendance windows'),
 ('retention.daily_summary_days','30','sensitive','Retention duration for daily aggregated telemetry summaries')
ON DUPLICATE KEY UPDATE config_key=VALUES(config_key);
