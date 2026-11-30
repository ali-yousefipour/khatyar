# Khatyar 2.0.34 (20034)

Includes PR #88. National-ID editing preserves the original digits and leading zeros, with normalization at lookup time. The connectivity banner observes actual transport and queue changes, ignores stale errors and synthetic capacity pauses, and distinguishes isolated failures from sustained unavailability without extra polling. Existing checklist native multipart transport is preserved. Upgrade without clearing application data. Real-device acceptance and production deployment must be verified separately.
