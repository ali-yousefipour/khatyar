const { changed, test } = require('./dev-runner.cjs');
const groups = [
  [
    /linecache|SearchScreen|ListScreens|test-search-lookup/i,
    [
      'mobile/scripts/test-search-lookup.cjs',
      'mobile/scripts/test-search-cache-scope.cjs',
      'mobile/scripts/test-driver-portrait-gate.cjs',
    ],
  ],
  [
    /offline|queue|sync|api\.js|auth|session/i,
    [
      'mobile/scripts/test-background-queue.cjs',
      'mobile/scripts/test-attendance-receipts-and-session.cjs',
      'mobile/scripts/test-session-renewal-epoch.cjs',
      'php/tests/delivery_queue_retry_test.php',
    ],
  ],
  [
    /photo|image|media|camera|api\.js/i,
    [
      'mobile/scripts/test-photo-upload.cjs',
      'mobile/scripts/test-image-transport.cjs',
      'mobile/scripts/test-persistent-media-cache.cjs',
      'php/tests/presence_photo_storage_test.php',
      'php/tests/media_scoped_token_test.php',
      'php/tests/team_avatar_contract_test.cjs',
    ],
  ],
  [
    /attendance|shift|gps|work|presence/i,
    [
      'mobile/scripts/test-work-timer.cjs',
      'php/tests/work_shift_regression_test.php',
      'php/tests/gps_work_intervals_test.php',
      'php/tests/presence_challenge_guard_test.php',
    ],
  ],
  [
    /leave|request|substitute/i,
    [
      'php/tests/leave_snapshot_period_test.php',
      'php/tests/leave_snapshot_current_balance_test.php',
      'php/tests/leave_substitute_pending_guard_test.php',
      'php/tests/personnel_leave_export_test.php',
    ],
  ],
  [
    /radio/i,
    [
      'mobile/scripts/test-radio-connection-recovery.cjs',
      'php/tests/radio_shift_gate_test.php',
      'php/tests/radio_auth_security_test.php',
    ],
  ],
  [
    /MaintenanceGuard|device\.js|SetupScreen|network-probe/i,
    ['mobile/scripts/test-network-probe-timeouts.cjs'],
  ],
  [
    /DatabaseLogRetention|database[_-]log[_-]retention/i,
    ['php/tests/radio_v2_pipeline_contract_test.php'],
  ],
  [
    /sms|Sms\.php/i,
    [
      'php/tests/sms_inbound_campaign_test.php',
      'php/tests/sms_workspace_ui_test.cjs',
    ],
  ],
  [
    /ReportListsScreens|MyAllowedLinesScreen|DashboardScreen|App\.js|CheckInScreen|panel_source|routes\.php|attendance_findings_test/i,
    [
      'mobile/scripts/test-admin-report-screen-contracts.cjs',
      'mobile/scripts/test-checkin-map-stability.cjs',
      'mobile/scripts/test-startup-attendance-lifecycle.cjs',
      'mobile/scripts/test-report-screens.cjs',
      'mobile/scripts/test-dashboard-menu-design.cjs',
      'mobile/scripts/test-dashboard-role-visibility.cjs',
      'mobile/scripts/test-route-grant-scope.cjs',
      'mobile/scripts/test-role-app-items-contract.cjs',
      'mobile/scripts/test-offline-official-visit.cjs',
      'mobile/scripts/test-field-presence-recovery.cjs',
      'php/tests/attendance_findings_test.php',
      'php/tests/my_line_members_test.php',
      'php/tests/personnel_leave_export_test.php',
      'php/tests/leave_snapshot_period_test.php',
      'php/tests/leave_snapshot_current_balance_test.php',
      'php/tests/team_avatar_contract_test.cjs',
    ],
  ],
];
function selectTests(files, forceAll = false) {
  const all =
    forceAll ||
    files.some((p) =>
      /^(php\/(lib\/(routes|Http|Db)\.php|app\/index\.php)|scripts\/|tools\/dev\/|\.agents\/|\.github\/workflows\/)/.test(
        p,
      ),
    );
  const selected = new Set(
    files.filter((p) =>
      /^(mobile\/scripts\/test-[^/]+\.cjs|php\/tests\/[^/]+_test\.(php|cjs))$/.test(
        p,
      ),
    ),
  );
  for (const [pattern, tests] of groups)
    if (all || files.some((p) => pattern.test(p)))
      tests.forEach((t) => selected.add(t));
  return { selected: [...selected], all };
}
module.exports = { selectTests };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some((x) => !['--all', '--list'].includes(x)))
    throw Error(
      'Use KHATYAR_BASE for the comparison ref; options: --all --list',
    );
  const files = changed();
  // Central routers can affect every domain, so use the full curated suite.
  const { selected, all } = selectTests(files, args.includes('--all'));
  console.log(
    `Selected ${selected.length} existing tests${all ? ' (all curated domains)' : ''}.`,
  );
  if (
    !selected.length &&
    files.some((p) => /^(mobile|php|backend)\//.test(p))
  ) {
    console.error(
      'FAIL no domain mapping: select existing tests explicitly and extend the map.',
    );
    process.exitCode = 1;
  }
  for (const file of selected)
    if (args.includes('--list')) console.log(file);
    else test(file);
}
