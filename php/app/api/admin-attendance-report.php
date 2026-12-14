<?php
/* خطیار — گزارش تردد پرسنل */
error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Asia/Tehran');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

function aar_json($v, $status = 200) {
  if(class_exists('Http',false)&&method_exists('Http','directJson'))Http::directJson($v,(int)$status);
  // A bootstrap failure may occur before the shared writer is loaded.
  http_response_code($status);
  echo json_encode($v,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
  exit;
}
function aar_error($message, $status = 400) { aar_json(['error' => $message], $status); }

function aar_jdate_from_datetime($value) {
  $ts = strtotime((string)$value);
  if (!$ts || !function_exists('gregorian_to_jalali')) return null;
  [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y',$ts),(int)date('n',$ts),(int)date('j',$ts));
  return sprintf('%04d-%02d-%02d',$jy,$jm,$jd);
}

function aar_normalize_jdate($value) {
  $s = str_replace('/','-',trim((string)$value));
  if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/',$s,$m)) {
    return sprintf('%04d-%02d-%02d',(int)$m[1],(int)$m[2],(int)$m[3]);
  }
  return null;
}

/**
 * حذف تکرار و هم‌پوشانی punchها قبل از محاسبه.
 * _attendance_report ممکن است در اثر تجمیع رکوردهای تردد، یک بازه را بیش از یک بار
 * داخل punches/sessions قرار دهد. ShiftCalc مجموع هر session را جمع می‌زند و در این
 * حالت حضور به شکل غیرواقعی بزرگ می‌شود. این تابع فقط بازه‌های تکراری/هم‌پوشان را
 * یک‌بار محاسبه می‌کند و ساعت ورود/خروج واقعی را نگه می‌دارد.
 */
function aar_dedupe_sessions(array $sessions): array {
  $items = [];
  $seen = [];
  foreach ($sessions as $s) {
    if (!is_array($s) || empty($s['in'])) continue;
    $in = (int)$s['in'];
    $out = !empty($s['out']) ? (int)$s['out'] : null;
    if ($in <= 0 || !$out) continue;
    [$in,$out] = ShiftCalc::normalizeSessionPair($in,$out);
    if ($out <= $in) continue;
    $key = $in . ':' . $out;
    if (isset($seen[$key])) continue;
    $seen[$key] = true;
    $items[] = ['in'=>$in,'out'=>$out];
  }
  usort($items, static function($a,$b){ return $a['in'] <=> $b['in'] ?: $a['out'] <=> $b['out']; });

  $merged = [];
  foreach ($items as $item) {
    $n = count($merged);
    if ($n === 0) { $merged[] = $item; continue; }
    $last = $merged[$n-1];
    // بازه‌های هم‌پوشان/تودرتو فقط یک‌بار محاسبه شوند.
    if ($item['in'] <= $last['out']) {
      $merged[$n-1]['out'] = max($last['out'], $item['out']);
    } else {
      $merged[] = $item;
    }
  }
  return $merged;
}

/**
 * تردد شب متعلق به تاریخ ورود است.
 * نمونه: ورود 22:30 در 1405/06/10 و خروج 07:15 در 1405/06/11
 * تمام کارکرد و شب‌کاری در ردیف 1405/06/10 ثبت می‌شود و در روز بعد تکرار نمی‌شود.
 * از punchهای تولیدشده توسط _attendance_report استفاده می‌کنیم تا in_full/out_full
 * و رکوردهای overnight از بین نروند.
 */
function aar_rebuild_overnight_report(array $report, int $userId) {
  if (!isset($report['days']) || !is_array($report['days'])) return $report;

  $metricKeys = [
    'worked','in_shift','expected','overtime','shortage','night','friday','holiday',
    'late_in','early_out','surplus','adjusted_ot','friday_work','holiday_work'
  ];
  $sum = array_fill_keys($metricKeys, 0);
  $sum['night_work'] = 0;
  $sum['present_days'] = 0;

  // منبع قطعی تردد برای بازسازی: رکورد اصلی staff_attendance.
  // تردد شبانه متعلق به تاریخ ورود است و نباید از punch مشتق‌شدهٔ روز بعد دوباره محاسبه شود.
  $reportStartJ = !empty($report['days'][0]['jdate']) ? aar_normalize_jdate($report['days'][0]['jdate']) : null;
  $reportEndJ = null;
  if (!empty($report['days']) && is_array($report['days'])) {
    $lastReportDay = $report['days'][count($report['days']) - 1] ?? null;
    if (is_array($lastReportDay)) $reportEndJ = aar_normalize_jdate($lastReportDay['jdate'] ?? $lastReportDay['date'] ?? '');
  }
  $rawAttendanceByJdate = [];
  if ($reportStartJ && $reportEndJ) {
    $startTs = ShiftCalc::jdateToTs($reportStartJ);
    $endJ = ShiftCalc::jdateAddDays($reportEndJ, 1);
    $endTs = $endJ ? ShiftCalc::jdateToTs($endJ) : null;
    if ($startTs !== null && $endTs !== null) {
      $rows = Db::all(
        "SELECT id,user_id,check_in,check_out,method,auto_closed
           FROM staff_attendance
          WHERE user_id=? AND check_in>=? AND check_in<?
          ORDER BY check_in ASC,id ASC",
        [$userId, date('Y-m-d 00:00:00', $startTs), date('Y-m-d 00:00:00', $endTs)]
      );
      foreach ($rows as $ar) {
        if (empty($ar['check_in'])) continue;
        $ownerJ = aar_jdate_from_datetime($ar['check_in']);
        if ($ownerJ) $rawAttendanceByJdate[$ownerJ][] = $ar;
      }
    }
  }

  // Employment period is inclusive. Retain original punches for audit; exclude days
  // outside the contract from worked time, expected shifts and absence calculations.
  $employment = null;
  try {
    $columns = Db::one("SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ('employment_start_date','employment_end_date')");
    if ((int)($columns['n'] ?? 0) === 2) {
      $employment = Db::one('SELECT employment_start_date,employment_end_date FROM users WHERE id=?',[$userId]);
    }
  } catch (Throwable $employmentError) {
    error_log('Employment-period lookup failed: '.$employmentError->getMessage());
  }
  $employmentStart = aar_normalize_jdate($employment['employment_start_date']??'');
  $employmentEnd = aar_normalize_jdate($employment['employment_end_date']??'');
  foreach ($report['days'] as $i => $day) {
    if (!is_array($day)) continue;
    $dayJ = aar_normalize_jdate($day['jdate'] ?? $day['date'] ?? '');
    if (!$dayJ) continue;

    if (($employmentStart && strcmp($dayJ,$employmentStart)<0) || ($employmentEnd && strcmp($dayJ,$employmentEnd)>0)) {
      $day['outside_employment_period']=true;
      $day['data']=array_fill_keys($metricKeys,0);
      foreach($metricKeys as $key)$day[$key]=0;
      $day['night_work']=0;
      $day['expected']=0;
      $day['shortage']=0;
      $day['absence_reason']='خارج از بازه همکاری';
      $report['days'][$i]=$day;
      continue;
    }
    // Future calendar dates are not absences. Keep this rule at the authoritative
    // calculation layer so the API and its totals agree (including Excel consumers).
    // Existing punches on a future date are retained rather than discarded.
    $dayStartTs = ShiftCalc::jdateToTs($dayJ);
    $futureWithoutPunch = $dayStartTs !== null
      && $dayStartTs > strtotime('today')
      && empty($rawAttendanceByJdate[$dayJ])
      && empty($day['punches']);
    if ($futureWithoutPunch) {
      foreach ($metricKeys as $key) $day[$key] = 0;
      $day['night_work'] = 0;
      $day['absent'] = 0;
      $day['absent_min'] = 0;
      $day['absence_reason'] = 'روز آینده؛ هنوز موعد ثبت تردد فرا نرسیده است';
      $day['is_future'] = true;
      $day['data'] = array_fill_keys($metricKeys, 0);
      $report['days'][$i] = $day;
      continue;
    }
    $allPunches = is_array($day['punches'] ?? null) ? $day['punches'] : [];
    $ownedPunches = [];
    // فقط رکوردهای اصلی DB که check_in آنها متعلق به همین تاریخ است.
    foreach (($rawAttendanceByJdate[$dayJ] ?? []) as $ar) {
      $inFull = trim((string)($ar['check_in'] ?? ''));
      if ($inFull === '') continue;
      $ownedPunches[] = [
        'id' => (int)($ar['id'] ?? 0),
        'in_full' => $inFull,
        'out_full' => trim((string)($ar['check_out'] ?? '')),
        'method' => $ar['method'] ?? null,
        'auto_closed' => (int)($ar['auto_closed'] ?? 0),
      ];
    }

    $shift = _active_user_shift_assignment($userId, $dayJ);
    $dayRow = null;
    if ($shift && (($shift['type'] ?? '') === 'advanced')) {
      $dayRow = _shift_day_row($shift['shift_id'] ?? $shift['id'], $dayJ);
    }
    $hol = ShiftCalc::effectiveHoliday($dayJ, (bool)Db::one(
      "SELECT jdate FROM holidays WHERE jdate IN (?,?) LIMIT 1",
      [$dayJ, str_replace('-','/',$dayJ)]
    ));

    $rawSessions = [];
    foreach ($ownedPunches as $p) {
      $in = !empty($p['in_full']) ? strtotime($p['in_full']) : null;
      $out = !empty($p['out_full']) ? strtotime($p['out_full']) : null;
      if ($in && $out) {
        [$in,$out] = ShiftCalc::normalizeSessionPair($in,$out);
        if ($out > $in) $rawSessions[] = ['in'=>$in,'out'=>$out];
      }
    }
    $sessions = aar_dedupe_sessions($rawSessions);

    if ($shift) {
      $w = ShiftCalc::dayWork($shift,$dayJ,$dayRow,$sessions,$hol);
    } else {
      $w = [
        'worked'=>0,'in_shift'=>0,'expected'=>0,'overtime'=>0,'shortage'=>0,
        'night'=>0,'friday'=>0,'holiday'=>0,'late_in'=>0,'early_out'=>0,
        'surplus'=>0,'adjusted_ot'=>0,'friday_work'=>0,'holiday_work'=>0,
        'in'=>null,'out'=>null
      ];
    }

    $adj = _attendance_adjusted_overtime($userId,$dayJ);
    if ($adj > 0) {
      $use = min((int)$adj,(int)($w['surplus'] ?? 0));
      $w['overtime'] = (int)($w['overtime'] ?? 0) + $use;
      $w['surplus'] = max(0,(int)($w['surplus'] ?? 0) - $use);
      $w['adjusted_ot'] = $use;
    }

    $day['punches'] = $ownedPunches;
    $day['sessions'] = $sessions;
    $day['data'] = $w;
    foreach ($metricKeys as $k) {
      if (array_key_exists($k,$w)) $day[$k] = (int)$w[$k];
    }
    $day['night_work'] = (int)($w['night'] ?? 0);
    $day['overnight_owned_by_entry_date'] = true;
    $day['continuation_of_previous_day'] = empty($ownedPunches) && !empty($allPunches);

    if (!empty($ownedPunches) && !empty($w['in'])) {
      $day['in'] = $w['in'];
      $day['first_in'] = $w['in'];
      $day['first_entry'] = $w['in'];
    } else {
      $day['in'] = null;
      $day['first_in'] = null;
      $day['first_entry'] = null;
    }
    if (!empty($ownedPunches) && !empty($w['out'])) {
      $day['out'] = $w['out'];
      $day['last_out'] = $w['out'];
      $day['last_exit'] = $w['out'];
    } else {
      $day['out'] = null;
      $day['last_out'] = null;
      $day['last_exit'] = null;
    }

    $first = $ownedPunches[0] ?? null;
    $last = !empty($ownedPunches) ? $ownedPunches[count($ownedPunches)-1] : null;
    $day['in_station'] = is_array($first) ? ($first['in_station'] ?? null) : null;
    $day['out_station'] = is_array($last) ? ($last['out_station'] ?? null) : null;

    $report['days'][$i] = $day;
    foreach ($metricKeys as $k) $sum[$k] += (int)($w[$k] ?? 0);
    $sum['night_work'] += (int)($w['night'] ?? 0);
    if ((int)($w['worked'] ?? 0) > 0) $sum['present_days']++;
  }

  $report['totals'] = $sum;
  $report['work_totals'] = $sum;
  if (isset($report['summary']) && is_array($report['summary'])) {
    foreach ($metricKeys as $k) {
      if (array_key_exists($k,$report['summary'])) $report['summary'][$k] = $sum[$k];
    }
    if (array_key_exists('night_work',$report['summary'])) $report['summary']['night_work'] = $sum['night_work'];
    if (array_key_exists('present_days',$report['summary'])) $report['summary']['present_days'] = $sum['present_days'];
  }
  return $report;
}


/**
 * Derive summary fields from the same visible day records, including frozen reports.
 * Never derive shortage from monthly (expected - in_shift): that loses per-day
 * attendance adjustments and can produce a phantom monthly deficit.
 */
function aar_reconcile_day_totals(array $report): array {
  if (empty($report['days']) || !is_array($report['days'])) return $report;
  $keys = ['worked','in_shift','expected','overtime','shortage','night',
    'friday','holiday','late_in','early_out','surplus','adjusted_ot',
    'friday_work','holiday_work','friday_overtime','holiday_overtime',
    'total_overtime','holiday_friday_overtime'];
  $totals = array_fill_keys($keys, 0);
  $presentDays = 0;
  foreach ($report['days'] as $day) {
    if (!is_array($day)) continue;
    $jdate = aar_normalize_jdate($day['jdate'] ?? $day['date'] ?? '');
    if (!empty($day['is_future']) || !empty($day['outside_employment_period'])) continue;
    // A future calendar entry does not accrue duty or deficit.
    $data = is_array($day['data'] ?? null) ? $day['data'] : [];
    foreach ($keys as $key) {
      $value = $day[$key] ?? $data[$key] ?? 0;
      if (is_numeric($value)) {
        $totals[$key] += max(0, (int)$value);
      } elseif (is_string($value) && preg_match('/^([0-9]+):([0-5][0-9])$/', trim($value), $parts)) {
        $totals[$key] += (int)$parts[1] * 60 + (int)$parts[2];
      }
    }
    if ((int)($day['worked'] ?? $data['worked'] ?? 0) > 0) ++$presentDays;
  }
  $totals['night_work'] = $totals['night'];
  $totals['present_days'] = $presentDays;
  foreach (['totals','work_totals','summary'] as $field) {
    if (!isset($report[$field]) || !is_array($report[$field])) continue;
    foreach ($totals as $key => $value) $report[$field][$key] = $value;
  }
  return $report;
}

try {
  $ROOT = __DIR__ . '/../../';
  require_once "$ROOT/lib/Db.php";
  require_once "$ROOT/lib/Jwt.php";
  require_once "$ROOT/lib/Http.php";
  require_once "$ROOT/lib/Push.php";
  require_once "$ROOT/lib/Sms.php";
  require_once "$ROOT/lib/Bale.php";
  require_once "$ROOT/lib/MessengerBots.php";
  require_once "$ROOT/lib/ShiftCalc.php";
  require_once "$ROOT/lib/Media.php";
  require_once "$ROOT/lib/XlsxWriter.php";
  require_once "$ROOT/lib/Backup.php";
  if (is_file("$ROOT/lib/DeliveryQueue.php")) require_once "$ROOT/lib/DeliveryQueue.php";
  $CONFIG = require_once "$ROOT/config.php";

  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') { header('Allow: GET'); aar_error('متد درخواست مجاز نیست',405); }
  $u = Http::directAccessUser((string)$CONFIG['jwt_secret'],'aar_error');
  if (empty($u['is_admin'])) aar_error('دسترسی مدیریتی لازم است', 403);

  if (!function_exists('route')) { function route($m, $p, $fn, $public = false, $minLevel = 99) {} }
  require_once "$ROOT/lib/routes.php";


  $uid = (int)($_GET['user_id'] ?? 0);
  $from = trim((string)($_GET['from'] ?? ''));
  $to = trim((string)($_GET['to'] ?? ''));
  if (!$uid || !$from || !$to) aar_error('پرسنل و بازهٔ تاریخ را مشخص کنید', 400);

  if(!Db::one('SELECT id FROM users WHERE id=? AND is_active=1',[$uid]))aar_error('پرسنل فعال یافت نشد',404);
  $report = _frozen_attendance_report($uid,$from,$to);
  if($report===null){
    $report = _attendance_report($uid, $from, $to);
    $report = aar_rebuild_overnight_report($report, $uid);
  }
  $report = aar_reconcile_day_totals($report);
  aar_json($report);
 } catch (Throwable $e) {
  $capacity=class_exists('Db',false)&&Db::capacityResponse($e);
  $driverCode=$e instanceof PDOException?(int)($e->errorInfo[1]??0):0;
  error_log('admin-attendance-report error type='.get_class($e).' driver_code='.$driverCode);
  if($capacity){header('Retry-After: 3');aar_error('سرور موقتاً شلوغ است؛ کمی بعد دوباره تلاش کنید.',503);}
  aar_error('خطای داخلی سرور',500);
}
