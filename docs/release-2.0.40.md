# Khatyar 2.0.40

Owner-requested version increment on 2026-12-05. Site and Android share version `2.0.40`; Android code is `20040`. This includes the previously validated notification lifecycle/count and QR shift-handover corrections. Device acceptance remains deferred; the signed Android workflow is dispatched with `artifact_only=true`, so public APK publication and update settings are not changed by this request.

Changed version consumers:

- `mobile/package.json`, `mobile/package-lock.json`, `mobile/app.config.js`: package/lock/Expo name and native versionCode stay consistent; signing, package ID and dependencies unchanged.
- `php/lib/routes.php`, `php/app/index.php`: canonical site/app constants, early production health response, dated build marker and current release notes.
- `php/app/panel.html`: replace the stale displayed 2.0.24 badge with the current site version.
- `php/app/build-version.json`, `php/app/assets/build-version.json`, `php/app/sw.js`: matching site metadata and web asset cache revision `20261205.2040`; offline attendance/photo queues are not cleared.
- `php/tests/health_release_version_contract.cjs`: require a valid dated marker matching the package version without hardcoding the previous release date.

Version parity, health contract, domain contract, artifact-only workflow conditions, existing selected regressions/API contracts, quality checks and real panel build are checked separately from remote workflows. The panel JSX is unchanged and the regenerated bundle is expected to be byte-identical to source HEAD. Build/deploy IDs and actual outcomes are recorded in the external release manifest; neither a successful site deployment nor a JavaScript bundle proves APK installation or device acceptance.

Device follow-up: the initial signed APK installed successfully and its on-device digest matched. An actual generated handover QR was independently decoded from the device screenshot with ZXing-C++. The adjacent selectable text localized token digits, so `CheckInScreen.js` now uses native LTR text only for this opaque credential; normal Persian text and the QR/API payload stay unchanged. `test-handover-qr.cjs` guards this presentation contract. The private acceptance APK is rebuilt from the follow-up revision without changing the product version or publishing publicly.

Map follow-up: equivalent configuration/cache snapshots and GPS fixes replaced the CheckIn WebView document. The map source now depends on geometry/provider/offline configuration; a live bridge updates the marker and cached tiles without replacing the document. Manual pan/zoom survives position updates, identical tile URLs are not reassigned, and asynchronous tile completions from a previous document are ignored. GPS validation, API contracts, attendance and offline queues are unchanged. `test-startup-attendance-lifecycle.cjs` covers source identity across timer/GPS/config updates; `test-checkin-map-stability.cjs` executes the actual map script and asynchronous bridge. Device acceptance of the rebuilt APK remains a separate check.
