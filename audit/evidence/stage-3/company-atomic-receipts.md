# STAGE 3 — Atomic company requests, documents and payment receipts

Date: 2026-11-30 UTC. **Gate: PASS (merged code and CI).**

## Integration

- Source branch `fix/image-company-atomic-uploads` based on [`14de10c745fe0eb2a298a920fff8f73598e28ce2`](https://github.com/ali-yousefipour/khatyar/commit/14de10c745fe0eb2a298a920fff8f73598e28ce2) and [`c095b143bcdfae7b00f6f988e4aa13815486c775`](https://github.com/ali-yousefipour/khatyar/commit/c095b143bcdfae7b00f6f988e4aa13815486c775).
- Reconciled with main `4b3736677c6b9972d41a2c915dc05bdb2f17c5f7` using merge commit `0151da2312c58e7253c4bc5aba0f971aead40cf9` (preserves Stage 1 and 2 security fixes).
- [PR #111](https://github.com/ali-yousefipour/khatyar/pull/111) **merged** as `bf75add83929c1d962741406c5ba4ae7e26740b0` on main. The exact tested PR head was `91e82b4203812b02a0f08b4e83376b67cc6602e7`.

## Changes actually merged

- `php/lib/routes.php`: atomic private-operation-safe JPEG/PDF writing for company documents, canonical compressed JPEG no duplicate large raw image, 120 KiB stored JPG limit and SHA-256 integrity check; bounded PDF `.partial` write with checksum and rename.
- File metadata, request state and audit log commit in a single transaction; database errors roll back SQL and unlink only newly-created candidate image/document and thumbnail.
- Stale duplicate upload receipts are rejected unless the stored on-disk file path is canonical, present and hash-verified; real receipt includes stored SHA-256 and valid file ID/path.
- Card-to-card payment receipt validation requires a request-owned database row **and** existing image bytes with verified MIME/dimensions inside the allowed canonical path. Missing bytes, fake files, path traversal, cross-request references, or contradictory ID/path are rejected.
- Card-to-card payment/receipt rows, request status and audit row are committed atomically, preventing partially-recorded pending payments.
- `/api/company-request/upload-payment-receipt` no longer returns false `ok=true` when no file was actually uploaded.
- `php/tests/company_card_receipt_integrity_test.php` dynamically tests receipt ownership, real JPG, missing image, wrong request, mismatched path, forged MIME, traversal and fake bytes.
- `php/tests/company_image_storage_contract_test.cjs` enforces compressor, 120 KiB, verified SHA receipt, on-disk dedupe, transaction/rollback and no premature upload success.

## CI evidence (on tested head `91e82b...`)

All completed **success**:

| Run | Workflow |
| --- | --- |
| [46477472116](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472116) | Image pipeline security and binary transport |
| [46477472127](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472127) | Khatyar API and mobile regression |
| [46477472172](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472172) | project-integrity |
| [46477472167](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472167) | Delivery recovery MySQL integration |
| [46477472097](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472097) | Mobile regression isolation |
| [46477472095](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472095) | Work report templates validation |
| [46477472104](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472104) | Audit 2.0.31 traceable acceptance tests |
| [46477472143](https://github.com/ali-yousefipour/khatyar/actions/runs/46477472143) | Khatyar Host Cleanup (PR run) |

The image pipeline PHP job output includes:

```text
PASS company photos: owner check, binary JPEG, ≤120 KiB, atomic original/processed/thumbnail and receipt
PASS: owned complete company receipt and absence/IDOR/path/MIME/forgery validation
PASS: atomic JPEG compression, EXIF orientation, metadata, 120 KiB ceiling, clean rollback
PASS oversized binary JPEG rejected with HTTP 413
PASS AUD-C-01 binary handler field company-request/upload
PASS AUD-C-01 binary handler field company-document/analyze
PASS AUD-C-01 binary handler field company-document/validate
```

These are isolated and source-level gates. Production company-request/card receipt execution after deployment is part of Stage 6 and device-based 19-group acceptance at Stage 8; it is **not** claimed as completed here.

## Gate

Source branch reconciled, PR created/merged, relevant CI green, file-size/MIME/path/owner/receipt and atomic storage contracts passed. **PASS.** No new Base64 requirement for modern JPEG transport.
