# STAGE 1 — LiteSpeed host timeout and authenticated JPEG transport

Date: 2026-11-30 UTC. **Gate: PASS** after the successful second attempt of the production host JPEG smoke.

## Root cause and correction

Initial authenticated production probe on [run 46472463822](https://github.com/ali-yousefipour/khatyar/actions/runs/46472463822) detected `sapi=litespeed`, effective `max_execution_time=30`, `max_input_time=60`, and `.user.ini` enabled with cache TTL 300 seconds. A previously deployed `php/app/.user.ini` requested 150/150 but was not effective in that SAPI.

- [PR #108](https://github.com/ali-yousefipour/khatyar/pull/108), merged as `abff766e150f16d84067dcdfbd32da0ea3719924`: add restricted and sanitized runtime handler diagnostics to the one-use authenticated probe.
- [PR #109](https://github.com/ali-yousefipour/khatyar/pull/109), merged as `1ee09a2700213bf3e708813791a553ed61d183de`: configure 180-second execution/input limits for LiteSpeed/mod_lsapi in `php/app/.htaccess`, align `php/app/.user.ini`, hash-verify `app/.htaccess` on host, and add `php/tests/host_php_timeout_configuration_contract_test.cjs` to CI.
- PR #109 related checks were green: [image pipeline](https://github.com/ali-yousefipour/khatyar/actions/runs/46472926002), [API/mobile regression](https://github.com/ali-yousefipour/khatyar/actions/runs/46472926129), [project integrity](https://github.com/ali-yousefipour/khatyar/actions/runs/46472926033), [audit acceptance](https://github.com/ali-yousefipour/khatyar/actions/runs/46472926020), and [host smoke source validation](https://github.com/ali-yousefipour/khatyar/actions/runs/46472926466). The PR smoke's production job is skipped; do not mistake that PR's workflow result for a production upload.

## Production gate evidence

[Authenticated production JPEG smoke and host SHA parity — main SHA `1ee09a2700213bf3e708813791a553ed61d183de`, run 46473056458 attempt 2](https://github.com/ali-yousefipour/khatyar/actions/runs/46473056458): **completed SUCCESS**, both `source-validation` and `production-smoke` jobs successful.

Selected sanitized job output (UTC):

```text
17:34:22 PASS: deployed PHP library and configuration SHA-256 parity
17:34:22 PASS: PHP runtime upload deadline >=120 seconds
17:34:22 Host PHP diagnostic: sapi=litespeed, per-directory INI enabled=True, cache ttl=300s
17:34:23 PASS: authenticated binary JPEG HTTP 200, storage receipt and 120 KiB size
17:34:26 PASS: authenticated binary read-back, SHA-256 equality, ETag 304, anonymous HTTP 403
17:34:31 PASS: server rejects >120 KiB (413) and forged JPEG (422)
17:34:31 PASS: transient test photo and one-time PHP probe cleaned up
```

The smoke verifies SHA-256 parity for `lib/Http.php`, `lib/Media.php`, `lib/LineImageCompressor.php`, `app/.user.ini`, and `app/.htaccess`; confirms binary upload SHA equals subsequent authenticated download SHA; verifies ETag/304, authentication, oversized and forged content rejection, and temporary probe cleanup. The probe reports effective limit values only to the workflow; the acceptance script requires both to be >=120 seconds. Client smoke requests are bounded to 30/60 seconds, under the 180-second configured PHP worker budgets.

## Other deployment workflow

[Upload to Khatyar Host, run 46473056602](https://github.com/ali-yousefipour/khatyar/actions/runs/46473056602) began at `1ee09a2700213bf3e708813791a553ed61d183de`; the host SHA and functional smoke were independently confirmed green while full deployment steps were still completing. A successful image smoke does **not** substitute for the full-deployment gate required separately by Stage 6.

## Stage-1 acceptance

- Effective PHP execution limit >=120 seconds: **PASS (production probe)**
- Effective PHP input limit >=120 seconds: **PASS (production probe)**
- Production JPEG smoke on merged main: **PASS**
- Server-written image SHA equals downloaded image SHA: **PASS**
- Deployed critical PHP/configuration file SHA equality: **PASS**
- No new internal Base64 image transport: **PASS (no such code introduced by these PRs)**

No credentials, token values, filenames of one-time probes or signing material are retained here.
