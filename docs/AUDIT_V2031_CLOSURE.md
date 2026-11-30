# Audit v2.0.31 — closure candidate (PR #84)

Status: draft / OPEN until all operational and remaining code gates pass. Base 8ef8d64 (v2.0.31); this branch does not publish or bump production versions. Old receipt and queue records are retained without inventing hashes.

## Protocol and storage
- New checklist and report submissions persist the original operation identifier and evidence before attempting network. Identifiers are the existing durable q_/challenge format, not RFC 4122 UUIDs. The authenticated user is the receipt owner.
- New image_operation_receipts_v1 uses InnoDB, PRIMARY KEY (user_id, endpoint, operation_uuid). Checklist/report rows and receipt commit in one transaction. Report receipt hash is SHA-256 over the ordered concatenation of raw attachment digests; empty list uses SHA-256 of empty bytes.
- GET /api/my/image-operation-receipt with endpoint and uuid uses authenticated owner. Only new checklist and report proof receipts currently support image hash binding. Legacy items stay compatible, not upgraded to a fabricated proof.
- Embedded queued images: write temporary file, read back, compare content, verify native MD5 and size, rename, verify final file, then persist record. SHA-256 also recorded; pinned checklist and report hashes verified again before replay. Restart removes unreferenced partial/new embedded files; a rejected item is never auto-resubmitted simply because bytes become valid.
- Direct uploadFile offline multipart copies now use the same storage lock, temporary copy, size/MD5 verification, SHA-256 for JPEG and atomic rename. An uncertain storage acknowledgement retains referenced files. Other image endpoint receipts still have legacy behavior; extending strong receipts remains OPEN.
- Binary receiver checks MIME, SOI/EOI, actual length, 32–4096 dimension guard, 16,777,216 pixel guard, full GD decode. Validated direct JPEG storage strips APP1/APP13/COM (EXIF/XMP/IPTC/comments), rejects non-normal EXIF orientation, verifies normalized SHA-256 before/after publication. Original and stored hashes may differ. Old file converters and direct standalone endpoints are not all covered. Uploaded script and partial paths are denied by Apache rules; verify host configuration before acceptance.

## Binary migration inventory
New direct binary fields in Http::body:
- POST /api/reports: attachment_data and attachments[n].data or attachment_data; PUT /api/reports/{id} corresponding fields (PHP multipart PUT support required).
- POST /api/line-visits: photo_data.
- POST /api/company-request/upload, /api/company-document/analyze, /api/company-document/validate: file_base64 field name kept for compatibility, but new multipart requests use a server-created validated binary reference.
- Prior direct fields retained: checklist, durable checklist, official-visits, periodic-renew, me/photo, admin users photo, admin messages, notices, presence dedicated multipart.
- Legacy fallback in Http, legacy receipt fingerprint, FormAnswerMedia, standalone report-bot-notify.php and other legacy image processors/old clients still have Base64 behavior; PDF is not an image. Do not claim total Base64 elimination.

## Configuration and retry
- Existing app_settings via /api/my/app-config: image_quality default 45 (10–100), image_max_width 1024, image_max_height 1920 (240–4096), image_max_bytes=0 means 3 MiB transport ceiling. Last known cached settings offline; no config uses defaults. getAppConfig freshness 15 min, failure refresh cooldown 60 sec; fresh bootstrap wins. Old queued proofs retain exact bytes, never silently recompress under the same operation ID. Old non-proof items retain existing processing.
- At most 12 JPEG parts, 3 MiB each, 12 MiB aggregate, 16 MiB multipart envelope. Report UI/domain limit 5. For common transport, per-part budget min(3 MiB, floor(12 MiB / N)); lower quality/size iteratively up to five attempts, reject if unable to meet policy. New pinned reports reject over-budget attachments rather than silently changing proof; user can choose smaller image. Company document crop and receipt use minimum quality 45 and longest edge 800 px as a proxy; never increase beyond site limits. Real legibility/OCR needs device testing.
- API-delivered app_settings (not new admin UI): image_timeout_min_ms=60000, image_timeout_max_ms=300000, image_uplink_estimate_bps=500000; bounded formula with 20s overhead and 1.5x estimated transfer time. Uplink is an estimate, not measured device throughput. queue_retry_base_ms=30000, queue_retry_max_ms=900000, queue_batch_limit=10, queue_flush_interval_ms=20000. Exponential jitter, Retry-After, shared capacity pause on 429/503, one automatic flush at a time. Manual retry respects server Retry-After; no destructive max-attempt policy.
- Logs: random request correlation identifier, normalized operation, status, image count/bytes, server duration, receipt ID; DB stage/retry/driver code; client compression byte sizes and duration. No new raw image, token, SQL value, or personal identifier fields. Client-to-server correlation of every queue/upload stage is not complete.
- Diagnostic workflow reports available global MySQL counters (not per-account saturation proof); run read-only on production only with authorization. No production diagnosis executed by this PR.

## Traceability
| ID | CI evidence | Scope |
|---|---|---|
| AUD-A-01 | delivery_recovery_mysql_test.php | checklist replay/hash/owner/rollback |
| AUD-A-02 | same | report/attachments/routes transaction and replay |
| AUD-A-03/A-04 | test-presence-offline-assets.cjs, test-presence-offline-fallback.cjs | manifest and receipt validation |
| AUD-B-01/B-02/B-03 | multipart_binary_http_test.sh, audit workflow | forged/truncated JPEG, metadata/hash, Apache rule contract |
| AUD-C-01 | multipart_binary_http_test.sh | actual multipart parser/fixture, not complete authenticated endpoint integration |
| AUD-D-01/D-02/D-03 | test-image-transport.cjs, test-presence-offline-assets.cjs, test-network-response-contract.cjs, test-network-permission-recovery.cjs | deadlines, backoff, rate, false reachability |
| AUD-E-01/E-02/E-03 | test-presence-offline-assets.cjs | storage failure, corruption, restart simulation |
| AUD-F-01 | db_connection_capacity_test.php | correlation and diagnostic contract |
| AUD-G-01/G-02 | test-photo-upload.cjs, test-image-paths-contract.cjs, test-image-config-cache.cjs | quality, caps, cache |
| AUD-I-01 | delivery_recovery_mysql_test.php | actual MySQL composite key and transactional tables |

## Release checklist (not performed)
- [ ] Backup and verify existing receipt/schema data; deploy compatible backend and additive migration first. Validate unique composite key, InnoDB and all columns; do not drop old data or backfill unverifiable image hashes.
- [ ] Verify actual deployed API version and signed APK version/versionCode; build APK and verify SHA-256/signing certificate before publication. Branch still uses 2.0.31 / 20031; assign next release version during approved release.
- [ ] Upgrade existing install without clearing app data. Replay old queue items; preserve original files and operation identifiers.
- [ ] Android real devices: all image flows incl checklist, both presence proofs, warning/personnel/visits/reports/company/school/forms; verify server file, display, DB row and matching receipt; kill process, restart, disconnect before/during/after commit, slow uplink, change network, 429/503, disk full.
- [ ] Production MySQL: correlate request ID and normalized endpoint with retry/driver codes, monitor load/latency and host limits, determine cause of observed intermittent failures.
- [ ] Close remaining legacy Base64/strong receipt and standalone storage paths, verify full end-to-end logging and actual readability.
- [ ] Confirm host denies executable and partial upload paths; confirm all CI test cases ran, none skipped.
