import sqlite3
from pathlib import Path

source = (Path(__file__).parent / '../lib/routes.php').read_text()
route = source.split("if ($type==='line_attendance') {", 1)[1].split("if ($type==='attendance')", 1)[0]
sql = route.split('$rows=Db::all("', 1)[1].split('",\n', 1)[0]
db = sqlite3.connect(':memory:')
db.create_function('CONCAT_WS', -1, lambda sep, *parts: sep.join(str(p) for p in parts if p is not None))
db.executescript("""
CREATE TABLE drivers(id INT, first_name TEXT, last_name TEXT, national_id TEXT);
CREATE TABLE vehicles(id INT, line_id INT);
CREATE TABLE vehicle_drivers(driver_id INT, vehicle_id INT);
CREATE TABLE temp_line_drivers(driver_id INT, line_id INT, created_at TEXT, ended_at TEXT, is_active INT);
CREATE TABLE attendances(driver_id INT, line_id INT, created_at TEXT);
INSERT INTO vehicles VALUES(1,700),(2,700),(3,701);
INSERT INTO vehicle_drivers VALUES(1,1),(1,2),(2,1),(7,3);
INSERT INTO temp_line_drivers VALUES(1,700,'2026-12-01',NULL,1),(3,700,'2026-12-03','2026-12-15',0),(4,700,'2026-11-01','2026-12-01 00:00:00',0),(8,700,'2026-12-22 00:00:00',NULL,1);
INSERT INTO attendances VALUES(1,700,'2026-12-01 00:00:00'),(1,700,'2026-12-01 12:00:00'),(1,700,'2026-12-21 23:59:59'),(1,700,'2026-12-22 00:00:00'),(1,701,'2026-12-21 10:00:00'),(5,700,'2026-12-09 10:00:00'),(7,701,'2026-12-09 10:00:00'),(6,700,'2026-11-30 23:59:59');
""")
db.executemany('INSERT INTO drivers VALUES(?,?,?,?)', [(i, 'راننده', str(i), f'{i:010}') for i in range(1, 9)])
start, end = '2026-12-01 00:00:00', '2026-12-22 00:00:00'
result = db.execute(sql, [700, 700, end, start, 700, start, end]).fetchall()
assert [r[0] for r in result] == [1, 5, 2, 3], result
assert [(r[3],r[4],r[5]) for r in result] == [(3,2,'2026-12-21 23:59:59'), (1,1,'2026-12-09 10:00:00'), (0,0,None), (0,0,None)]
assert result[0][2] == '0000000001'
assert not db.execute(sql, [999, 999, end, start, 999, start, end]).fetchall()
print('PASS line attendance SQL: exact inclusive calendar days, line isolation, duplicate memberships, historical visits, temporary intervals, zero attendance and sorting')
