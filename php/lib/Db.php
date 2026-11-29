<?php
class Db {
  private static $pdo = null;
  private static $capacityFailure = null;
  private static $allowConnectionRetry = true;

  // Only connection-capacity failures are eligible for reconnect backoff.
  // Do not confuse hourly quotas, lock timeouts or lost writes with capacity.
  public static function isCapacityError(Throwable $e): bool {
    if (!($e instanceof PDOException)) return false;
    $code = (int)($e->errorInfo[1] ?? 0);
    if (in_array($code, [1040, 1203], true)) return true;
    $message = $e->getMessage();
    return preg_match('/\[(?:1040|1203)\]|max_user_connections|too many connections/i', $message) === 1
      && stripos($message, 'max_connections_per_hour') === false;
  }

  public static function capacityResponse(Throwable $e): bool {
    if (!self::isCapacityError($e)) return false;
    if (!headers_sent()) {
      header('Retry-After: ' . random_int(3, 5));
      header('Cache-Control: no-store, max-age=0');
    }
    return true;
  }

  // Standalone API entry points do not share the main router's catch block.
  public static function installApiExceptionHandler(bool $retryConnections = true): void {
    self::$allowConnectionRetry = $retryConnections;
    set_exception_handler(static function(Throwable $e): void {
      $capacity = self::capacityResponse($e);
      error_log('api_uncaught type='.get_class($e).' capacity='.(int)$capacity
        .' driver_code='.(int)($e instanceof PDOException ? ($e->errorInfo[1] ?? 0) : 0));
      if (headers_sent()) return;
      http_response_code($capacity ? 503 : 500);
      header('Content-Type: application/json; charset=utf-8');
      header('Cache-Control: no-store, max-age=0');
      echo json_encode(['ok'=>false,'error'=>$capacity
        ? 'سرور موقتاً شلوغ است؛ لطفاً کمی بعد دوباره تلاش کنید.'
        : 'خطای داخلی سرور'], JSON_UNESCAPED_UNICODE);
    });
  }
  // Release idle read connections before polling waits or slow media clients.
  // Never disconnect an active transaction (that would roll it back).
  public static function releaseIdle() {
    if (self::$pdo && self::$pdo->inTransaction()) return false;
    self::$pdo = null;
    return true;
  }
  public static function pdo(bool $retry = true) {
    if (self::$pdo) return self::$pdo;
    // A failed connection must not be retried again by optional queries, audit
    // logging or fallback code within the same PHP request.
    if (self::$capacityFailure !== null) throw self::$capacityFailure;
    $c = require __DIR__ . '/../config.php';
    $dsn = "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4";
    // The DSN already negotiates utf8mb4. Keep session settings as separate,
    // portable statements instead of combining SET NAMES with a variable assignment.
    $options = [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
      // Shared hosting: never keep idle database connections across PHP requests.
      PDO::ATTR_PERSISTENT => false,
      // MySQL connect timeout, not a timeout or retry of an executed statement.
      PDO::ATTR_TIMEOUT => max(1, min(10, (int)(getenv('KHATYAR_DB_CONNECT_TIMEOUT') ?: 3))),
    ];
    // MySQL 1203 is a per-account connection limit. A short, randomized,
    // bounded backoff can bridge transient spikes without retrying SQL writes.
    // Never retry arbitrary SQL after execution (it could have committed).
    for ($attempt = 0; ; ++$attempt) {
      try {
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], $options);
        break;
      } catch (PDOException $e) {
        if (!self::isCapacityError($e)) throw $e;
        if (!$retry || !self::$allowConnectionRetry || $attempt >= 1) {
          self::$capacityFailure = $e;
          error_log('db connection capacity reached; connection attempts exhausted');
          throw $e;
        }
        error_log('db connection capacity reached; retry attempt=1');
        usleep(random_int(100000, 250000));
      }
    }
    // Some shared-host MySQL accounts reject SESSION variable changes even
    // though connecting and querying are permitted. Do not convert an optional
    // connection preference into a complete login / API outage.
    self::$pdo = $pdo;
    foreach ([
      "SET SESSION collation_connection = 'utf8mb4_unicode_ci'",
      "SET SESSION time_zone = '+03:30'",
    ] as $statement) {
      try { $pdo->exec($statement); }
      catch (PDOException $error) {
        error_log('db session preference unavailable: '.(str_contains($statement,'time_zone')?'timezone':'collation').' sqlstate='.$error->getCode());
      }
    }
    return self::$pdo;
  }
  private static function queryTiming($sql, $start) {
    $ms = (int)round((microtime(true) - $start) * 1000);
    $threshold = max(100, (int)(getenv('KHATYAR_SLOW_SQL_MS') ?: 350));
    if ($ms < $threshold) return;
    // Never log SQL parameters, personal data or raw dynamic query text.
    $verb = strtoupper(strtok(ltrim((string)$sql), " \t\r\n") ?: 'SQL');
    error_log("slow_sql operation={$verb} hash=".substr(hash('sha256',(string)$sql),0,12)." elapsed_ms={$ms}");
  }
  public static function all($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); return $st->fetchAll(); }
    finally { self::queryTiming($sql,$start); }
  }
  public static function one($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); $r=$st->fetch(); return $r === false ? null : $r; }
    finally { self::queryTiming($sql,$start); }
  }
  public static function run($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); return $st; }
    finally { self::queryTiming($sql,$start); }
  }
  public static function exec($sql, $params = []) { return self::run($sql, $params)->rowCount(); }
  public static function insert($sql, $params = []) { self::run($sql, $params); return (int) self::pdo()->lastInsertId(); }
  public static function lastId() { return (int) self::pdo()->lastInsertId(); }
  public static function query($sql, $params = []) { return self::run($sql, $params); }
  public static function lastInsertId() { return (int) self::pdo()->lastInsertId(); }
}
