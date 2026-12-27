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
    const PACE_MS = 5500;
    const CANCELLED = 'cancelled_by_user';
    const CREDIT_LOCK = 'khatyar:smsweb:dispatch';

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

    private static function unicode(string $message): bool
    {
        // Preserve the configured non-ASCII/Persian tariff. Non-GSM ASCII
        // controls and backtick also require the Unicode encoding.
        return preg_match('/[^\x0A\x0C\x0D\x20-\x5F\x61-\x7E]/',$message)===1;
    }

    public static function parts(string $message): int
    {
        if ($message==='') return 0;
        if (!mb_check_encoding($message,'UTF-8'))
            throw new SmsWebBulkError('متن پیامک نامعتبر است',400);
        $unicode=self::unicode($message);
        $chars=$unicode?preg_split('//u',$message,-1,PREG_SPLIT_NO_EMPTY):str_split($message);
        $weights=[]; $units=0;
        foreach ($chars as $c) {
            $weight=$unicode?(strlen($c)===4?2:1):(strpos("^{}\\[]~|\f",$c)!==false?2:1);
            $weights[]=$weight; $units+=$weight;
        }
        if ($units<=($unicode?70:160)) return 1;
        // Do not split an escape pair or UTF-16 surrogate pair across parts.
        $limit=$unicode?67:153; $parts=1; $used=0;
        foreach ($weights as $weight) {
            if ($used+$weight>$limit) { $parts++; $used=0; }
            $used+=$weight;
        }
        return $parts;
    }

    /** Estimated billable cost, in rial, based on the actual rendered texts. */
    public static function estimatedCost(array $messages,int $fa,int $en): float
    {
        $total=0.0;
        foreach ($messages as $entry) {
            $message=(string)$entry['message']; $count=(int)($entry['count']??1);
            if ($count<=0) continue;
            $unicode=self::unicode($message); $tariff=$unicode?$fa:$en;
            if ($tariff<=0)
                throw new SmsWebBulkError('تعرفه پیامک '.($unicode?'فارسی':'انگلیسی').' در تنظیمات تعریف نشده است؛ ارسال متوقف شد.',422);
            $parts=self::parts($message);
            if (!$parts) throw new SmsWebBulkError('متن پیامک خالی است',400);
            $total+=(float)$count*$parts*$tariff;
        }
        if (!is_finite($total) || $total<=0)
            throw new SmsWebBulkError('هزینه پیامک قابل محاسبه نیست؛ ارسال متوقف شد.',422);
        return $total;
    }

    /** Pure decision shared by admission, editing, dispatch and direct sends. */
    public static function assertCredit(array $credit,float $required,float $reserved=0): void
    {
        $amount=$credit['credit']??null;
        if (empty($credit['ok']) || !is_numeric($amount) || !is_finite((float)$amount) || (float)$amount<0)
            throw new SmsWebBulkError('دریافت اعتبار واقعی پنل پیامک ناموفق بود؛ ارسال متوقف شد. دوباره تلاش کنید.',424);
        if (!is_finite($required+$reserved) || $required<=0 || $reserved<0)
            throw new SmsWebBulkError('هزینه پیامک قابل محاسبه نیست؛ ارسال متوقف شد.',422);
        $available=max(0,(float)$amount-$reserved);
        if ($available<$required)
            throw new SmsWebBulkError('اعتبار پنل پیامک کافی نیست. هزینه تقریبی: '.number_format($required,0,'.',',').
                ' ریال؛ اعتبار قابل استفاده پس از کسر صف: '.number_format($available,0,'.',',').' ریال. ارسال متوقف شد.',402);
    }

    private static function pendingMessages(?int $excludeOperation=null): array
    {
        // Global, not owner-scoped: all senders draw from the same SMS account.
        // Reserve only recipients tied to a live delivery job. Orphaned recipient
        // states and duplicate queue rows must not inflate the reservation.
        return Db::all("SELECT o.body message,COUNT(*) AS `count`
            FROM sms_web_recipients r JOIN sms_web_operations o ON o.id=r.operation_id
            WHERE (
                (r.state='pending' AND EXISTS (
                    SELECT 1 FROM delivery_queue d WHERE d.channel='sms_web_bulk'
                        AND d.target_type='sms_web_operation' AND d.target_id=r.operation_id
                        AND CAST(d.to_value AS UNSIGNED)=r.batch_no AND d.status='pending'
                        AND d.attempts<d.max_attempts AND (d.last_error IS NULL OR d.last_error='')
                ))
                OR (r.state='processing' AND EXISTS (
                    SELECT 1 FROM delivery_queue d WHERE d.channel='sms_web_bulk'
                        AND d.target_type='sms_web_operation' AND d.target_id=r.operation_id
                        AND CAST(d.to_value AS UNSIGNED)=r.batch_no AND d.status='processing'
                        AND d.updated_at>=DATE_SUB(NOW(),INTERVAL 5 MINUTE)
                ))
            )".
            ($excludeOperation!==null?' AND r.operation_id<>?':'').
            " GROUP BY r.operation_id,o.body",
            $excludeOperation!==null?[$excludeOperation]:[]);
    }

    public static function guardedLegacyPayload(array $payload): bool
    {
        if (!empty($payload['credit_guarded'])) return true;
        $kind=(string)($payload['kind']??'');
        // Include pre-upgrade manual fallback rows, not automatic expiry/OTP.
        return !empty($payload['sent_by']) && (in_array($kind,['driver','test','oplic'],true)
            || str_starts_with($kind,'bill_bulk_') || str_starts_with($kind,'exp_'));
    }

    private static function pendingLegacyMessages(?int $excludeLegacyId=null): array
    {
        $rows=Db::all("SELECT title,body,payload FROM delivery_queue WHERE channel='sms'
            AND ((status='pending' AND attempts<max_attempts AND (last_error IS NULL OR last_error=''))
                OR (status='processing' AND updated_at>=DATE_SUB(NOW(),INTERVAL 5 MINUTE)))".
            ($excludeLegacyId!==null?' AND id<>?':''),$excludeLegacyId!==null?[$excludeLegacyId]:[]);
        $out=[];
        foreach ($rows as $r) {
            $payload=json_decode($r['payload']??'{}',true);
            if (is_array($payload) && self::guardedLegacyPayload($payload))
                $out[]=['message'=>trim(($r['title']??'')."\n".($r['body']??''))];
        }
        return $out;
    }

    private static function checkCredit(array $messages,bool $includeQueue,?int $excludeOperation=null,?int $excludeLegacyId=null): void
    {
        $fa=self::setting('sms_cost_fa'); $en=self::setting('sms_cost_en');
        $required=self::estimatedCost($messages,$fa,$en);
        $webPending=$includeQueue?self::pendingMessages($excludeOperation):[];
        $webReserved=$webPending?self::estimatedCost($webPending,$fa,$en):0.0;
        // Legacy delivery_queue rows are not reliable reservations: they can be
        // stale, unrelated, or represent historical sends. Only active web-bulk
        // recipients reserve shared-account credit.
        // Always read pCredit from the provider, never the cached UI or result code.
        try {
            self::assertCredit(Sms::credit(true),$required,$webReserved);
        } catch (SmsWebBulkError $e) {
            if (!$includeQueue || $e->getCode()!==402) throw $e;
            $webCount=array_sum(array_map(static fn($row)=>(int)($row['count']??1),$webPending));
            throw new SmsWebBulkError($e->getMessage().' رزرو فعال وب‌صف: '.
                number_format($webCount,0,'.',',').' پیام.',402);
        }
    }

    /** Serialize admission with edits/dispatch/direct sends across all users. */
    private static function creditLock(callable $fn)
    {
        $lock=self::CREDIT_LOCK;
        if ((int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$lock])['acquired']??0)!==1)
            throw new SmsWebBulkError('عملیات دیگری در حال بررسی اعتبار یا ارسال پیامک است؛ چند ثانیه دیگر تلاش کنید.',409);
        try { return $fn(); }
        finally { Db::one('SELECT RELEASE_LOCK(?) released',[$lock]); }
    }

    /** Guard direct manual routes and legacy retries, including personalized text. */
    public static function withCreditGuard(array $messages,callable $send,?int $excludeLegacyId=null)
    {
        self::ensure();
        return self::creditLock(function() use($messages,$send,$excludeLegacyId){
            self::checkCredit($messages,true,null,$excludeLegacyId);
            return $send();
        });
    }

    public static function sendChecked(array $mobiles,string $message,string $kind,?int $uid): array
    {
        return self::withCreditGuard([['message'=>$message,'count'=>count($mobiles)]],
            fn()=>Sms::send($mobiles,$message,$kind,$uid,true));
    }

    /** Each item contains the actual final text after template substitution. */
    public static function sendCampaign(array $items,string $kind,int $uid): array
    {
        return self::withCreditGuard($items,function() use($items,$kind,$uid){
            $out=['ok'=>true,'sent'=>0,'failed'=>0,'total'=>0,'extra_sent'=>0,'extra_failed'=>0,'credit_stopped'=>false];
            foreach ($items as $item) {
                $extra=!empty($item['extra']);
                if (!$extra) $out['total']++;
                $ok=false;
                if (!$out['credit_stopped']) {
                    try {
                        $res=Sms::send([$item['mobile']],$item['message'],$kind,$uid,true);
                        $ok=!empty($res['ok']) || (!empty($res['credit_rejected']) && (int)($res['sent']??0)===1);
                        // External consumers may spend credit after preflight.
                        // An explicit provider rejection stops the whole remainder.
                        if (!empty($res['credit_rejected'])) $out['credit_stopped']=true;
                    } catch (Throwable $e) { error_log('manual_sms_send_failed type='.get_class($e)); }
                }
                $out[$extra?($ok?'extra_sent':'extra_failed'):($ok?'sent':'failed')]++;
            }
            if ($out['credit_stopped']) $out['error']='اعتبار پنل هنگام ارسال کافی نبود؛ ارسال مابقی پیامک‌ها متوقف شد.';
            return $out;
        });
    }

    private static function transaction(callable $fn)
    {
        $pdo=Db::pdo();
        $pdo->beginTransaction();
        try { $result=$fn(); $pdo->commit(); return $result; }
        catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    }

    private static function counts(array $rows): array
    {
        $result=['sent'=>0,'failed'=>0,'unknown'=>0,'cancelled'=>0,'pending'=>0,'processing'=>0,'queued'=>0,'total'=>0,'attempted'=>0,'retryable'=>0];
        foreach ($rows as $row) {
            $n=(int)$row['n']; $result['total']+=$n;
            $key=$row['state']==='failed' && ($row['error']??null)===self::CANCELLED ? 'cancelled' : $row['state'];
            $result[$key]+=$n;
            $result['retryable']+=(int)($row['retryable']??0);
        }
        $result['queued']=$result['pending']+$result['processing'];
        return $result;
    }

    private static function countRows(int $id): array
    {
        return Db::all("SELECT state,CASE WHEN error='cancelled_by_user' THEN error ELSE NULL END error,COUNT(*) n,
            SUM(CASE WHEN state='failed' AND provider_id IS NULL AND (error IS NULL OR error<>'cancelled_by_user') THEN 1 ELSE 0 END) retryable
            FROM sms_web_recipients WHERE operation_id=? GROUP BY state,CASE WHEN error='cancelled_by_user' THEN error ELSE NULL END",[$id]);
    }

    public static function status(int $uid,int $id): array
    {
        self::ensure();
        $op=Db::one("SELECT id,invalid_count FROM sms_web_operations WHERE id=? AND user_id=?",[$id,$uid]);
        if (!$op) throw new SmsWebBulkError('عملیات ارسال یافت نشد',404);
        $counts=self::counts(self::countRows($id));
        $counts['attempted']=(int)(Db::one("SELECT COALESCE(SUM(attempts),0) n FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=?",[$id])['n']??0);
        $errors=Db::all("SELECT error,COUNT(*) n FROM sms_web_recipients WHERE operation_id=?
            AND state IN ('failed','unknown') AND error IS NOT NULL AND error<>? GROUP BY error ORDER BY n DESC LIMIT 5",[$id,self::CANCELLED]);
        return ['ok'=>true,'operation_id'=>$id,'invalid'=>(int)$op['invalid_count'],'errors'=>$errors]+$counts;
    }

    public static function listing(int $uid): array
    {
        self::ensure();
        $ops=Db::all("SELECT o.id,o.body,o.created_at,o.invalid_count,
            EXISTS(SELECT 1 FROM sms_web_recipients r WHERE r.operation_id=o.id AND r.state IN ('pending','processing')) active
            FROM sms_web_operations o WHERE o.user_id=? ORDER BY active DESC,o.id DESC LIMIT 100",[$uid]);
        if (!$ops) return ['ok'=>true,'items'=>[]];
        $ids=array_column($ops,'id');
        $marks=implode(',',array_fill(0,count($ids),'?'));
        $grouped=[];
        foreach (Db::all("SELECT operation_id,state,CASE WHEN error='cancelled_by_user' THEN error ELSE NULL END error,COUNT(*) n,
            SUM(CASE WHEN state='failed' AND provider_id IS NULL AND (error IS NULL OR error<>'cancelled_by_user') THEN 1 ELSE 0 END) retryable
            FROM sms_web_recipients WHERE operation_id IN ($marks) GROUP BY operation_id,state,CASE WHEN error='cancelled_by_user' THEN error ELSE NULL END",$ids) as $row)
            $grouped[$row['operation_id']][]=$row;
        $attempts=array_column(Db::all("SELECT target_id,COALESCE(SUM(attempts),0) n FROM delivery_queue WHERE channel='sms_web_bulk'
            AND target_id IN ($marks) GROUP BY target_id",$ids),'n','target_id');
        $out=[];
        foreach ($ops as $op) {
            $id=(int)$op['id']; $counts=self::counts($grouped[$id]??[]); $counts['attempted']=(int)($attempts[$id]??0);
            $out[]=['operation_id'=>$id,'body'=>$op['body'],'created_at'=>$op['created_at'],'invalid'=>(int)$op['invalid_count']]+$counts;
        }
        return ['ok'=>true,'items'=>$out];
    }

    public static function detail(int $uid,int $id): array
    {
        $status=self::status($uid,$id);
        $op=Db::one("SELECT body FROM sms_web_operations WHERE id=? AND user_id=?",[$id,$uid]);
        return $status+['body'=>$op['body'],'mobiles'=>array_column(Db::all("SELECT mobile FROM sms_web_recipients WHERE operation_id=? AND state='pending' ORDER BY mobile",[$id]),'mobile')];
    }

    // All mutations share the worker lock, so a pending batch cannot become
    // processing while an edit/cancellation is committing.
    private static function manage(int $uid,int $id,callable $fn): array
    {
        self::ensure();
        $lock=self::CREDIT_LOCK; $userLock='khatyar:smsweb:user:'.$uid;
        if ((int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$lock])['acquired']??0)!==1)
            throw new SmsWebBulkError('یک بسته در حال پردازش است؛ چند ثانیه دیگر تلاش کنید',409);
        $userLocked=false;
        try {
            $userLocked=(int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$userLock])['acquired']??0)===1;
            if (!$userLocked) throw new SmsWebBulkError('عملیات دیگری در حال ثبت است؛ دوباره تلاش کنید',409);
            self::transaction(function() use($uid,$id,$fn){
                $op=Db::one("SELECT * FROM sms_web_operations WHERE id=? AND user_id=? FOR UPDATE",[$id,$uid]);
                if (!$op) throw new SmsWebBulkError('عملیات ارسال یافت نشد',404);
                $fn($op,self::status($uid,$id));
            });
            return self::status($uid,$id);
        } finally {
            if ($userLocked) Db::one('SELECT RELEASE_LOCK(?) released',[$userLock]);
            Db::one('SELECT RELEASE_LOCK(?) released',[$lock]);
        }
    }

    public static function cancel(int $uid,int $id): array
    {
        return self::manage($uid,$id,function($op,$status) use($id){
            if (!$status['pending']) return;
            Db::run("UPDATE sms_web_recipients SET state='failed',error=? WHERE operation_id=? AND state='pending'",[self::CANCELLED,$id]);
            Db::run("UPDATE delivery_queue SET status='cancelled',last_error=?,updated_at=NOW() WHERE channel='sms_web_bulk' AND target_id=? AND status='pending'",[self::CANCELLED,$id]);
        });
    }

    /** Explicit operator retry of definitively failed recipients only.
     * Existing accepted/unknown/cancelled rows and every prior sms_log entry
     * remain intact. The new batches have fresh job IDs and attempt budgets.
     */
    public static function retryFailed(array $user,int $id,array $body): array
    {
        if (!_can_send_sms($user)) throw new SmsWebBulkError('شما اجازه ارسال پیامک ندارید',403);
        $uid=(int)$user['id']; $token=$body['idempotency_key']??null;
        if (!is_string($token) || !preg_match('/^[a-f0-9]{32}$/D',$token))
            throw new SmsWebBulkError('شناسه یکتای درخواست نامعتبر است',400);
        $expected=filter_var($body['expected_attempted']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>0]]);
        if ($expected===false) throw new SmsWebBulkError('نسخه وضعیت عملیات نامعتبر است',400);
        // ':' is deliberately outside the original submit key alphabet.
        $key='retry:'.$token; $requeued=0; $skipped=0; $duplicate=false;
        $status=self::manage($uid,$id,function($op,$status) use($user,$uid,$id,$key,$expected,&$requeued,&$skipped,&$duplicate){
            $old=Db::one("SELECT operation_id FROM sms_web_request_keys WHERE user_id=? AND request_key=?",[$uid,$key]);
            if ($old) {
                if ((int)$old['operation_id']!==$id) throw new SmsWebBulkError('شناسه درخواست برای عملیات دیگری استفاده شده است',409);
                $duplicate=true; return;
            }
            if ($status['queued'] || $status['attempted']!==$expected)
                throw new SmsWebBulkError('وضعیت عملیات تغییر کرده است؛ صف را تازه‌سازی کنید و پس از پایان پردازش دوباره تلاش کنید.',409);
            if (!Sms::isEnabled()) throw new SmsWebBulkError('سرویس پیامک فعال نیست',400);
            $rows=Db::all("SELECT mobile,driver_id FROM sms_web_recipients WHERE operation_id=? AND state='failed'
                AND provider_id IS NULL AND (error IS NULL OR error<>?) ORDER BY mobile",[$id,self::CANCELLED]);
            if (!$rows) throw new SmsWebBulkError('پیامک ناموفق قطعی برای ارسال مجدد وجود ندارد',409);
            // The original driver association is retained. Never turn a driver
            // into a manual recipient when their scope or mobile has changed.
            $ids=array_values(array_unique(array_filter(array_column($rows,'driver_id'))));$allowed=[];
            foreach (array_chunk($ids,500) as $chunk)
                foreach (self::drivers(user_line_ids($user),$chunk) as $row) $allowed[$row['id']]=$row;
            $eligible=[];
            foreach ($rows as $row) {
                $driver=$row['driver_id'];
                if ($driver && (!isset($allowed[$driver]) || self::normalise($allowed[$driver]['mobile'])!==$row['mobile'])) {
                    $skipped++;continue;
                }
                $eligible[]=$row['mobile'];
            }
            $requeued=count($eligible);
            if (!$requeued) throw new SmsWebBulkError('هیچ گیرنده ناموفق دارای شماره و دسترسی معتبر برای ارسال مجدد وجود ندارد',409);
            if (!self::quota($uid,$requeued,true)) throw new SmsWebBulkError('سهمیه روزانه پیامک برای ارسال مجدد کافی نیست',400);
            self::checkCredit([['message'=>$op['body'],'count'=>$requeued]],true);
            $lastRecipient=(int)(Db::one("SELECT COALESCE(MAX(batch_no),-1) n FROM sms_web_recipients WHERE operation_id=?",[$id])['n']??-1);
            $lastJob=(int)(Db::one("SELECT COALESCE(MAX(CAST(to_value AS UNSIGNED)),-1) n FROM delivery_queue
                WHERE channel='sms_web_bulk' AND target_id=?",[$id])['n']??-1);
            $first=max($lastRecipient,$lastJob)+1;
            foreach (array_chunk($eligible,self::BATCH) as $offset=>$mobiles) {
                $batch=$first+$offset;$marks=implode(',',array_fill(0,count($mobiles),'?'));
                $n=Db::exec("UPDATE sms_web_recipients SET batch_no=?,state='pending',error=NULL
                    WHERE operation_id=? AND state='failed' AND provider_id IS NULL AND (error IS NULL OR error<>?) AND mobile IN ($marks)",
                    array_merge([$batch,$id,self::CANCELLED],$mobiles));
                if ($n!==count($mobiles)) throw new RuntimeException('Web SMS retry recipient claim lost');
                Db::run("INSERT INTO delivery_queue(channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at)
                    VALUES('sms_web_bulk','sms_web_operation',?,?,?,'pending',0,3,NOW())",[$id,(string)$batch,'Web SMS retry']);
            }
            Db::run("INSERT INTO sms_web_request_keys(user_id,request_key,operation_id) VALUES(?,?,?)",[$uid,$key,$id]);
        });
        return $status+['requeued'=>$requeued,'skipped_recipients'=>$skipped,'duplicate'=>$duplicate];
    }

    public static function edit(int $uid,int $id,array $body): array
    {
        $message=is_string($body['message']??null)?trim($body['message']):'';
        if ($message==='' || !mb_check_encoding($message,'UTF-8') || strlen($message)>65535)
            throw new SmsWebBulkError('متن پیامک خالی یا نامعتبر است',400);
        if (!is_array($body['mobiles']??null)) throw new SmsWebBulkError('فهرست شماره‌ها نامعتبر است',400);
        $mobiles=[];
        foreach ($body['mobiles'] as $value) {
            $mobile=self::normalise($value);
            if ($mobile===null) throw new SmsWebBulkError('شماره موبایل نامعتبر در فهرست وجود دارد',400);
            $mobiles[$mobile]=$mobile;
        }
        if (!$mobiles) throw new SmsWebBulkError('حداقل یک شماره معتبر لازم است',400);
        ksort($mobiles,SORT_STRING);
        return self::manage($uid,$id,function($op,$status) use($uid,$id,$message,$mobiles){
            if (!$status['pending'] || $status['pending']!==$status['total'] || $status['attempted'])
                throw new SmsWebBulkError('ویرایش فقط پیش از شروع اولین بسته مجاز است؛ می‌توانید باقیمانده را لغو کنید',409);
            if (count($mobiles)>$status['total'] && !self::quota($uid,count($mobiles)-$status['total'],true))
                throw new SmsWebBulkError('سهمیه روزانه پیامک کافی نیست',400);
            $existing=array_column(Db::all("SELECT mobile,driver_id FROM sms_web_recipients WHERE operation_id=?",[$id]),'driver_id','mobile');
            $fingerprint=hash('sha256',json_encode([$message,array_values($mobiles)],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
            if (Db::one("SELECT o.id FROM sms_web_operations o WHERE o.user_id=? AND o.id<>? AND o.fingerprint=?
                AND EXISTS(SELECT 1 FROM sms_web_recipients r WHERE r.operation_id=o.id AND (r.state IN ('pending','processing') OR (o.created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE) AND r.state='sent'))) LIMIT 1",[$uid,$id,$fingerprint]))
                throw new SmsWebBulkError('عملیات مشابه قبلاً ثبت شده است',409);
            // Replace its reservation, not add the old and the edited cost.
            self::checkCredit([['message'=>$message,'count'=>count($mobiles)]],true,$id);
            Db::run("UPDATE sms_web_operations SET body=?,fingerprint=?,invalid_count=0 WHERE id=?",[$message,$fingerprint,$id]);
            Db::run("DELETE FROM sms_web_recipients WHERE operation_id=?",[$id]);
            Db::run("DELETE FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=? AND status='pending'",[$id]);
            foreach (array_chunk(array_values($mobiles),self::BATCH) as $batch=>$items) {
                $args=[];
                foreach ($items as $mobile) foreach ([$id,$batch,$mobile,$existing[$mobile]??null] as $value) $args[]=$value;
                Db::run('INSERT INTO sms_web_recipients(operation_id,batch_no,mobile,driver_id) VALUES '.implode(',',array_fill(0,count($items),'(?,?,?,?)')),$args);
                Db::run("INSERT INTO delivery_queue(channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at)
                    VALUES('sms_web_bulk','sms_web_operation',?,?,?,'pending',0,3,NOW())",[$id,(string)$batch,'Web SMS']);
            }
        });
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
        return self::creditLock(function() use($uid,$key,$fingerprint,$recipients,$message,$invalid) {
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
                AND EXISTS(SELECT 1 FROM sms_web_recipients c WHERE c.operation_id=o.id AND (c.error IS NULL OR c.error<>'cancelled_by_user'))
                AND (o.created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE) OR EXISTS
                    (SELECT 1 FROM sms_web_recipients r WHERE r.operation_id=o.id AND r.state IN ('pending','processing')))
                ORDER BY o.id DESC LIMIT 1",[$uid,$fingerprint]);
            if ($old) {
                Db::run("INSERT INTO sms_web_request_keys(user_id,request_key,operation_id) VALUES(?,?,?)",[$uid,$key,(int)$old['id']]);
                return self::status($uid,(int)$old['id'])+['duplicate'=>true];
            }
            if (!self::quota($uid,count($recipients),true))
                throw new SmsWebBulkError('سهمیه روزانه پیامک برای تمام گیرندگان کافی نیست',400);
            // No new operation, request-key, recipient or queue record exists
            // before the definitive server-side credit decision.
            self::checkCredit([['message'=>$message,'count'=>count($recipients)]],true);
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
        });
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
                [$other?'cancelled':'sent',$other?($abortReason ?? "sent=$accepted failed=".($other-$unknown)." unknown=$unknown"):null,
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
                $id=$response['ids'][$i]??null;
                $s=$id!==null?'sent':($response['recipient_states'][$i]??'unknown');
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

    public static function processOne(?int $operationId=null): array
    {
        self::ensure();
        $lock=self::CREDIT_LOCK;
        if ((int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$lock])['acquired']??0)!==1)
            return ['ok'=>true,'skipped'=>'already_running','retry_after_ms'=>self::PACE_MS];
        try {
            $job=Db::one("SELECT * FROM delivery_queue WHERE channel='sms_web_bulk' AND status='processing'
                AND updated_at<DATE_SUB(NOW(),INTERVAL 5 MINUTE)".($operationId!==null?' AND target_id=?':'')." ORDER BY id LIMIT 1",$operationId!==null?[$operationId]:[]);
            if ($job) {
                self::ensure();
                $op=Db::one("SELECT * FROM sms_web_operations WHERE id=?",[(int)$job['target_id']]);
                self::finish($job,$op,self::outcomes(self::batchRows($job),['state'=>'unknown','error'=>'اجرای قبلی بدون پاسخ قطعی متوقف شد']));
                return ['ok'=>true,'recovered_unknown'=>1,'retry_after_ms'=>self::PACE_MS];
            }
            // Allow one batch per cron invocation and at least five seconds
            // between web batches, even if admin and cron triggers overlap.
            if (Db::one("SELECT id FROM delivery_queue WHERE channel='sms_web_bulk'
                AND ((status='processing' AND (updated_at IS NULL OR updated_at>=DATE_SUB(NOW(),INTERVAL 5 MINUTE))) OR (attempts>0 AND updated_at>=DATE_SUB(NOW(),INTERVAL 5 SECOND))) LIMIT 1"))
                return ['ok'=>true,'skipped'=>'rate_limit','retry_after_ms'=>self::PACE_MS];
            $job=Db::one("SELECT * FROM delivery_queue WHERE channel='sms_web_bulk' AND status='pending'
                AND attempts<max_attempts AND next_attempt_at<=NOW()".($operationId!==null?' AND target_id=?':'')." ORDER BY id LIMIT 1",$operationId!==null?[$operationId]:[]);
            if (!$job) return ['ok'=>true,'processed'=>0,'retry_after_ms'=>10000];
            self::ensure();
            $op=Db::one("SELECT * FROM sms_web_operations WHERE id=?",[(int)$job['target_id']]);
            if (!$op) throw new RuntimeException('Missing web SMS operation');
            $claimed=self::transaction(function() use($job) {
                if (Db::exec("UPDATE delivery_queue SET status='processing',attempts=attempts+1,updated_at=NOW()
                    WHERE id=? AND status='pending'",[(int)$job['id']])!==1) return false;
                $recipients=Db::exec("UPDATE sms_web_recipients SET state='processing' WHERE operation_id=? AND batch_no=? AND state='pending'",
                    [(int)$job['target_id'],(int)$job['to_value']]);
                if ($recipients<1) {
                    Db::run("UPDATE delivery_queue SET status='cancelled',last_error='sms_web_batch_already_claimed_or_finished',updated_at=NOW()
                        WHERE id=? AND status='processing'",[(int)$job['id']]);
                    return false;
                }
                return true;
            });
            if (!$claimed) return ['ok'=>true,'skipped'=>'claim_lost','retry_after_ms'=>self::PACE_MS];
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
                // Check all outstanding recipients in this campaign, not merely this chunk.
                $remaining=(int)(Db::one("SELECT COUNT(*) n FROM sms_web_recipients WHERE operation_id=?
                    AND state IN ('pending','processing')",[(int)$op['id']])['n']??count($valid));
                try {
                    self::checkCredit([['message'=>$op['body'],'count'=>$remaining]],false);
                } catch (SmsWebBulkError $e) {
                    $abortReason=$e->getMessage();
                    $response=['state'=>'failed','error'=>$abortReason];
                }
                if ($abortReason===null) {
                    $response=Sms::sendWebBatch(array_column($valid,'mobile'),$op['body']);
                    if (!empty($response['credit_rejected']) || ($response['code']??null)===14) $abortReason=$response['error'];
                }
            }
            if (($response['state']??'')==='rate_limited' && !$blocked && (int)$job['attempts']+1<(int)$job['max_attempts']) {
                // Only a documented explicit rejection is safe to retry.
                self::defer($job);
                return ['ok'=>true,'deferred'=>1,'retry_after_ms'=>10000];
            }
            if (($response['state']??'')==='rate_limited') $response['state']='failed';
            $results=array_merge($blocked,self::outcomes($valid,$response));
            self::finish($job,$op,$results,$abortReason);
            $sent=array_column(array_filter($results,static fn($r)=>$r['state']==='sent'),'mobile');
            $result=['ok'=>true,'processed'=>count($results),'sent'=>count($sent),'retry_after_ms'=>self::PACE_MS,
                'credit_rejected'=>!empty($response['credit_rejected']) || ($response['code']??null)===14];
        } finally { Db::one('SELECT RELEASE_LOCK(?) released',[$lock]); }
        // The authoritative SMS outcome is committed already. Do not hold the
        // SMS credit/dispatch lock during optional messenger network calls.
        Sms::mirrorWebBatch($sent,$op['body']);
        return $result;
    }
}
