# STAGE 0 — Baseline for image-pipeline audit

Snapshot date: 2026-11-30 (GitHub Actions timestamps in UTC).
Repository: `ali-yousefipour/khatyar`
Baseline branch: `main`
Expected HEAD: `49abca74ad050bb310d0da20005e2368a48bf450`
Observed HEAD: `49abca74ad050bb310d0da20005e2368a48bf450`
Discrepancy: **none at capture time**. The baseline SHA is immutable; any subsequent main changes must be tracked separately.

## Four principal main CI workflows

All four runs below were completed with `success` for exactly the baseline SHA (creation timestamp 2026-11-30 17:08:12 UTC):

| Workflow | Run | Result |
| --- | --- | --- |
| Khatyar API and mobile regression | [46469858964](https://github.com/ali-yousefipour/khatyar/actions/runs/46469858964) | success |
| Mobile permission and connectivity recovery | [46469859311](https://github.com/ali-yousefipour/khatyar/actions/runs/46469859311) | success |
| Mobile regression isolation | [46469859189](https://github.com/ali-yousefipour/khatyar/actions/runs/46469859189) | success |
| project-integrity | [46469859121](https://github.com/ali-yousefipour/khatyar/actions/runs/46469859121) | success |

Other relevant runs on the same baseline SHA: Mobile Reliability QA [46469859069](https://github.com/ali-yousefipour/khatyar/actions/runs/46469859069) successful; production performance smoke [46471097203](https://github.com/ali-yousefipour/khatyar/actions/runs/46471097203) successful; authenticated production JPEG smoke and host SHA parity [46471097276](https://github.com/ali-yousefipour/khatyar/actions/runs/46471097276) **failed** (production-smoke job failed; source-validation job passed); host cleanup [46471097298](https://github.com/ali-yousefipour/khatyar/actions/runs/46471097298) was **in progress** when observed. These are not four-green acceptance of the image pipeline.

## Outstanding PRs

| PR | State at capture | Title |
| --- | --- | --- |
| [#99](https://github.com/ali-yousefipour/khatyar/pull/99) | open, unmerged; connector reported `mergeable=false` | fix: private atomic vehicle image storage, authenticated receipt, legacy isolation and IDOR tests |
| [#96](https://github.com/ali-yousefipour/khatyar/pull/96) | open, unmerged; connector reported `mergeable=false` | Complete account-scoped persistent image and visible map caching |
| [#105](https://github.com/ali-yousefipour/khatyar/pull/105) | open, unmerged; connector reported `mergeable=false` | ci(android): prove image-pipeline Android 2.0.36 native APK build |

The GitHub connector reports `mergeable=false` without `mergeable_state`; it is not sufficient to diagnose a specific conflict without further checks.

## Independent branch and commits

- `fix/image-company-atomic-uploads` HEAD `c095b143bcdfae7b00f6f988e4aa13815486c775` (confirmed GitHub branch reference).
- [`14de10c745fe0eb2a298a920fff8f73598e28ce2`](https://github.com/ali-yousefipour/khatyar/commit/14de10c745fe0eb2a298a920fff8f73598e28ce2) changed `php/lib/routes.php`.
- [`c095b143bcdfae7b00f6f988e4aa13815486c775`](https://github.com/ali-yousefipour/khatyar/commit/c095b143bcdfae7b00f6f988e4aa13815486c775) changed `php/tests/company_image_storage_contract_test.cjs`.

## Last observed APK build and host deployment

- Last observed **Android Native Debug APK Build**: [run 46469361497](https://github.com/ali-yousefipour/khatyar/actions/runs/46469361497), successful on `532a929e189406e01ab51069629c8fb5a176bf25` (not the baseline main SHA); artifact `khatyar-presence-debug-apk`, artifact ID `15402438055`, 55,098,586 bytes compressed, uploaded 2026-11-30 17:15:39 UTC. This is a **debug** build, not evidence of a signed 2.0.36 release.
- Last observed **Upload to Khatyar Host**: [run 46469204310](https://github.com/ali-yousefipour/khatyar/actions/runs/46469204310), successful on `99e46d32d436bf07a05d701040533035b39883c2` at 2026-11-30 17:04:48 UTC. Its deploy/verification jobs succeeded. **The deployed PHP file SHA parity to current main has not been proven** and must be checked at Stage 6.
- Repository GitHub releases listing most recent tag `v2.0.1` (2026-11-11); not evidence of a current signed Android 2.0.36 release.
- The failed production JPEG/host parity smoke is a recorded blocker for the Stage 1 acceptance gate, not evidence of a successful production upload.

## Source and verification limitations

Observations use live GitHub repository branch refs, REST workflow run records, job steps, releases and PR states through the authorized GitHub connection. No direct FTP, PHP runtime configuration probe, signed APK download verification, physical device, or production server SHA comparison was performed in Stage 0. No credentials, signing keys or private host configuration are included in this file.

## Stage-0 gate

**PASS criteria:** baseline snapshot recorded; expected-versus-observed SHA equal; open PRs, branch and commits, four principal CI results, last observed build and deployment, and discrepancies documented. This snapshot does **not** imply any subsequent stage passed.
