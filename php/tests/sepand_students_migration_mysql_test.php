<?php
declare(strict_types=1);

$dsn = getenv('OPERATIONAL_SCHEMA_TEST_DSN') ?: '';
if (!str_starts_with($dsn, 'mysql:') || !preg_match('/(?:^|;)dbname=[^;]*test[^;]*(?:;|$)/i', substr($dsn, 6))) {
    throw new RuntimeException('Dedicated Sepand migration test database required');
}
if (!extension_loaded('pdo_mysql')) throw new RuntimeException('pdo_mysql is required');

$pdo = new PDO($dsn, getenv('OPERATIONAL_SCHEMA_TEST_USER') ?: '', getenv('OPERATIONAL_SCHEMA_TEST_PASS') ?: '', [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::MYSQL_ATTR_USE_BUFFERED_QUERY => false,
]);

$tables = 'school_service_sepand_students,school_service_vehicles,school_complaints';
$pdo->exec('DROP TABLE IF EXISTS '.$tables);
try {
    $pdo->exec("CREATE TABLE school_service_vehicles (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("CREATE TABLE school_complaints (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,service_vehicle_id BIGINT UNSIGNED NULL,service_vehicle_snapshot JSON NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $migration = file_get_contents(__DIR__.'/../migrations/20261229_02_sepand_students_and_complaints.sql');
    if ($migration === false) throw new RuntimeException('Sepand migration file unreadable');
    $migration = preg_replace('/^\xEF\xBB\xBF/', '', $migration);
    $migration = preg_replace('/^\s*--[^\r\n]*$/m', '', $migration);
    $statements = array_filter(array_map('trim', preg_split('/;\s*(?:\r?\n|$)/', $migration) ?: []));
    if (!$statements) throw new RuntimeException('Sepand migration has no statements');

    $runMigration = static function () use ($pdo, $statements): void {
        foreach ($statements as $statement) $pdo->exec($statement);
    };
    $hasColumn = static function (string $table, string $column) use ($pdo): bool {
        $check = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?');
        $check->execute([$table, $column]);
        $exists = (int)$check->fetchColumn() === 1;
        $check->closeCursor();
        return $exists;
    };
    $hasIndex = static function (string $table, string $index) use ($pdo): bool {
        $check = $pdo->prepare('SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?');
        $check->execute([$table, $index]);
        $exists = (int)$check->fetchColumn() === 1;
        $check->closeCursor();
        return $exists;
    };

    $runMigration();
    if (!$hasColumn('school_service_vehicles', 'sepand_student_national_code') || !$hasIndex('school_service_vehicles', 'idx_ssv_sepand_student')) {
        throw new RuntimeException('First Sepand migration pass did not create vehicle linkage schema');
    }
    if (!$hasColumn('school_complaints', 'student_national_code') || !$hasColumn('school_complaints', 'student_snapshot') || !$hasIndex('school_complaints', 'idx_school_complaints_student')) {
        throw new RuntimeException('First Sepand migration pass did not create complaint snapshot schema');
    }

    // The deploy runner can retry after partial DDL. This second pass uses PDO
    // without buffered queries, matching the production runner's connection.
    $runMigration();
    echo "PASS Sepand migration creates schema and safely reruns with unbuffered PDO\n";
} finally {
    $pdo->exec('DROP TABLE IF EXISTS '.$tables);
}
