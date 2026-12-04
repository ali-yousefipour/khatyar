# Modal bottom safe area

Inventory, Welfare and Cultural modal cards now retain their existing 16 dp padding plus the actual bottom safe-area inset. This targets the previously observed bottom-controls overlap on Android edge-to-edge displays. Keyboard behavior, list content, form validation and APIs remain unchanged. The existing safe-area provider/dependency is reused.

Babel transformations of all three changed screens pass. All 110 `mobile/scripts/test-*.cjs` regressions pass in an isolated local run; detailed results are outside Git at `F:/khatyar-uiux-implementation/android-full-regression-20261204.json`. This is not a physical verification of the new padding. Per owner instruction no new APK is built while remaining defects are being investigated.
