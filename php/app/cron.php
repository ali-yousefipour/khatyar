<?php
/**
 * اسکریپت Cron جامع (مخصوص هاست‌هایی که فقط اجرای فایل PHP را در Cron مجاز می‌دانند).
 * این فایل همهٔ کارهای زمان‌بندی‌شده را بدون نیاز به curl/wget انجام می‌دهد.
 *
 * نحوهٔ استفاده در cPanel → Cron Jobs:
 *
 *   # خروج خودکار رانندگانِ جامانده در خط (هر ۱۵ دقیقه)
 *   *\/15 * * * *  php /home/h301194/.../public/cron.php auto-exit
 *
 *   # هشدار/پیامک انقضا + تبریک تولد + پاکسازی (روزی یک‌بار، ۸ صبح)
 *   0 8 * * *  php /home/h301194/.../public/cron.php daily
 *
 *   # یا اجرای همهٔ کارها با هم:
 *   php /home/h301194/.../public/cron.php all
 *
 * مسیر دقیق فایل را از File Manager بردارید (این فایل کنار index.php است).
 * اگر مسیر php مشخص است، می‌توانید از /usr/local/bin/php استفاده کنید.
 */

// Dedicated maintenance command: no web access, no full API bootstrap,
// and no accidental execution by the legacy "all" cron task.
if(PHP_SAPI==='cli'&&($argv[1]??'')==='database-log-retention'){
  try{
    require_once __DIR__.'/../lib/Db.php';
    require_once __DIR__.'/../lib/DatabaseLogRetention.php';
    $mode=$argv[2]??'preview';if($mode==='apply-all')$mode='apply';
    if(!in_array($mode,['preview','apply','apply-raw','inventory'],true))throw new InvalidArgumentException('invalid_mode');
    $table=$argv[3]??null;
    $db=Db::pdo(false);
    if($mode==='inventory'){
      echo json_encode(DatabaseLogRetention::inventory($db),JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;
      exit(0);
    }
    // Explicit no-backup mode for bounded raw-log policies only. The retention
    // runner keeps request and offline-sync receipts skipped without its guard.
    if($mode==='apply-raw'){
      if($table!==null)throw new InvalidArgumentException('raw_mode_does_not_accept_table');
      $result=DatabaseLogRetention::run($db,true,2000,20,null,false,false);
      if(!$result['ok'])fwrite(STDERR,json_encode($result,JSON_UNESCAPED_SLASHES).PHP_EOL);
      exit($result['ok']?0:1);
    }
    // Only raw logs are eligible through the standard host cron. Receipt
    // deletion still requires a trusted checkout and explicit file hash checks.
    if(in_array($table,['api_client_requests_v2','offline_sync_logs'],true))throw new RuntimeException('receipt_guard_requires_trusted_cli');
    $backup=null;
    if($mode==='apply'){
      $manifest=getenv('KHATYAR_LOG_RETENTION_BACKUP_MANIFEST');
      if(!is_string($manifest)||$manifest==='')throw new RuntimeException('verified_backup_required');
      $backup=DatabaseLogRetention::verifyBackup($db,$manifest);
    }
    $result=DatabaseLogRetention::run($db,$mode==='apply',2000,20,$table,false,$backup!==null);
    if($backup!==null)$result['backup_verified_at']=$backup['verified_at_epoch'];
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;
    exit($result['ok']?0:1);
  }catch(Throwable $e){
    fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'error'=>preg_match('/^[a-z_]+$/D',$e->getMessage())?$e->getMessage():'operation_failed']).PHP_EOL);
    exit(1);
  }
}
if(PHP_SAPI==='cli'&&($argv[1]??'')==='host-error-log-retention'){
  try{
    require_once __DIR__.'/../tools/HostErrorLogRetention.php';
    $mode=$argv[2]??'preview';if(!in_array($mode,['preview','apply'],true))throw new InvalidArgumentException('invalid_mode');
    $webRoot=getenv('KHATYAR_WEB_ROOT');$privateRoot=getenv('KHATYAR_PRIVATE_ROOT');
    if(!is_string($webRoot)||$webRoot===''||!is_string($privateRoot)||$privateRoot==='')throw new RuntimeException('host_log_roots_required');
    /** @phpstan-ignore class.notFound (The class is loaded immediately above; php/tools is intentionally outside the scan set.) */
    $result=HostErrorLogRetention::run($webRoot,$privateRoot,$mode==='apply');
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;
    exit($result['ok']?0:1);
  }catch(Throwable $e){
    fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'error'=>preg_match('/^[a-z_]+$/D',$e->getMessage())?$e->getMessage():'operation_failed']).PHP_EOL);
    exit(1);
  }
}

// فقط از خط فرمان قابل اجراست (نه از مرورگر) مگر با کلید معتبر
$ROOT = __DIR__ . '/..';
require "$ROOT/lib/Db.php";
require "$ROOT/lib/Jwt.php";
require "$ROOT/lib/Http.php";
require "$ROOT/lib/Push.php";
require "$ROOT/lib/Sms.php";
require "$ROOT/lib/ShiftCalc.php";
require "$ROOT/lib/Media.php";
require "$ROOT/lib/Bale.php";
require "$ROOT/lib/MessengerBots.php";
$CONFIG = require "$ROOT/config.php";
$GLOBALS['CONFIG'] = $CONFIG;

// route() را بی‌اثر می‌کنیم تا فقط توابع کمکیِ routes.php در دسترس قرار گیرند
if (!function_exists('route')) {
  function route($m, $p, $fn, $public = false, $minLevel = 99) { /* no-op در Cron */ }
}
require "$ROOT/lib/routes.php";

$isCli = (php_sapi_name() === 'cli');
if (!$isCli) {
  // اجرای وب فقط با کلید معتبر مجاز است (برای سازگاری با هاست‌هایی که Cron را هم HTTP می‌زنند)
  $ck = Db::one("SELECT value FROM app_settings WHERE `key`='cron_key'");
  $cronKey = $ck ? json_decode($ck['value'], true) : '';
  $providedKey = $_GET['key'] ?? null;
  if (!is_string($cronKey) || $cronKey === '' || !is_string($providedKey) || !hash_equals($cronKey, $providedKey)) {
    http_response_code(403); echo 'forbidden'; exit;
  }
  header('Content-Type: application/json; charset=UTF-8');
}

$task = isset($GLOBALS['CRON_TASK']) ? $GLOBALS['CRON_TASK'] : ($isCli ? ($argv[1] ?? 'all') : ($_GET['task'] ?? 'all'));
if(!$isCli&&$task==='database-log-retention'){http_response_code(404);exit;}
$log = [];
// توابع _cronlog_table()/_cronlog_record() اکنون در lib/routes.php تعریف شده‌اند
// (چون پنل مدیریت هم برای نمایش وضعیت کرون‌ها به آن‌ها نیاز دارد و routes.php بالاتر require شده است)


function _setting($k, $def = null) {
  $r = Db::one("SELECT value FROM app_settings WHERE `key`=?", [$k]);
  if (!$r) return $def; $v = json_decode($r['value'], true);
  return ($v === null || $v === '') ? $def : $v;
}

// ---------- ۱) خروج خودکار رانندگان جامانده در خط ----------
function cron_auto_exit(&$log) {
  $hours = (int)_setting('auto_exit_hours', 3) ?: 3;
  $stuck = Db::all("SELECT a.id, a.driver_id, a.user_id, a.line_id,
      CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) dname, l.code line_code
    FROM attendances a LEFT JOIN drivers d ON d.id=a.driver_id LEFT JOIN `lines` l ON l.id=a.line_id
    WHERE a.exit_at IS NULL AND a.created_at < DATE_SUB(NOW(), INTERVAL ? HOUR)", [$hours]);
  $n = 0;
  foreach ($stuck as $row) {
    Db::run("UPDATE attendances SET exit_at=NOW() WHERE id=?", [$row['id']]);
    $n++;
    $dn = trim($row['dname']) ?: 'راننده'; $line = $row['line_code'] ?? '';
    if (!empty($row['user_id'])) {
      try { Push::send([$row['user_id']], 'تذکر عدم ثبت خروج راننده از خط',
        "راننده $dn در خط $line بیش از $hours ساعت بدون ثبت خروج مانده بود و به‌صورت خودکار خارج شد.",
        ['type'=>'auto_exit','driver_id'=>$row['driver_id']]); } catch (\Throwable $e) {}
    }
    $mgrs = Db::all("SELECT manager_id FROM user_managers WHERE user_id=?", [$row['user_id']]);
    foreach ($mgrs as $m) {
      try { Push::send([$m['manager_id']], 'عدم خروج راننده از خط توسط کاربر',
        "راننده $dn در خط $line توسط کاربر زیرمجموعه به‌موقع خارج نشد (خروج خودکار پس از $hours ساعت).",
        ['type'=>'auto_exit_mgr','driver_id'=>$row['driver_id']]); } catch (\Throwable $e) {}
    }
  }
  $log['auto_exit'] = ['closed' => $n];
  // Reuse the existing 15-minute cron schedule, without creating schema at runtime.
  cron_school_complaints($log);

}

function cron_school_complaints(&$log) {
  $file=dirname(__DIR__).'/lib/school_complaints_routes.php';
  if(!is_file($file)){$log['school_complaints']=['skipped'=>'module_missing'];return;}
  try{
    $tables=Db::one("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('school_complaints','school_complaint_overdue_notices')");
    if((int)$tables['n']!==2){$log['school_complaints']=['skipped'=>'migration_required'];return;}
    require_once $file;
    $log['school_complaints']=['notices'=>sc_overdue_scan(),'auto_escalated'=>sc_auto_escalate_scan()];
  }catch(Throwable $e){error_log('school complaint deadline scan failed: '.$e->getMessage());$log['school_complaints']=['error'=>'deadline scan failed'];}
}

// ---------- ۲) پیامک هشدار انقضا (در صورت فعال‌بودن) ----------
function cron_sms_expiry(&$log) {
  if (!Sms::isEnabled()) { $log['sms_expiry'] = ['skipped' => 'sms_disabled']; return; }
  $cfg = _setting('sms_expiry', []);
  $report = [];
  foreach (['taxi_lic','op_lic','inspection','insurance'] as $type) {
    $c = $cfg[$type] ?? [];
    if (empty($c['auto_enabled'])) continue;
    $days = (int)($c['days'] ?? 30);
    $lines = (isset($c['lines']) && is_array($c['lines']) && $c['lines'] && !in_array('all',$c['lines'])) ? array_map('intval',$c['lines']) : null;
    if (!function_exists('_expiry_recipients')) { $report[$type] = 'no_helper'; continue; }
    $rec = _expiry_recipients($type, 'expiring', $days, $lines);
    $sent = 0;
    foreach ($rec as $r) {
      $dup = Db::one("SELECT id FROM sms_log WHERE to_mobile=? AND kind=? AND created_at>=DATE_SUB(NOW(),INTERVAL 7 DAY) LIMIT 1", [$r['mobile'],'exp_'.$type]);
      if ($dup) continue;
      $res = Sms::send([$r['mobile']], _expiry_message($type,'expiring',$r), 'exp_'.$type, null);
      if (!empty($res['ok'])) $sent++;
    }
    $report[$type] = $sent;
  }
  $log['sms_expiry'] = $report;
}

// ---------- ۳) Push هشدار انقضا برای کاربران دارای خط ----------
function cron_push_expiry(&$log) {
  if (!function_exists('expiry_alerts')) { $log['push_expiry'] = ['skipped' => 'no_helper']; return; }
  $users = array_column(Db::all("SELECT DISTINCT user_id FROM user_lines"), 'user_id');
  $sent = 0;
  foreach ($users as $uid) {
    $alerts = expiry_alerts(['id' => $uid, 'is_admin' => 0]);
    if ($alerts) {
      try { Push::send([$uid], 'هشدار انقضای اعتبار',
        'مواردی نزدیک به انقضا دارید. برای جزئیات وارد برنامه شوید.',
        ['type'=>'expiry']); $sent++; } catch (\Throwable $e) {}
    }
  }
  $log['push_expiry'] = ['sent' => $sent];
}

// ---------- ۴) تبریک تولد ----------
function cron_birthday(&$log) {
  $get = function($k,$d=null){ $r=Db::one("SELECT value FROM app_settings WHERE `key`=?",[$k]); if(!$r)return $d; $v=json_decode($r['value'],true); return ($v===null||$v==='')?$d:$v; };
  if (empty($get('birthday_enabled', true))) { $log['birthday'] = ['sent'=>0,'skipped'=>'disabled']; return; }
  $channel = $get('birthday_channel','notif');
  $tpl = $get('birthday_message','همکار گرامی {name}
تولدتان مبارک! 🎉');
  [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y'),(int)date('m'),(int)date('d'));
  $today = function_exists('_users_with_jalali_birthday') ? _users_with_jalali_birthday((int)$jm, (int)$jd) : [];
  $n = 0; $sms = 0;
  foreach ($today as $usr) {
    $name = trim(($usr['first_name']??'').' '.($usr['last_name']??''));
    $msg = str_replace(['{name}','{first_name}'], [$name,$usr['first_name']??''], $tpl);
    // تبریک تولد همیشه در فهرست اعلان‌های داخل برنامه ثبت می‌شود و Push هم ارسال می‌گردد؛
    // تنظیم کانال فقط ارسال پیامک را کنترل می‌کند تا مشکل ارسال فقط-SMS و نبود ناتیف داخل اپ رخ ندهد.
    try { Push::notify([(int)$usr['id']], '🎂 تولدت مبارک', $msg, ['type'=>'birthday','birth_date'=>$usr['birth_date'] ?? null]); } catch (\Throwable $e) {}
    $phone = $usr['mobile'] ?? $usr['phone'] ?? null;
    if (in_array($channel,['sms','both']) && $phone && Sms::isEnabled()) { try { Sms::send([$phone],$msg,'birthday',null); $sms++; } catch (\Throwable $e) {} }
    $n++;
  }
  $log['birthday'] = ['sent' => $n, 'sms_sent'=>$sms, 'jdate'=>sprintf('%04d-%02d-%02d',$jy,$jm,$jd)];
}

// ---------- ۵) پاکسازی تصاویر قدیمی ----------
function cron_cleanup(&$log) {
  // Use the same retention policy as the authenticated admin cleanup endpoint.
  // The old independent cron implementation skipped report_attachments and
  // presence_checks, causing files to remain even after their configured expiry.
  if (!function_exists('_run_retention_cleanup')) {
    throw new \RuntimeException('Shared media retention handler is unavailable');
  }
  $result = _run_retention_cleanup();
  $log['cleanup'] = [
    'ok' => !empty($result['ok']),
    'cleared' => (int)($result['cleared_rows'] ?? 0),
    'deleted_files' => (int)($result['deleted_files'] ?? 0),
    'deleted_bytes' => (int)($result['deleted_bytes'] ?? 0),
    'pending_queue' => $result['pending_queue'] ?? null,
    'sections' => $result['sections'] ?? [],
    'error_count' => count($result['errors'] ?? []),
    'error_details' => $result['error_details'] ?? [],
  ];
  if (empty($result['ok'])) {
    // Fail the job visibly. Never silently report success when filesystem
    // or DB cleanup failed; the administrator can retry after fixing the error.
    error_log('Scheduled media retention cleanup failed: '.json_encode($result['error_details'] ?? [],JSON_UNESCAPED_SLASHES));
    throw new \RuntimeException('Media retention cleanup was incomplete');
  }
}

function cron_mission_scoring_eod(&$log) {
  // محاسبهٔ نهاییِ امتیاز روز برای همهٔ نیروهای میدانی — حتی اگر امروز اپ را باز نکرده باشند
  // (تا امتیاز منفیِ «خط بازدید نشده / مأموریت انجام‌نشده» هم برای غایبان درست ثبت شود)
  if (!function_exists('_v191_effective_mission') || !function_exists('_v191_actual_metrics') || !function_exists('_v195_apply_daily_scoring')) {
    $log['mission_scoring'] = ['skipped'=>true]; return;
  }
  $roleKeys = ['line_supervisor','motor_patrol','vehicle_patrol','resident_inspector','chief_inspector'];
  $users = Db::all("SELECT u.id FROM users u WHERE u.is_active=1 AND EXISTS(SELECT 1 FROM user_lines ul WHERE ul.user_id=u.id)");
  $n = 0;
  foreach ($users as $row) {
    $uid = (int)$row['id'];
    try {
      $roleKey = _v191_role_key($uid);
      if (!in_array($roleKey, $roleKeys, true)) continue;
      $u = ['id'=>$uid];
      $eff = _v191_effective_mission($u, 'daily');
      $act = _v191_actual_metrics($u);
      $weightSum=0.0; $scoreSum=0.0;
      foreach (($eff['targets'] ?: []) as $t) {
        $mk=$t['metric_key']; $actual=$act['counts'][$mk]??0; $den=$act['denominators'][$mk]??0;
        $actualPercent = ($mk==='end_shift_report') ? ($actual?100:0) : _v191_pct($actual,$den);
        $target=(float)($t['target_percent']??0); $achievement=$target>0?min(100,$actualPercent/$target*100):100;
        $w=(float)($t['weight']??1); $weightSum+=$w; $scoreSum+=$achievement*$w;
      }
      $weighted = $weightSum ? round($scoreSum/$weightSum*100)/100 : 0.0;
      _v195_apply_daily_scoring($u,$act,$eff,$weighted);
      $n++;
      // اعلان خلاصهٔ امتیاز منفی امروز (اگر امتیاز منفی داشته باشد)
      if (class_exists('Push')) {
        try {
          $neg = Db::all("SELECT s.rule_key,s.points,sr.title FROM mission_score_daily s LEFT JOIN score_rules sr ON sr.rule_key=s.rule_key
            WHERE s.user_id=? AND s.score_date=CURDATE() AND s.points<0", [$uid]);
          if ($neg) {
            $total = array_sum(array_map(fn($r)=>(float)$r['points'], $neg));
            $reasons = implode('، ', array_map(fn($r)=>$r['title'] ?: $r['rule_key'], array_slice($neg,0,3)));
            Push::notify([$uid], '⚠ امتیاز منفی امروز',
              round($total,1) . ' امتیاز منفی بابت: ' . $reasons . '. برای جزئیات به «داشبورد و امتیاز من» مراجعه کنید.',
              ['type'=>'mission_negative_score','total'=>$total]);
          }
        } catch (\Throwable $e) { /* اعلان هرگز نباید مانع محاسبهٔ امتیاز شود */ }
      }
    } catch (\Throwable $e) { /* یک کاربر مشکل‌دار نباید بقیه را متوقف کند */ }
  }
  $log['mission_scoring'] = ['processed_users'=>$n];

  // اعطای نشان‌ها: روزانه همیشه، هفتگی فقط جمعه‌ها (پایان هفتهٔ شمسی)، ماهانه فقط آخرین روز ماه شمسی
  if (function_exists('_v197_award_badges') && function_exists('gregorian_to_jalali')) {
    try {
      [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y'), (int)date('n'), (int)date('j'));
      $badges = ['daily'=>_v197_award_badges('daily',$jy,$jm,$jd)];
      if (class_exists('ShiftCalc')) {
        $todayJ = sprintf('%04d-%02d-%02d',$jy,$jm,$jd);
        if (ShiftCalc::isFriday($todayJ)) $badges['weekly'] = _v197_award_badges('weekly',$jy,$jm,$jd);
        if ($jd === ShiftCalc::jMonthDays($jy,$jm)) $badges['monthly'] = _v197_award_badges('monthly',$jy,$jm,$jd);
      }
      $log['mission_badges'] = $badges;
    } catch (\Throwable $e) { $log['mission_badges'] = ['error'=>$e->getMessage()]; }
  }

  // ارسال خودکار خلاصهٔ گزارش روزانه به مدیران ارشد (سربازرس‌ها و ادمین‌ها) از طریق بله/تلگرام/ایتا
  if (function_exists('_v196_role_group_summary') && class_exists('MessengerHub')) {
    try {
      $today = date('Y-m-d');
      $roleSummary = _v196_role_group_summary($today);
      $lineRows = Db::all("SELECT COUNT(DISTINCT v.id) total_vehicles,
          (SELECT COUNT(DISTINCT cs.driver_id) FROM checklist_submissions cs JOIN vehicles vv ON vv.id=cs.vehicle_id JOIN `lines` ll ON ll.id=vv.line_id WHERE DATE(cs.created_at)=?) checked_count
        FROM vehicles v", [$today]);
      $totalV = (int)($lineRows[0]['total_vehicles'] ?? 0); $checkedV = (int)($lineRows[0]['checked_count'] ?? 0);
      $coverage = $totalV > 0 ? round($checkedV / $totalV * 100, 1) : 0;
      $weakCount = 0;
      try {
        $weakCount = (int)(Db::one("SELECT COUNT(*) n FROM (SELECT l.id FROM `lines` l LEFT JOIN vehicles v ON v.line_id=l.id
          GROUP BY l.id HAVING COUNT(v.id)>0 AND
          (SELECT COUNT(DISTINCT cs.driver_id) FROM checklist_submissions cs JOIN vehicles vv ON vv.id=cs.vehicle_id WHERE vv.line_id=l.id AND DATE(cs.created_at)=?) / COUNT(v.id) < 0.4
          ) w", [$today])['n'] ?? 0);
      } catch (\Throwable $e) {}
      $incompleteCount = 0;
      if (function_exists('_v196_field_users_snapshot')) {
        $snap = _v196_field_users_snapshot($today);
        $incompleteCount = count(array_filter($snap, fn($s)=>!empty($s['has_mission']) && (float)$s['weighted_achievement'] < 50));
      }
      $roleLines = [];
      $roleLabels = ['line_supervisor'=>'ناظر خط','motor_patrol'=>'گشت موتوری','vehicle_patrol'=>'بازرس گشت خودرویی','resident_inspector'=>'بازرس مقیم','chief_inspector'=>'سربازرس'];
      foreach ($roleSummary as $g) {
        $roleLines[] = '• '.($roleLabels[$g['role_key']] ?? $g['role_key']).": ".$g['count']." نفر، میانگین تحقق ٪".$g['avg_achievement'];
      }
      $text = "📊 گزارش خودکار روزانهٔ عملیات میدانی\n".jdate_fa_label()."\n\n"
        ."🚕 پوشش کل شهر: ٪{$coverage} ({$checkedV} از {$totalV} خودرو)\n"
        ."⚠ خطوط کم‌پوشش: {$weakCount} خط\n"
        ."🚫 مأموریت‌های ناقص: {$incompleteCount} نفر\n\n"
        .implode("\n", $roleLines)
        ."\n\nجزئیات کامل: پنل مدیریت ← داشبورد مدیریتی کل‌شهر";
      $managers = Db::all("SELECT id FROM users WHERE is_active=1 AND is_admin=1");
      $managerIds = array_map(fn($r)=>(int)$r['id'], $managers);
      if ($managerIds) {
        $res = MessengerHub::sendToUserIds($managerIds, '📊 گزارش خودکار روزانهٔ عملیات میدانی', $text, 'daily_report_notify', ['type'=>'daily_report']);
        $log['daily_report_broadcast'] = ['recipients'=>count($managerIds), 'result'=>MessengerHub::totals($res)];
      }
    } catch (\Throwable $e) { $log['daily_report_broadcast'] = ['error'=>$e->getMessage()]; }
  }
}
function jdate_fa_label(){
  if (!function_exists('gregorian_to_jalali')) return date('Y-m-d');
  [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y'), (int)date('n'), (int)date('j'));
  $months = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  return $jd.' '.($months[$jm-1] ?? '').' '.$jy;
}

// ---------- اجرا بر اساس task ----------
$cronOk = true; $cronErr = null;
try {
  switch ($task) {
    case 'school-complaints': cron_school_complaints($log); break;
    case 'auto-exit': cron_auto_exit($log); break;
    case 'sms-expiry': cron_sms_expiry($log); break;
    case 'push-expiry': cron_push_expiry($log); break;
    case 'birthday': cron_birthday($log); break;
    case 'cleanup': cron_cleanup($log); break;
    case 'daily': // کارهای روزانه
      cron_sms_expiry($log); _cronlog_record('sms-expiry','ok',null,$isCli);
      cron_push_expiry($log); _cronlog_record('push-expiry','ok',null,$isCli);
      cron_birthday($log); _cronlog_record('birthday','ok',null,$isCli);
      cron_cleanup($log); _cronlog_record('cleanup','ok',null,$isCli);
      break;
    case 'mission-scoring': // نهایی‌سازی امتیاز روز نیروهای میدانی — پیشنهاد: پایان روز کاری (مثلاً ۲۳:۰۰)، نه ۸ صبح
      cron_mission_scoring_eod($log); break;
    case 'all':
    default:
      cron_auto_exit($log); _cronlog_record('auto-exit','ok',null,$isCli);
      cron_sms_expiry($log); _cronlog_record('sms-expiry','ok',null,$isCli);
      cron_push_expiry($log); _cronlog_record('push-expiry','ok',null,$isCli);
      cron_birthday($log); _cronlog_record('birthday','ok',null,$isCli);
      cron_cleanup($log); _cronlog_record('cleanup','ok',null,$isCli);
      cron_mission_scoring_eod($log); _cronlog_record('mission-scoring','ok',null,$isCli);
      break;
  }
} catch (\Throwable $e) { $cronOk = false; $cronErr = $e->getMessage(); }
_cronlog_record($task, $cronOk ? 'ok' : 'error', $cronOk ? json_encode($log, JSON_UNESCAPED_UNICODE) : (isset($log['cleanup']) ? json_encode(['error'=>$cronErr,'cleanup'=>$log['cleanup']],JSON_UNESCAPED_UNICODE) : $cronErr), $isCli);

$out = ['ok' => $cronOk, 'task' => $task, 'at' => date('c'), 'result' => $log];
if (!$cronOk) $out['error'] = $cronErr;
if ($isCli) {
  fwrite(STDOUT, json_encode($out, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n");
  if (!$cronOk) exit(1);
} else {
  echo json_encode($out, JSON_UNESCAPED_UNICODE);
}
