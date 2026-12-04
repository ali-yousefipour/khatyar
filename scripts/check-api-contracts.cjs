const { test } = require('./dev-runner.cjs');
// Existing isolated fixtures: no HTTP calls, database connection or production writes.
[
  'mobile/scripts/test-image-paths-contract.cjs',
  'mobile/scripts/test-network-response-contract.cjs',
  'mobile/scripts/test-attendance-receipts-and-session.cjs',
  'mobile/scripts/test-session-renewal-epoch.cjs',
  'php/tests/station_multipart_contract_test.php',
  'php/tests/token_access_policy_test.php',
  'php/tests/attendance_replay_receipts_test.php',
].forEach(test);
