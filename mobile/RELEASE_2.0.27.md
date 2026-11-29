# Android 2.0.27 — connectivity and permissions recovery

- Distinguish disconnected devices from inconclusive reachability and recent API errors.
- Recover dashboard role permissions on network return, foreground and manual retry; retain valid scoped cached grants only until explicit denial.
- Bound loading UI and honor server retry deadlines; preserve existing queued requests and their UUIDs.
- No destructive queue migration or data clearing. Signed Myket release requires a verified matching production backend.
