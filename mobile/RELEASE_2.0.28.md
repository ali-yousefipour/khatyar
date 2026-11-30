# Android 2.0.28 — durable JPEG upload recovery

- Stream previously queued checklist JPG and nested image attachments directly as binary multipart from private storage, without a base64 roundtrip.
- Preserve UUID, original photo, receipt reconciliation, authorization and server retry deadlines.
- Validate file paths and retain attachments on failure. No destructive queue migration or schema change.
- Real-device upload verification remains required.
