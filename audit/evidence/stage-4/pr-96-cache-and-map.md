# STAGE 4 — PR #96 account-scoped persistent image and map caching

Date: 2026-11-30 UTC. **Gate: PASS (merged PR + full relevant CI).**

## Integration

- Original [PR #96](https://github.com/ali-yousefipour/khatyar/pull/96) (`fix/persistent-media-map-cache`) was initially conflicted against main (`mergeable_state=dirty`).
- Fully rebased features in temporary [PR #112](https://github.com/ali-yousefipour/khatyar/pull/112), branch `fix/p1-cache-reconcile-pr96-20261130`, while preserving main's provider-separated (osm/google/neshan) downloaded offline tile cache, 80 MiB cap, 14-day expiration, and all prior P0 image fixes.
- Merged code tree from tested staging commit `27865ffc47dc52e3f49b28cba9bb445867964285` into original PR branch via reconciliation commit `ae5c31fed4c0163ab85c603b80b7b9532c890ee1`, which passed CI and became cleanly mergeable.
- **PR #96 merged** into main as `8a0548f0785ccee29f51b9ba630c0c1ed144e9ff`. Temporary PR #112 closed without merge.
- Android version **2.0.36 retained** (Stage 7 controls signed artifact).

## Implementation

- `mobile/src/mediaCache.js` stores only authenticated canonical first-party `/api/media?path=...` image URLs in account-specific local namespaces; rejects mismatched JWT owner versus verified account. Cache key includes image path; changed `v` URL and ETag/304 revalidate, changed bytes replace cached files, 401/403/404/410 invalidate. Two simultaneous downloads coalesce with max two concurrent transfers. Stale cached data is available offline; logout/account switch clears cache, rejects stale completion and invalidates rendering.
- `mobile/src/components/CachedImage.js` wraps React Native Image without altering local/camera/remote image behaviors; panels and native screens that render first-party images use it.
- `mobile/src/mapCache.js` adds visible OSM tile reuse, ETag/If-Modified-Since conditional revalidation, HTTP 304, offline fallback, no-store obedience, at most three parallel requests, atomic file replacement and temporary-file cleanup. Visible tile cache is constrained to **40 MiB / 14 days** with periodic pruning, alongside preserved existing **80 MiB / 14-day** provider-aware offline downloaded tiles.
- Corrected an upstream PNG signature bug: base64 prefix `iVBORw0KGgo` is not invariant after appending PNG payload; replaced with valid invariant `iVBORw0KGg`. Removed duplicate map `tileFile` declaration caught by Android JS bundle CI.
- `php/lib/Media.php` retains strict private/no-cache response, auth-before-304, SHA-256 ETag, Last-Modified, Vary Authorization/X-Access-Token/Cookie and adds HEAD/conditional-last-modified support with bounded header size.
- `mobile/scripts/test-persistent-media-cache.cjs` covers version invalidation, old byte preservation after 304, unchanged bytes, changed bytes, offline, cross-account token isolation, 404 invalidation, simultaneous requests, explicit cache clearing, offline map, 304, and no-store.
- `mobile/src/cacheRetention.js` isolates the app-owned image/map caches from unrelated temporary photo/queue cleanup.

## CI, exact original PR head `ae5c31fed4c0163ab85c603b80b7b9532c890ee1`

All relevant results succeeded:

| Workflow | GitHub Actions |
| --- | --- |
| Mobile Reliability QA (includes native Expo Android JavaScript bundle) | [46479743308](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743308) |
| Khatyar API and mobile regression (includes persistent-media-cache test) | [46479743470](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743470) |
| Image pipeline security and binary transport | [46479743282](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743282) |
| Mobile regression isolation | [46479743323](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743323) |
| Mobile permission and connectivity recovery | [46479744309](https://github.com/ali-yousefipour/khatyar/actions/runs/46479744309) |
| API connection and receipt regression | [46479743368](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743368) |
| project-integrity | [46479743423](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743423) |
| Audit 2.0.31 traceable acceptance tests | [46479743874](https://github.com/ali-yousefipour/khatyar/actions/runs/46479743874) |

`Khatyar Host Cleanup` was pending at the instant of PR merge; it is not a cache-specific gate and does not substantiate any APK or physical-device outcome.

## Gate conclusion

PR #96 integrated and relevant CI including real JS bundling green; all supported photo and map invalidation/304/account isolation/offline tests pass. **Stage 4 PASS.** Physical two-account handset verification belongs to Stage 8 and is not claimed here.
