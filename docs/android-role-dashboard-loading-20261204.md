# Role dashboard loading

`mobile/src/screens/RoleDashboardScreen.js` previously awaited both dashboard endpoints concurrently before displaying either result. It now uses the primary endpoint first and the existing compatibility endpoint only on failure/invalid data. A synchronous in-flight guard coalesces repeated loading; the active-screen guard discards results after unmount. Existing data remains visible after a failed refresh. No API, scoring, role scope or version changes.

`mobile/scripts/test-role-dashboard-loading.cjs` exercises the production loader with primary success, fallback, total failure, repeated calls and unmount. Physical device acceptance and actual server latency remain unverified; this fixes client request coordination, not a proven server bottleneck.
