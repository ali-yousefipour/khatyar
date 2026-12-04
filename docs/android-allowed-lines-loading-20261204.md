# Allowed lines lifecycle

`MyAllowedLinesScreen.js` now invalidates outstanding list/geometry/member requests on account change and unmount. A newer refresh supersedes older callbacks; stale success/error/finally cannot change the active view. Account transitions clear previous lines, geometry and selection before loading the new account. Initial storage failures enter the existing retry state instead of becoming unhandled rejections.

The WebView source is memoized by lines and geometry; selecting a line or updating modal state does not recreate its HTML/source. No endpoints, line counts, stored data or permissions change.

`test-allowed-lines-loading.cjs` executes the real refresh handler with reversed completions and unmount, and checks geometry/WebView wiring. Babel syntax passes. No APK is built per the current owner instruction; physical acceptance remains pending.
