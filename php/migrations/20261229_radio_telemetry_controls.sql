-- Radio v2: explicit controls for daily summary types and per-window batch size.
-- Insert-only and idempotent: existing administrator values are never overwritten.
INSERT IGNORE INTO mobile_config (config_key,config_value,classification,description) VALUES
 ('telemetry.enabled_types','["app","vpn","gps","network","session"]','operational','Telemetry state categories allowed in daily summaries'),
 ('telemetry.max_summaries_per_upload','2','operational','Maximum pending daily summaries uploaded in one eligible window'),
 ('telemetry.upload_windows','[{"start":"10:00","end":"12:00"},{"start":"15:00","end":"16:00"}]','sensitive','Local-time windows for daily summary upload, outside protected attendance windows'),
 ('retention.daily_summary_days','30','sensitive','Retention duration for daily aggregated telemetry summaries');
