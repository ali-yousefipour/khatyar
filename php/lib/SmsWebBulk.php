<?php
/**
 * Durable web-only bulk SMS. Existing DeliveryQueue cron owns scheduling; the
 * legacy SMS endpoint/provider retry semantics are deliberately unchanged.
 */
class SmsWebBulkError extends RuntimeException {}

class SmsWebBulk
{
    const CHANNEL = 'sms_web_bulk';
    const BATCH = 50;

    public static function normalise($value): ?string
    {
        if (!is_string($value) && !is_int($value)) return null;
        $s = strtr(trim((string)$value), [
            '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
            '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
        ]);
        $s = preg_replace('/[\s()\-]+/u', '', $s);
        if (!is_string($s) || !preg_match('/^(?:\+98|0098|98|0)?(9[0-9]{9})$/D', $s, $m)) return null;
        return '0'.$m[1];
    }

    public static function ids($values): array
    {
        if (!is_array($values)) throw new SmsWebBulkError('فهرست شناسه‌ها نامعتبر است',400);
        $ids = [];
        foreach ($values as $id) {
            if ((!is_int($id) && !is_string($id)) || !preg_match('/^[1-9][0-9]*$/D',(string)$id)
                || filter_var($id,FILTER_VALIDATE_INT) === false)
                throw new SmsWebBulkError('شناسه گیرنده یا خط نامعتبر است',400);
            $ids[(int)$id] = (int)$id;
        }
        return array_values($ids);
    }

    // Same two sources as the original line picker, restricted to authorized lines.
    public static function drivers(?array $lines, ?array $ids = null): array
    {
        if ($lines === [] || $ids === []) return [];
        $args = [];
        $where = [];
        $from = 'drivers d';
        if ($lines !== null) {
            // Drive the lookup from selected vehicles instead of evaluating two
            // correlated EXISTS expressions for every driver in the registry.
            // UNION removes duplicate associations before joining driver data.
            $marks = implode(',',array_fill(0,count($lines),'?'));
            $from = "(
                SELECT vd.driver_id AS id FROM vehicles v
                JOIN vehicle_drivers vd ON vd.vehicle_id=v.id
                WHERE v.line_id IN ($marks)
                UNION
                SELECT owner.id FROM vehicles v
                JOIN drivers owner ON owner.national_id=COALESCE(v.beneficiary_national_id,v.owner_national_id)
                WHERE v.line_id IN ($marks)
            ) members JOIN drivers d ON d.id=members.id";
            $args = array_merge($lines,$lines);
        }
        if ($ids === null) {
            $where[] = "d.mobile IS NOT NULL AND d.mobile<>''";
        } else {
            $where[] = 'd.id IN ('.implode(',',array_fill(0,count($ids),'?')).')';
            $args = array_merge($args,$ids);
        }
        $sql = "SELECT d.id, CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) name, d.mobile
            FROM $from WHERE ".implode(' AND ',$where).' ORDER BY d.last_name,d.id';
        return Db::all($sql,$args);
    }

    public static function recipients(array $ids, array $rows, array $manual): array
    {
        $byId = array_column($rows,null,'id');
        $out = []; $invalid = 0;
        foreach ($ids as $id) {
            if (!isset($byId[$id])) throw new SmsWebBulkError('یک یا چند راننده خارج از محدوده دسترسی شما هستند',403);
            $mobile = self::normalise($byId[$id]['mobile'] ?? null);
            if ($mobile === null) { $invalid++; continue; }
            // Prefer the selected driver over the same manual phone in history.
            if (!isset($out[$mobile])) $out[$mobile] = ['mobile'=>$mobile,'driver_id'=>$id];
        }
        foreach ($manual as $m) {
            $mobile = self::normalise($m);
            if ($mobile === null) { $invalid++; continue; }
            if (!isset($out[$mobile])) $out[$mobile] = ['mobile'=>$mobile,'driver_id'=>null];
        }
        ksort($out,SORT_STRING);
        return [array_values($out),$invalid];
    }

    private static function ensure(): void
    {
        static $ready = false;
        if ($ready) return;
        DeliveryQueue::ensure();
        Db::run("CREATE TABLE IF NOT EXISTS sms_web_operations (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL, request_key VARCHAR(80) NOT NULL,
            fingerprint CHAR(64) NOT NULL, body TEXT NOT NULL,
            invalid_count INT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_sms_web_key(user_id,request_key),
            KEY idx_sms_web_fingerprint(user_id,fingerprint,created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        Db::run("CREATE TABLE IF NOT EXISTS sms_web_request_keys (
            user_id INT NOT NULL, request_key VARCHAR(80) NOT NULL, operation_id BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY(user_id,request_key), KEY idx_sms_web_key_operation(operation_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        Db::run("CREATE TABLE IF NOT EXISTS sms_web_recipients (
            operation_id BIGINT UNSIGNED NOT NULL, batch_no INT NOT NULL,
            mobile VARCHAR(11) NOT NULL, driver_id INT NULL,
            state ENUM('pending','processing','sent','failed','unknown') NOT NULL DEFAULT 'pending',
            provider_id VARCHAR(64) NULL, error VARCHAR(255) NULL,
            PRIMARY KEY(operation_id,mobile), KEY idx_sms_web_batch(operation_id,batch_no,state),
            KEY idx_sms_web_state(state,operation_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $ready = true;
    }

    private static function setting(string $key): int
    {
        $row = Db::one('SELECT value FROM app_settings WHERE `key`=?',[$key]);
        return $row ? max(0,(int)json_decode($row['value'],true)) : 0;
    }

    public static function quotaAllows(int $used,int $requested,int $global,int $personal): bool
    {
        return (!$global || $used+$requested <= $global) && (!$personal || $used+$requested <= $personal);
    }

    private static function quota(int $uid,int $requested,bool $includeQueued): bool
    {
        $used=(int)(Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=? AND created_at>=CURDATE()
            AND created_at<DATE_ADD(CURDATE(),INTERVAL 1 DAY)",[$uid])['n']??0);
        if ($includeQueued) {
            $used+=(int)(Db::one("SELECT COUNT(*) n FROM sms_web_recipients r JOIN sms_web_operations o
                ON o.id=r.operation_id WHERE o.user_id=? AND r.state IN ('pending','processing')",[$uid])['n']??0);
        }
        return self::quotaAllows($used,$requested,self::setting('sms_daily_limit'),self::setting('sms_limit_user_'.$uid));
    }

    public static function parts(string $message): int
    {
        $unicode = preg_match('/[^\x00-\x7F]/',$message);
        if ($unicode) {
            $units=mb_strlen($message,'UTF-8') + preg_match_all('/[\x{10000}-\x{10FFFF}]/u',$message);
            return (int)ceil($units/($units<=70?70:67));
        }
        $units=strlen($message)+preg_match_all('/[\^{}\\\\\[\]~|]/',$message);
        return (int)ceil($units/($units<=160?160:153));
    }

    public static function creditAllows($credit,int $count,int $parts,int $cost): bool
    {
        return is_numeric($credit) && (float)$credit>0 && (!$cost || (float)$credit >= $count*$parts*$cost);
    }

    private static function transaction(callable $fn)
    {
        $pdo=Db::pdo();
        $pdo->beginTransaction();
        try { $result=$fn(); $pdo->commit(); return $result; }
        catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    }

    public static function status(int $uid,int $id): array
    {
        self::ensure();
        $op=Db::one("SELECT id,invalid_count FROM sms_web_operations WHERE id=? AND user_id=?",[$id,$uid]);
        if (!$op) throw new SmsWebBulkError('عملیات ارسال یافت نشد',404);
        $result=['ok'=>true,'operation_id'=>$id,'invalid'=>(int)$op['invalid_count'],
            'sent'=>0,'failed'=>0,'unknown'=>0,'queued'=>0,'total'=>0];
        foreach (Db::all("SELECT state,COUNT(*) n FROM sms_web_recipients WHERE operation_id=? GROUP BY state",[$id]) as $row) {
            $n=(int)$row['n']; $result['total']+=$n;
            $key=in_array($row['state'],['pending','processing'],true)?'queued':$row['state'];
            $result[$key]+=$n;
        }
        return $result;
    }

    public static function submit(array $user,array $body): array
    {
        if (!_can_send_sms($user)) throw new SmsWebBulkError('شما اجازه ارسال پیامک ندارید',403);
        if (!Sms::isEnabled()) throw new SmsWebBulkError('سرویس پیامک فعال نیست',400);
        $uid=(int)$user['id'];
        $message=is_string($body['message']??null)?trim($body['message']):'';
        if ($message==='' || !mb_check_encoding($message,'UTF-8') || strlen($message)>65535)
            throw new SmsWebBulkError('متن پیامک خالی یا نامعتبر است',400);
        $key=$body['idempotency_key']??null;
        if (!is_string($key) || !preg_match('/^[A-Za-z0-9_-]{16,80}$/D',$key))
            throw new SmsWebBulkError('شناسه یکتای درخواست نامعتبر است',400);
        $ids=self::ids($body['driver_ids']??[]);
        $manual=$body['mobiles']??[];
        if (!is_array($manual)) throw new SmsWebBulkError('فهرست شماره‌ها نامعتبر است',400);
        $scope=user_line_ids($user);
        $rows=[];
        foreach (array_chunk($ids,500) as $chunk) $rows=array_merge($rows,self::drivers($scope,$chunk));
        [$recipients,$invalid]=self::recipients($ids,$rows,$manual);
        if (!$recipients) throw new SmsWebBulkError('شماره موبایل معتبر برای ارسال یافت نشد',400);
        // Same effective recipient set and body deduplicates repeat clicks across tabs/reloads.
        $fingerprint=hash('sha256',json_encode([$message,array_column($recipients,'mobile')],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
        self::ensure();
        $lock='khatyar:smsweb:user:'.$uid;
        if ((int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$lock])['acquired']??0)!==1)
            throw new SmsWebBulkError('درخواست ارسال دیگری در حال ثبت است؛ دوباره تلاش کنید',409);
        try {
            $old=Db::one("SELECT o.id,o.fingerprint FROM sms_web_request_keys k JOIN sms_web_operations o ON o.id=k.operation_id
                WHERE k.user_id=? AND k.request_key=?",[$uid,$key]);
            if ($old) {
                if (!hash_equals($old['fingerprint'],$fingerprint)) throw new SmsWebBulkError('شناسه درخواست برای محتوای دیگری استفاده شده است',409);
                return self::status($uid,(int)$old['id'])+['duplicate'=>true];
            }
            $old=Db::one("SELECT o.id FROM sms_web_operations o WHERE o.user_id=? AND o.fingerprint=?
                AND (o.created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE) OR EXISTS
                    (SELECT 1 FROM sms_web_recipients r WHERE r.operation_id=o.id AND r.state IN ('pending','processing')))
                ORDER BY o.id DESC LIMIT 1",[$uid,$fingerprint]);
            if ($old) {
                Db::run("INSERT INTO sms_web_request_keys(user_id,request_key,operation_id) VALUES(?,?,?)",[$uid,$key,(int)$old['id']]);
                return self::status($uid,(int)$old['id'])+['duplicate'=>true];
            }
            if (!self::quota($uid,count($recipients),true))
                throw new SmsWebBulkError('سهمیه روزانه پیامک برای تمام گیرندگان کافی نیست',400);
            $id=self::transaction(function() use($uid,$key,$fingerprint,$message,$invalid,$recipients) {
                $id=Db::insert("INSERT INTO sms_web_operations(user_id,request_key,fingerprint,body,invalid_count) VALUES(?,?,?,?,?)",
                    [$uid,$key,$fingerprint,$message,$invalid]);
                Db::run("INSERT INTO sms_web_request_keys(user_id,request_key,operation_id) VALUES(?,?,?)",[$uid,$key,$id]);
                foreach (array_chunk($recipients,self::BATCH) as $batch=>$items) {
                    $args=[];
                    foreach ($items as $r) foreach ([$id,$batch,$r['mobile'],$r['driver_id']] as $v) $args[]=$v;
                    Db::run('INSERT INTO sms_web_recipients(operation_id,batch_no,mobile,driver_id) VALUES '.
                        implode(',',array_fill(0,count($items),'(?,?,?,?)')),$args);
                    Db::run("INSERT INTO delivery_queue(channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at)
                        VALUES('sms_web_bulk','sms_web_operation',?,?,?,'pending',0,3,NOW())",
                        [$id,(string)$batch,'Web SMS']);
                }
                return $id;
            });
            return self::status($uid,$id)+['duplicate'=>false];
        } finally { Db::one('SELECT RELEASE_LOCK(?) released',[$lock]); }
    }

    private static function batchRows(array $job): array
    {
        return Db::all("SELECT * FROM sms_web_recipients WHERE operation_id=? AND batch_no=? ORDER BY mobile",
            [(int)$job['target_id'],(int)$job['to_value']]);
    }

    // Final state and existing per-driver SMS history are committed together.
    // An interrupted claim is never returned to pending after an ambiguous call.
    private static function finish(array $job,array $op,array $results,?string $abortReason=null): void
    {
        self::transaction(function() use($job,$op,$results,$abortReason) {
            $accepted=0; $other=0; $unknown=0;
            foreach ($results as $r) {
                $state=$r['state']; $ok=$state==='sent';
                if ($ok) $accepted++; else $other++;
                if ($state==='unknown') $unknown++;
                $updated=Db::exec("UPDATE sms_web_recipients SET state=?,provider_id=?,error=? WHERE operation_id=? AND mobile=? AND state='processing'",
                    [$state,$r['provider_id']??null,$r['error']??null,(int)$job['target_id'],$r['mobile']]);
                if ($updated!==1) throw new RuntimeException('Web SMS recipient claim lost');
                Db::run("INSERT INTO sms_log(to_mobile,body,kind,status,message_id,sent_by,driver_id) VALUES(?,?,?,?,?,?,?)",
                    [$r['mobile'],$op['body'],'driver',$ok?'ok':'error',$r['provider_id']??null,$op['user_id'],$r['driver_id']]);
            }
            // Final failures are never eligible for DeliveryQueue's legacy retry/sweep.
            Db::run("UPDATE delivery_queue SET status=?,last_error=?,sent_at=IF(?='sent',NOW(),sent_at),updated_at=NOW()
                WHERE id=? AND status='processing'",
                [$other?'cancelled':'sent',$other?"sent=$accepted failed=".($other-$unknown)." unknown=$unknown":null,
                    $other?'cancelled':'sent',(int)$job['id']]);
            // A campaign-wide credit or authorization rejection must not later
            // start sending smaller chunks just because the outstanding count shrinks.
            if ($abortReason !== null) {
                Db::run("INSERT INTO sms_log(to_mobile,body,kind,status,message_id,sent_by,driver_id)
                    SELECT mobile,?,'driver','error',NULL,?,driver_id FROM sms_web_recipients
                    WHERE operation_id=? AND state='pending'",[$op['body'],$op['user_id'],(int)$op['id']]);
                Db::run("UPDATE sms_web_recipients SET state='failed',error=? WHERE operation_id=? AND state='pending'",
                    [$abortReason,(int)$op['id']]);
                Db::run("UPDATE delivery_queue SET status='cancelled',last_error=?,updated_at=NOW()
                    WHERE channel='sms_web_bulk' AND target_id=? AND status='pending'",[$abortReason,(int)$op['id']]);
            }
        });
    }

    public static function outcomes(array $rows,array $response): array
    {
        $state=$response['state']??'unknown'; $out=[];
        foreach ($rows as $i=>$r) {
            $id=null; $s=$state;
            if ($state==='individual') {
                $id=$response['ids'][$i]??null; $s=$id!==null?'sent':'unknown';
            } elseif ($state==='sent') $id=$response['id']??null;
            if (!in_array($s,['sent','failed','unknown'],true)) $s='unknown';
            $out[]=array_merge($r,['state'=>$s,'provider_id'=>$id,'error'=>$s==='sent'?null:($response['error']??'وضعیت نامشخص')]);
        }
        return $out;
    }

    private static function defer(array $job): void
    {
        self::transaction(function() use($job) {
            Db::run("UPDATE sms_web_recipients SET state='pending' WHERE operation_id=? AND batch_no=? AND state='processing'",
                [(int)$job['target_id'],(int)$job['to_value']]);
            Db::run("UPDATE delivery_queue SET status='pending',next_attempt_at=DATE_ADD(NOW(),INTERVAL 2 MINUTE),
                last_error='provider_rejected_rate_limit',updated_at=NOW() WHERE id=? AND status='processing'",[(int)$job['id']]);
        });
    }

    public static function processOne(): array
    {
        $lock='khatyar:smsweb:dispatch';
        if ((int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$lock])['acquired']??0)!==1)
            return ['ok'=>true,'skipped'=>'already_running'];
        try {
            $job=Db::one("SELECT * FROM delivery_queue WHERE channel='sms_web_bulk' AND status='processing'
                AND updated_at<DATE_SUB(NOW(),INTERVAL 5 MINUTE) ORDER BY id LIMIT 1");
            if ($job) {
                self::ensure();
                $op=Db::one("SELECT * FROM sms_web_operations WHERE id=?",[(int)$job['target_id']]);
                self::finish($job,$op,self::outcomes(self::batchRows($job),['state'=>'unknown','error'=>'اجرای قبلی بدون پاسخ قطعی متوقف شد']));
                return ['ok'=>true,'recovered_unknown'=>1];
            }
            // Allow one batch per cron invocation and at least five seconds
            // between web batches, even if admin and cron triggers overlap.
            if (Db::one("SELECT id FROM delivery_queue WHERE channel='sms_web_bulk'
                AND ((status='processing') OR updated_at>=DATE_SUB(NOW(),INTERVAL 5 SECOND)) LIMIT 1"))
                return ['ok'=>true,'skipped'=>'rate_limit'];
            $job=Db::one("SELECT * FROM delivery_queue WHERE channel='sms_web_bulk' AND status='pending'
                AND attempts<max_attempts AND next_attempt_at<=NOW() ORDER BY id LIMIT 1");
            if (!$job) return ['ok'=>true,'processed'=>0];
            self::ensure();
            $op=Db::one("SELECT * FROM sms_web_operations WHERE id=?",[(int)$job['target_id']]);
            if (!$op) throw new RuntimeException('Missing web SMS operation');
            $claimed=self::transaction(function() use($job) {
                if (Db::exec("UPDATE delivery_queue SET status='processing',attempts=attempts+1,updated_at=NOW()
                    WHERE id=? AND status='pending'",[(int)$job['id']])!==1) return false;
                Db::run("UPDATE sms_web_recipients SET state='processing' WHERE operation_id=? AND batch_no=? AND state='pending'",
                    [(int)$job['target_id'],(int)$job['to_value']]);
                return true;
            });
            if (!$claimed) return ['ok'=>true,'skipped'=>'claim_lost'];
            $rows=self::batchRows($job);
            $u=Db::one("SELECT u.*,r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? AND u.is_active=1",[$op['user_id']]);
            $blocked=[]; $valid=[]; $abortReason=null;
            if (!$u || empty($u['allow_web']) || !_can_send_sms($u) || !Sms::isEnabled()) {
                $abortReason='دسترسی ارسال یا سرویس پیامک فعال نیست';
                $blocked=self::outcomes($rows,['state'=>'failed','error'=>$abortReason]);
            } else {
                $ids=array_values(array_unique(array_filter(array_column($rows,'driver_id'))));
                $allowed=$ids?array_column(self::drivers(user_line_ids($u),$ids),null,'id'):[];
                foreach ($rows as $r) {
                    if ($r['driver_id'] && (!isset($allowed[$r['driver_id']]) ||
                        self::normalise($allowed[$r['driver_id']]['mobile'])!==$r['mobile']))
                        $blocked=array_merge($blocked,self::outcomes([$r],['state'=>'failed','error'=>'دسترسی راننده یا شماره موبایل تغییر کرده است']));
                    else $valid[]=$r;
                }
            }
            $response=['state'=>'failed','error'=>'سهمیه روزانه کافی نیست'];
            if ($valid && !self::quota((int)$op['user_id'],count($valid),false)) $abortReason=$response['error'];
            if ($valid && $abortReason===null) {
                $credit=Sms::credit(); // no provider send until credit is checked
                $cost=self::setting(preg_match('/[^\x00-\x7F]/',$op['body'])?'sms_cost_fa':'sms_cost_en');
                // Check all outstanding recipients in this campaign, not merely this chunk.
                $remaining=(int)(Db::one("SELECT COUNT(*) n FROM sms_web_recipients WHERE operation_id=?
                    AND state IN ('pending','processing')",[(int)$op['id']])['n']??count($valid));
                if (empty($credit['ok']) || !is_numeric($credit['credit']??null)) {
                    $abortReason='بررسی اعتبار پنل پیامک ناموفق بود؛ پیامکی ارسال نشد';
                    $response=['state'=>'failed','error'=>$abortReason];
                } elseif (!self::creditAllows($credit['credit'],$remaining,self::parts($op['body']),$cost)) {
                    $abortReason='اعتبار پیامکی کافی نیست';
                    $response=['state'=>'failed','error'=>$abortReason];
                } else {
                    $response=Sms::sendWebBatch(array_column($valid,'mobile'),$op['body']);
                    if (($response['code']??null)===14) $abortReason=$response['error'];
                }
            }
            if (($response['state']??'')==='rate_limited' && !$blocked && (int)$job['attempts']+1<(int)$job['max_attempts']) {
                // Only a documented explicit rejection is safe to retry.
                self::defer($job);
                return ['ok'=>true,'deferred'=>1];
            }
            if (($response['state']??'')==='rate_limited') $response['state']='failed';
            $results=array_merge($blocked,self::outcomes($valid,$response));
            self::finish($job,$op,$results,$abortReason);
            $sent=array_column(array_filter($results,static fn($r)=>$r['state']==='sent'),'mobile');
            Sms::mirrorWebBatch($sent,$op['body']);
            return ['ok'=>true,'processed'=>count($results),'sent'=>count($sent)];
        } finally { Db::one('SELECT RELEASE_LOCK(?) released',[$lock]); }
    }
}
