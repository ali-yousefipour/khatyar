# Android 2.0.25 — API capacity and delivery reliability

- Central HTTP transport honors server 429/503 Retry-After across independent background workers and screens. Shared host 503 without a header receives a short jittered cooldown; malformed proxy responses do not trigger request storms.
- Stable request UUIDs survive queued replay. Telemetry 409 with Retry-After is retained, and only an explicit ok:true acknowledgement (including expired telemetry acknowledgements) clears a queued telemetry request.
- Late 401 responses reuse an already renewed token rather than rotating it again; authentication and attendance priority remain intact when the server accepts traffic.
- Existing multipart JPG upload and business receipt protection remain unchanged. Android uses HTTPS APIs, never direct MySQL credentials or connections.
- Compatible with the new compact telemetry receipt ledger after the server-side migration is activated. This release does not require a new database schema beyond that earlier migration.

Validation: mocked capacity response regression, existing independent mobile tests, API and backend tests, signed Myket build and matching healthy backend gate. Real-device weak-network and authenticated production traffic tests remain required before declaring zero connection errors.
