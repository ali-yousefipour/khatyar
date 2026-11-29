<?php
declare(strict_types=1);
$android = file_get_contents(__DIR__ . '/../app/radio-api-v2.php');
$admin = file_get_contents(__DIR__ . '/../app/radio-admin-api.php');
$legacy = file_get_contents(__DIR__ . '/../app/radio-api.php');
if ($android === false || $admin === false || $legacy === false) throw new RuntimeException('Radio API sources missing');
$assert = static function (bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException($message);
};
$assert(!str_contains($android, 'radio_schema(') && !preg_match('/CREATE TABLE|ALTER TABLE/i',$android), 'Radio API must never execute schema DDL');
$assert(!str_contains($android, "if(in_array(\$op,['channels','settings'],true))"), 'Android GET still runs schema DDL');
$assert(str_contains($admin, "\$op=\$_GET['op']??\$_POST['op']??'bootstrap';"), 'Admin operation dispatch missing');
$assert(str_contains($admin, "\$me=auth();"), 'Admin must authenticate before dispatch');
$assert(!str_contains($admin, "setup();\$op="), 'Admin live polling performs unconditional DDL');
$entry=file_get_contents(__DIR__.'/../app/radio-api-v2-entry.php');
foreach([$admin,$legacy,$entry] as $source)$assert(!preg_match('/CREATE TABLE|ALTER TABLE/i',$source), 'No radio HTTP endpoint may execute schema DDL');
$start = strpos($admin, "if(\$op==='monitor'&&\$method==='GET')");
$end = strpos($admin, "if(\$op==='archive'&&\$method==='GET')", $start === false ? 0 : $start);
$assert($start !== false && $end !== false, 'Admin monitoring route unavailable');
$monitor = substr($admin, $start, $end - $start);
$assert(!str_contains($monitor, 'INSERT INTO radio_logs'), 'Read-only monitor still writes audit rows on every poll');
$assert(str_contains($monitor, 'Db::all('), 'Admin monitor stopped reading messages');
$assert(str_contains($android, 'Db::releaseIdle();'), 'Android radio long poll must release idle DB connections');
$assert(str_contains($android, "getenv('KHATYAR_RADIO_LONG_POLL')!=='1'"), 'Long polling should be opt-in on shared hosting');
$assert(str_contains($android, "radio_rules_prefetch(array_column(\$rows,'id'))"), 'Channel listing must prefetch access rules');
$assert(str_contains($android, 'SELECT channel_id,$column v FROM $table WHERE channel_id IN ($marks)'), 'Channel rules must be loaded in batches');

$assert(!str_contains($legacy, "radio_setup();\n\$u=radio_user(); radio_cleanup_locks();"), 'Legacy radio still runs DDL and cleanup on every GET');
$assert(!str_contains($legacy, 'radio_setup('), 'Legacy channel creation must not reseed or create schema');
$assert(str_contains($legacy, "if(\$method==='POST'&&\$op==='take')radio_cleanup_locks();"), 'Legacy cleanup should not run on every poll');
$assert(str_contains($legacy, 'Db::releaseIdle();readfile($p);'), 'Legacy audio download holds DB connection');
$assert(str_contains($android, "\$op==='bootstrap'&&\$method==='POST'"), 'Unified startup route missing');
$assert(str_contains($android, 'AS latest_id'), 'Channel cursor query must be batched');
echo "PASS radio GETs do not execute DDL or per-poll audit writes; guarded live polling preserved\n";
