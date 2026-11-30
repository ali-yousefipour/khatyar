# Khatyar 2.0.33 (20033)

Includes PR #86: native multipart upload for a single durable checklist JPEG. Preserves operation identifier and pinned evidence, uses shared timeout and capacity controls, and does not issue a second POST after an ambiguous failure. Existing queued records remain intact; upgrade without clearing application data. Regression tests passed on the fix PR; actual-device delivery and production server reachability still require verification. Signed APK publication is gated on compatible backend deployment.
