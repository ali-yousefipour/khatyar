# Station save: geofence failures must roll back

The December 4 follow-up reviewed the seven upstream commits through `704b308cd` and fast-forwarded the local checkout without changing existing untracked files. Annual entitlement readability (26-unit main values, 18-unit labels), image session renewal and leave-balance API integration were already present upstream.

## Correction

`php/app/station-wizard-api.php`: the existing save transaction calls `sw_sync_geo` before commit. That helper swallowed both DELETE and INSERT failures. An INSERT failure could therefore commit a station update after deleting its previous attendance geofence. Database write failures now propagate to the existing rollback/error handler. The optional error-radius setting fallback remains unchanged. No schema, access rule, version or API field changed.

`php/tests/station_geofence_atomicity_test.php`: runs the production helper with injected DELETE/INSERT failures and checks propagation to a simulated caller rollback; also checks successful replacement. This is not a production MySQL transaction test. The regression workflow runs it alongside existing station checks.

## Remaining acceptance

Physical image display and large-font leave-modal layout require the corrected APK and a connected device. ADB reported no device in this session. No signed APK build was started. Complete 61-item panel/backend audit and low-memory/ANR acceptance remain unverified. Files written before a failed station transaction can remain orphaned; this change preserves database state, not transactional filesystem cleanup.
