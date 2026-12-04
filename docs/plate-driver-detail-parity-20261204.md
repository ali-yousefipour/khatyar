# Plate search to complete driver details

The Vehicle screen in `mobile/src/screens/ListScreens.js` used to navigate with a summary driver, an unenriched vehicle and `warnings: []`; temporary line assignments were omitted. It now resolves the selected driver's national identifier through the existing authenticated `/search?national_id=` endpoint and forwards that canonical `driver`, `vehicle`, `warnings` and `temp_lines` response, matching national-ID search. For drivers with multiple vehicles, the detail screen follows the same canonical vehicle selection as national-ID search; the plate result screen remains the selected vehicle summary.

No expiry thresholds, temporary-assignment rules, access policy or backend endpoint changed. The prior blocked-helper check remains. Missing identity, invalid response or network failure shows an error rather than opening incomplete details. A synchronous guard prevents repeated requests; unmount prevents late navigation.

`test-plate-driver-parity.cjs` executes the real navigation handler and verifies forwarding of expiry status, warnings, temporary lines, leading-zero identifiers, repeated taps, blocked helpers and unmount. Physical plate/national-ID comparison requires the corrected APK; a previous APK does not contain this correction.
