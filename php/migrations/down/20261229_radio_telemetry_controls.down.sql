-- Keep the seeded controls and any administrator-edited values on rollback.
-- Removing configuration rows could silently reset an operational policy.
SET @radio_v2_telemetry_controls_rollback_noop = 1;
