# STAGE 2 — PR #99 private atomic vehicle image hardening

Date: 2026-11-30 UTC. **Gate: PASS (code integration and CI)**.

## Branch reconciliation and merge

- Original [PR #99](https://github.com/ali-yousefipour/khatyar/pull/99) was originally conflicted with main (`mergeable_state=dirty`).
- Cherry-ported its security and transport patches onto main `1ee09a2700213bf3e708813791a553ed61d183de` in reviewed staging branch `fix/p0-vehicle-reconcile-pr99-20261130` and tested them through temporary [PR #110](https://github.com/ali-yousefipour/khatyar/pull/110). The temporary duplicate was closed without merging.
- Preserved the original PR history by creating a two-parent reconciliation commit `e2906ef81333218f2e370fe76a14274b4913f4a6` on its original head `fix/image-pipeline-endpoint-hardening`, incorporating verified staging tree `a009bd01f4aa96b9402c57c2a9b0d6f64908d8bf`. The updated PR became `mergeable_state=clean`.
- [PR #99](https://github.com/ali-yousefipour/khatyar/pull/99) was **merged**, squash commit `4b3736677c6b9972d41a2c915dc05bdb2f17c5f7` on main.
- Deliberately kept Android/web version **2.0.36** instead of applying the PR's premature 2.0.37 version bump. Stage 7 owns the signed 2.0.36 release gate.

## CI gates on exact tested PR head

All listed checks on PR-head `e2906ef81333218f2e370fe76a14274b4913f4a6` completed **success**:

| Workflow | GitHub Actions run |
| --- | --- |
| Image pipeline security and binary transport | [46475995868](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995868) |
| Khatyar API and mobile regression | [46475995739](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995739) |
| project-integrity | [46475996202](https://github.com/ali-yousefipour/khatyar/actions/runs/46475996202) |
| Mobile permission and connectivity recovery | [46475996092](https://github.com/ali-yousefipour/khatyar/actions/runs/46475996092) |
| Mobile regression isolation | [46475995709](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995709) |
| Mobile Reliability QA | [46475995710](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995710) |
| Audit 2.0.31 traceable acceptance tests | [46475995893](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995893) |
| Isolated production JPEG smoke and host SHA parity (PR source checks; production job skipped) | [46475995887](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995887) |

## Functional and security test evidence

[Image-pipeline PHP CI job 142050192728](https://github.com/ali-yousefipour/khatyar/actions/runs/46475995868) returned:

```text
PASS production health, app release notes and Android artifact version 2.0.36
PASS: atomic JPEG compression, EXIF orientation, metadata, 120 KiB ceiling, clean rollback
PASS private vehicle image HTTP: owner, reviewer, IDOR 403, auth-before-304, traversal, SHA-256, ETag
PASS: authenticated binary JPEG, safe immutable private file, receipt and SHA-256
PASS: rejected IDOR/traversal/oversize/forgery; DB failure retained original and removed candidate
```

The stage introduced test `php/tests/private_vehicle_upload_http_test.sh` (real PHP upload endpoint, real `LineImageCompressor`, isolated fake DB), alongside `php/tests/private_vehicle_photo_http_test.sh` (authenticated private read, reviewer, IDOR, traversal, auth-before-304, SHA-256, ETag).

New records use unique private candidate names, enforce JPEG magic/MIME/dimensions and 120 KiB wire/store limits, validate the post-write SHA-256, commit the database pointer only after candidate verification, and delete only the candidate on DB error. Legacy Base64 is confined to the compatibility path, not modern binary uploads. Vehicle image reads authorize before 304, and the published path is a controlled authenticated API, not a direct public filesystem route.

## Gate conclusion

- PR #99 merged to main: **PASS**
- PR CI green on exact reconciled head: **PASS**
- IDOR, forgery, >120 KiB, path traversal and atomic DB failure tests: **PASS**
- Post-deployment production validation and real-phone 19-group flow belong to later gates (Stages 6 and 8); they are **not claimed by Stage 2**.
