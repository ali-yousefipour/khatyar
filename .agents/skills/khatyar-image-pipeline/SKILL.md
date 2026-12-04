---
name: khatyar-image-pipeline
description: Change Khatyar camera, JPG preparation, uploads, private media access and caching.
---

# khatyar-image-pipeline

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Trace mobile/src/photoUpload.js, mediaCache.js, profilePhotoCache.js, imagePickerGuard.js and the active capture component; locate its server handler and php/lib/Media.php. Preserve JPG MIME/extension/orientation, backend dimension/quality limits, atomic storage, user-specific cache and scoped token renewal. Preserve independent image retries and deduplication.
Run existing mobile/scripts/test-photo-upload.cjs, test-image-transport.cjs, test-persistent-media-cache.cjs, test-image-paths-contract.cjs and relevant PHP photo/security tests. Check permission denial, interrupted upload, missing file, account switch and expired media access. Camera readiness and actual captures require device evidence, not fixed delays. Never read or log private photos for tooling setup.
