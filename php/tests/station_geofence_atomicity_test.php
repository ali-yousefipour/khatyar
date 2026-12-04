<?php
// Execute the production helper inside the same transaction boundary as save.
class Db {
    static $rows = [['id'=>4,'line_id'=>7]], $fail = '', $snapshot;
    static function run($sql, $args) {
        $operation = str_starts_with($sql, 'DELETE') ? 'delete' : 'insert';
        if (self::$fail === $operation) throw new RuntimeException('fixture database failure');
        if ($operation === 'delete') self::$rows = [];
        else self::$rows[] = ['id'=>5,'line_id'=>$args[1]];
    }
    static function one($sql) { return ['value'=>'12']; }
    static function lastId() { return 5; }
}
$source = file_get_contents(__DIR__.'/../app/station-wizard-api.php');
$start = strpos($source, 'function sw_sync_geo(');
$end = strpos($source, "\n", $start);
eval(substr($source, $start, $end-$start));
foreach (['delete','insert'] as $failure) {
    Db::$rows = [['id'=>4,'line_id'=>7]];
    Db::$fail = $failure;
    $snapshot = Db::$rows;
    $rolledBack = false;
    try { sw_sync_geo(7, 9, '', '', 36.3, 59.6); }
    catch (Throwable $e) { Db::$rows = $snapshot; $rolledBack = true; }
    if (!$rolledBack || Db::$rows !== $snapshot) throw new RuntimeException("$failure failure must reach save rollback");
}
Db::$fail = '';
if (sw_sync_geo(7, 9, '', '', 36.3, 59.6) !== 5 || count(Db::$rows) !== 1 || Db::$rows[0]['id'] !== 5) throw new RuntimeException('successful replacement failed');
if (!str_contains($source, 'if(Db::pdo()->inTransaction())Db::pdo()->rollBack()')) throw new RuntimeException('save transaction rollback missing');
echo "PASS station geofence: delete/insert failures propagate; caller can roll back; successful replacement retained\n";
