#!/usr/bin/env python3
"""Create a private, full MySQL backup and prove restoration on isolated staging.
Requires mysql/mysqldump (or MariaDB equivalents), private client option files
and a pre-created EMPTY restore schema on a different server. No production
writes, no database contents or credentials in stdout, no cloud artifacts.
"""
import argparse, gzip, hashlib, json, os, pathlib, re, shutil, stat, subprocess, sys, time

IDENT = re.compile(r"^[A-Za-z0-9_]+$")
INSERT = re.compile(rb"^INSERT INTO \x60([A-Za-z0-9_]+)\x60 VALUES ")
def need(condition, code):
    if not condition:
        raise RuntimeError(code)
def private_file(path):
    p = pathlib.Path(path).resolve(strict=True)
    s = p.stat()
    need(stat.S_ISREG(s.st_mode) and s.st_uid == os.getuid() and not (s.st_mode & 0o077), "private_file_required")
    return str(p)
def sha256(path):
    h=hashlib.sha256()
    with open(path,"rb") as f:
        for chunk in iter(lambda:f.read(1024*1024), b""): h.update(chunk)
    return h.hexdigest()
def sql(client, cnf, schema, statement):
    p=subprocess.run([client,"--defaults-file="+cnf,"--batch","--raw","--skip-column-names","--database="+schema,"--execute="+statement],
                     stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=600)
    need(p.returncode==0,"mysql_query_failed")
    return p.stdout.decode("utf-8").splitlines()
def identity(client, cnf, schema):
    rows=sql(client,cnf,schema,"SELECT CONCAT_WS(':',@@hostname,@@port,@@server_id),DATABASE()")
    need(len(rows)==1 and len(rows[0].split("\t"))==2,"identity_unavailable")
    server,db=rows[0].split("\t")
    need(db==schema,"schema_mismatch")
    return server, hashlib.sha256((server+":"+db).encode()).hexdigest()
def inventory(client, cnf, db):
    rows=sql(client,cnf,db,"SELECT TABLE_NAME,TABLE_TYPE,COALESCE(ENGINE,'') FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME")
    out={}
    for r in rows:
        name,kind,engine=r.split("\t")
        need(IDENT.fullmatch(name) is not None,"unsupported_table_identifier")
        out[name]=(kind,engine)
    return out
def metadata(client, cnf, db):
    # Compare logical objects, not approximate physical allocation.
    queries=[
      "SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,ORDINAL_POSITION",
      "SELECT TRIGGER_NAME,EVENT_OBJECT_TABLE,EVENT_MANIPULATION,ACTION_TIMING FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE() ORDER BY TRIGGER_NAME",
      "SELECT ROUTINE_NAME,ROUTINE_TYPE FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE() ORDER BY ROUTINE_NAME,ROUTINE_TYPE",
      "SELECT EVENT_NAME FROM information_schema.EVENTS WHERE EVENT_SCHEMA=DATABASE() ORDER BY EVENT_NAME"]
    return [sql(client,cnf,db,q) for q in queries]
def allocated(client,cnf,db):
    row=sql(client,cnf,db,"SELECT COALESCE(SUM(DATA_LENGTH+INDEX_LENGTH),0),COALESCE(SUM(DATA_FREE),0) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'")
    a,b=row[0].split("\t")
    return {"allocated_bytes":int(a),"reported_free_bytes":int(b),"physical_space_reclaimed":None}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ("source-cnf","restore-cnf","source-db","restore-db","output-dir"):
        p.add_argument("--"+k, required=True)
    p.add_argument("--attest-isolated-restore",action="store_true",required=True)
    a=p.parse_args()
    need(IDENT.fullmatch(a.source_db) and IDENT.fullmatch(a.restore_db),"invalid_database_name")
    need(a.restore_db.startswith("khatyar_restore_") and a.restore_db!=a.source_db,"dedicated_restore_schema_required")
    source=private_file(a.source_cnf); target=private_file(a.restore_cnf)
    need(source!=target,"separate_credentials_required")
    client=shutil.which("mysql") or shutil.which("mariadb")
    dump=shutil.which("mysqldump") or shutil.which("mariadb-dump")
    need(client and dump,"mysql_cli_required")
    ss,source_hash=identity(client,source,a.source_db)
    ts,target_hash=identity(client,target,a.restore_db)
    need(ss!=ts and source_hash!=target_hash,"restore_server_must_be_distinct")
    need(not inventory(client,target,a.restore_db),"restore_schema_not_empty")
    need(all(not r for r in metadata(client,target,a.restore_db)),"restore_schema_objects_not_empty")
    need(sql(client,target,a.restore_db,"SELECT @@event_scheduler")[0].upper() in ("OFF","DISABLED","0"),"restore_event_scheduler_must_be_off")
    tables=inventory(client,source,a.source_db)
    need(tables and all(kind!="BASE TABLE" or engine.lower()=="innodb" for kind,engine in tables.values()),"consistent_innodb_snapshot_required")
    before_meta=metadata(client,source,a.source_db)
    before=allocated(client,source,a.source_db)
    out=pathlib.Path(a.output_dir).resolve()
    need(not any(part.lower() in ("public","public_html","htdocs","www","wwwroot","assets") for part in out.parts),"private_backup_directory_required")
    os.umask(0o077)
    out.mkdir(mode=0o700,parents=True,exist_ok=True)
    st=out.stat()
    need(st.st_uid==os.getuid() and not (st.st_mode & 0o077),"private_backup_directory_required")
    stamp=time.strftime("%Y%m%dT%H%M%SZ",time.gmtime())+"-"+os.urandom(4).hex()
    path=out/("khatyar-"+stamp+".sql.gz")
    manifest=out/("khatyar-"+stamp+".verified.json")
    flags=["--single-transaction","--quick","--hex-blob","--skip-lock-tables","--skip-add-locks","--skip-extended-insert","--skip-add-drop-table","--no-tablespaces","--routines","--events","--triggers"]
    version=subprocess.run([dump,"--version"],capture_output=True,timeout=10,check=True).stdout.lower()
    if b"mariadb" not in version: flags+=["--set-gtid-purged=OFF","--column-statistics=0"]
    rows={name:0 for name,(kind,_) in tables.items() if kind=="BASE TABLE"}
    # One INSERT per row permits exact row-count verification from the
    # consistent dump itself; no race with live production counts.
    with open(path,"xb") as raw, gzip.GzipFile(fileobj=raw,mode="wb",mtime=0) as compressed:
        with subprocess.Popen([dump,"--defaults-file="+source,*flags,a.source_db],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
            try:
                for line in proc.stdout:
                    if line.startswith(b"INSERT INTO "):
                        match=INSERT.match(line)
                        need(match is not None,"unexpected_dump_insert_format")
                        table=match.group(1).decode()
                        need(table in rows,"unexpected_dump_table")
                        rows[table]+=1
                    compressed.write(line)
                need(proc.wait()==0,"mysqldump_failed")
            except BaseException:
                proc.kill()
                raise
    need(path.stat().st_size>0,"empty_backup")
    digest=sha256(path)
    # A successful restore is mandatory, not a manual yes/no attestation.
    # The staging server is isolated and events remain disabled.
    with gzip.open(path,"rb") as inp, subprocess.Popen([client,"--defaults-file="+target,"--database="+a.restore_db,"--binary-mode"],stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) as restore:
        try:
            shutil.copyfileobj(inp,restore.stdin,1024*1024)
            restore.stdin.close()
            need(restore.wait()==0,"restore_failed")
        except BaseException:
            restore.kill()
            raise
    restored=inventory(client,target,a.restore_db)
    need(restored==tables,"restored_table_inventory_mismatch")
    need(metadata(client,source,a.source_db)==before_meta,"source_schema_changed_during_backup")
    need(metadata(client,target,a.restore_db)==before_meta,"restored_schema_metadata_mismatch")
    for table,count in rows.items():
        observed=sql(client,target,a.restore_db,"SELECT COUNT(*) FROM \x60"+table+"\x60")
        need(observed==[str(count)],"restored_row_count_mismatch")
    need(sha256(path)==digest,"backup_digest_changed")
    report={"format":"khatyar-mysql-verified-backup-v1","restore_verified":True,"source_identity_sha256":source_hash,"restore_identity_sha256":target_hash,"backup_file":path.name,"backup_sha256":digest,"backup_bytes":path.stat().st_size,"verified_at_epoch":int(time.time()),"base_table_count":len(rows),"rows_verified":sum(rows.values()),"source_size_before":before,"restore_size":allocated(client,target,a.restore_db)}
    with open(manifest,"x",encoding="utf-8") as f: json.dump(report,f,indent=2,sort_keys=True)
    print(json.dumps({"ok":True,"manifest":str(manifest),"backup_bytes":report["backup_bytes"],"base_table_count":len(rows),"rows_verified":report["rows_verified"],"restore_verified":True,"source_size_before":before}))
if __name__=="__main__":
    try: main()
    except Exception as exc:
        # Do not print subprocess diagnostics, SQL, file data or credentials.
        print(json.dumps({"ok":False,"error":str(exc) if isinstance(exc,RuntimeError) and re.fullmatch(r"[a-z_]+",str(exc)) else type(exc).__name__}),file=sys.stderr)
        sys.exit(1)
