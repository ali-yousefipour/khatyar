<?php
// کتابخانهٔ ارسال پیامک از طریق وب‌سرویس نگین (سرویس AlmasSms — نمونه: https://sms.3300.ir/almassms.asmx)
// مبتنی بر WSDL واقعی: namespace = http://www.neginalmas.ir/
// تنظیمات از جدول app_settings خوانده می‌شود (sms_*).

class Sms
{
    const DEFAULT_WSDL = 'https://sms.3300.ir/almassms.asmx?WSDL';
    const LIVE_ENDPOINT = 'https://sms.3300.ir/almassms.asmx';
    const LOCAL_WSDL = __DIR__ . '/almassms.wsdl';
    const CREDIT_REJECTED = 14; // Negin SOAP SendSms; REST status 2 is NOT SOAP credit.
    const CREDIT_ERROR = 'اعتبار پنل پیامک هنگام ارسال کافی نبود؛ پس از شارژ فقط پیامک‌های قطعاً ناموفق را دوباره ارسال کنید.';

    private static function cfg($key, $default = null)
    {
        $r = Db::one("SELECT value FROM app_settings WHERE `key`=?", [$key]);
        if (!$r) return $default;
        $v = json_decode($r['value'], true);
        return ($v === null || $v === '') ? $default : $v;
    }

    public static function isEnabled()
    {
        return !empty(self::cfg('sms_enabled', false))
            && self::cfg('sms_username') && self::cfg('sms_password');
    }

    // گزینه‌های پایه برای SoapClient (SSL آسان‌گیر + User-Agent برای جلوگیری از صفحهٔ HTML)
    private static function baseOptions()
    {
        $ctx = stream_context_create([
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true,
            ],
            'http' => [
                'user_agent' => 'Mozilla/5.0 (compatible; TaxiSystem-SMS/1.0)',
                'header' => "Accept: text/xml, application/xml\r\n",
                'timeout' => 25,
            ],
        ]);
        return [
            'connection_timeout' => 25,
            'cache_wsdl' => WSDL_CACHE_NONE,
            'trace' => 1,
            'exceptions' => true,
            'encoding' => 'UTF-8',
            'soap_version' => SOAP_1_1,
            'stream_context' => $ctx,
        ];
    }

    private static $requestClients=[];

    private static function client()
    {
        if (!class_exists('SoapClient')) {
            throw new \Exception('افزونهٔ SOAP در سرور فعال نیست (php-soap).');
        }
        $wsdl = self::cfg('sms_wsdl', self::DEFAULT_WSDL);
        if (isset(self::$requestClients[$wsdl])) return self::$requestClients[$wsdl];
        $opts = self::baseOptions();

        // تلاش اول: WSDL تنظیم‌شده/پیش‌فرض (آنلاین)
        try {
            return self::$requestClients[$wsdl]=new \SoapClient($wsdl, $opts);
        } catch (\Throwable $e) {
            $online_err = $e->getMessage();
        }
        // تلاش دوم: فایل WSDL محلی (همراهِ نرم‌افزار) با آدرس زندهٔ سرویس
        // این حالت زمانی به کار می‌آید که سرور WSDL را برنگرداند یا گواهی SSL مشکل داشته باشد.
        if (is_file(self::LOCAL_WSDL)) {
            try {
                $opts['location'] = self::LIVE_ENDPOINT;
                return self::$requestClients[$wsdl]=new \SoapClient(self::LOCAL_WSDL, $opts);
            } catch (\Throwable $e2) {
                throw new \Exception('اتصال به وب‌سرویس پیامک ناموفق بود: ' . ($online_err ?? $e2->getMessage()));
            }
        }
        throw new \Exception('بارگذاری WSDL ناموفق بود: ' . ($online_err ?? 'نامشخص'));
    }

    private static function user() { return (string)self::cfg('sms_username'); }
    private static function pass() { return (string)self::cfg('sms_password'); }
    private static function ensureInboundCampaigns(): void
    {
        Db::run("CREATE TABLE IF NOT EXISTS sms_inbound_campaigns (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, created_by INT NOT NULL, kind ENUM('survey','contest') NOT NULL, keyword VARCHAR(12) NOT NULL, title VARCHAR(180) NOT NULL, question VARCHAR(500) NOT NULL, options_json TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, active TINYINT(1) NOT NULL DEFAULT 1, UNIQUE KEY uq_sms_campaign_keyword(keyword), KEY idx_sms_campaign_active(active,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        Db::run("CREATE TABLE IF NOT EXISTS sms_inbound_responses (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, campaign_id BIGINT UNSIGNED NOT NULL, provider_message_id BIGINT UNSIGNED NOT NULL, mobile VARCHAR(20) NOT NULL, driver_id INT NULL, answer VARCHAR(500) NOT NULL, received_at DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY uq_sms_inbound_provider(provider_message_id), UNIQUE KEY uq_sms_response_campaign_mobile(campaign_id,mobile), KEY idx_sms_response_campaign(campaign_id,answer), KEY idx_sms_response_driver(driver_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }
    public static function createInboundCampaign(array $user,array $b): array
    {
        self::ensureInboundCampaigns(); $kind=($b['kind']??'')==='contest'?'contest':'survey';
        $key=strtoupper(preg_replace('/[^A-Z0-9]/i','',(string)($b['keyword']??''))); $title=trim((string)($b['title']??''));$question=trim((string)($b['question']??''));$options=array_values(array_filter(array_map('trim',(array)($b['options']??[]))));
        if(strlen($key)<2||strlen($key)>12||!$title||!$question||count($options)<2||count($options)>8)throw new \InvalidArgumentException('عنوان، سؤال، کلید ۲ تا ۱۲ حرفی و ۲ تا ۸ گزینه لازم است');
        Db::run('INSERT INTO sms_inbound_campaigns(created_by,kind,keyword,title,question,options_json) VALUES(?,?,?,?,?,?)',[(int)$user['id'],$kind,$key,$title,$question,json_encode($options,JSON_UNESCAPED_UNICODE)]);
        $id=(int)Db::lastInsertId();
        return ['id'=>$id,'kind'=>$kind,'keyword'=>$key,'title'=>$title,'question'=>$question,'options'=>$options,'message'=>($kind==='survey'?'نظرسنجی':'مسابقه').': '.$title.' '.$question.' پاسخ را به صورت '.$key.' شماره گزینه ارسال کنید: '.implode(' | ',array_map(fn($i,$v)=>($i+1).') '.$v,array_keys($options),$options))];
    }
    public static function inboundCampaigns(): array
    {
        self::ensureInboundCampaigns();$rows=Db::all("SELECT c.id,c.kind,c.keyword,c.title,c.question,c.options_json,c.created_at,COUNT(r.id) response_count FROM sms_inbound_campaigns c LEFT JOIN sms_inbound_responses r ON r.campaign_id=c.id GROUP BY c.id ORDER BY c.id DESC LIMIT 100");foreach($rows as &$r){$r['options']=json_decode($r['options_json'],true)?:[];$r['answer_counts']=Db::all('SELECT answer,COUNT(*) votes FROM sms_inbound_responses WHERE campaign_id=? GROUP BY answer ORDER BY answer',[(int)$r['id']]);}return $rows;
    }
    public static function inboundCampaignResponses(): array
    {
        self::ensureInboundCampaigns();
        return Db::all("SELECT c.kind,c.title,c.keyword,r.mobile,r.driver_id,r.answer,r.received_at,TRIM(CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,''))) driver_name FROM sms_inbound_responses r JOIN sms_inbound_campaigns c ON c.id=r.campaign_id LEFT JOIN drivers d ON d.id=r.driver_id ORDER BY r.received_at DESC,r.id DESC LIMIT 50000");
    }
    public static function receiveInbox(int $afterId=0, int $count=100, ?string $startDate=null): array
    {
        if (!self::isEnabled()) throw new \RuntimeException('سرویس پیامک فعال یا تنظیم نشده است');
        $count=max(1,min(100,$count));
        $url='https://sms.3300.ir/api/wsNextInboxes.ashx';
        if(!$startDate||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$startDate))$startDate=date('Y-m-d',strtotime('-30 days'));
        $ctx=stream_context_create(['http'=>['method'=>'POST','timeout'=>20,'ignore_errors'=>true,'header'=>"Accept: application/json\r\nContent-Type: application/x-www-form-urlencoded\r\n",'content'=>http_build_query(['id'=>max(0,$afterId),'count'=>$count,'startDate'=>$startDate,'username'=>self::user(),'password'=>self::pass()])]]);
        $raw=@file_get_contents($url,false,$ctx); if(!is_string($raw)) throw new \RuntimeException('دریافت صندوق پیامک از نگین ناموفق بود');
        $json=json_decode($raw,true); if(!is_array($json)||!isset($json['data'])) throw new \RuntimeException('پاسخ صندوق پیامک نامعتبر است');
        if((int)($json['status']??0)>=0) throw new \RuntimeException((string)($json['msg']??'خطای وب‌سرویس نگین'));
        try { self::ensureInboundCampaigns(); } catch(\Throwable $e) {}
        $messages=(array)$json['data'];$phoneKeys=[];foreach($messages as $m){$mobile=preg_replace('/\D+/','',(string)($m['mobile']??''));if($mobile!=='')$phoneKeys[substr($mobile,-10)]=true;}
        $driversByPhone=[];if($phoneKeys){$keys=array_keys($phoneKeys);$marks=implode(',',array_fill(0,count($keys),'?'));$drivers=Db::all("SELECT id,first_name,last_name,mobile FROM drivers WHERE RIGHT(REPLACE(REPLACE(REPLACE(REPLACE(mobile,'+',''),' ',''),'-',''),'.',''),10) IN ($marks)",$keys);foreach($drivers as $d){$key=substr(preg_replace('/\D+/','',(string)($d['mobile']??'')),-10);if($key!=='')$driversByPhone[$key]=$d;}}
        $out=[]; foreach($messages as $m){$mobile=preg_replace('/\D+/','',(string)($m['mobile']??''));$driver=$mobile?($driversByPhone[substr($mobile,-10)]??null):null;$message=trim((string)($m['message']??''));$campaign=null;$answer=null;$campaignKey=null;
            try { if(preg_match('/^([A-Z0-9]{2,12})\s+(.+)$/iu',$message,$match)){ $campaignKey=strtoupper($match[1]);$campaign=Db::one('SELECT id,options_json FROM sms_inbound_campaigns WHERE keyword=? AND active=1 LIMIT 1',[$campaignKey]);if($campaign){$answer=trim($match[2]);$opts=json_decode($campaign['options_json'],true)?:[];$valid=preg_match('/^[1-8]$/',$answer)?((int)$answer<=count($opts)):in_array($answer,$opts,true);if(!$valid)$answer=null;if($answer!==null)Db::run('INSERT IGNORE INTO sms_inbound_responses(campaign_id,provider_message_id,mobile,driver_id,answer,received_at) VALUES(?,?,?,?,?,?)',[(int)$campaign['id'],(int)($m['id']??0),$mobile,$driver?(int)$driver['id']:null,$answer,$m['date']??null]);}}}catch(\Throwable $e){}
            $out[]=$m+['driver_id'=>$driver?(int)$driver['id']:null,'driver_name'=>$driver?trim(($driver['first_name']??'').' '.($driver['last_name']??'')):null,'campaign_keyword'=>$campaignKey,'campaign_answer'=>$answer];} return ['items'=>$out];
    }
    public static function receiveInboxForExport(?string $startDate=null): array
    {
        if(!$startDate||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$startDate))$startDate=date('Y-m-d',strtotime('-30 days'));
        $rows=[];$cursor=0;$seen=[];
        for($page=0;$page<100;$page++){
            $batch=self::receiveInbox($cursor,100,$startDate)['items']??[];
            foreach($batch as $row){$id=(string)($row['id']??'');if($id!==''&&!isset($seen[$id])){$seen[$id]=true;$rows[]=$row;}}
            if(count($batch)<100)break;
            $next=max(array_map(static fn($row)=>(int)($row['id']??0),$batch));
            if($next<=$cursor)break;
            $cursor=$next;
        }
        return $rows;
    }
    private static function line() { $l = self::cfg('sms_line', ''); return ($l === '' || $l === null) ? null : $l; }

    /**
     * ارسال یک متن به یک یا چند شماره.
     * بر اساس WSDL: SendSms(pUsername,pPassword,messages[],mobiles[]) → SendSmsResult(long) + pMessageIds(long[])
     * نتیجهٔ منفی = موفق، مقدار کوچک مثبت = کد خطا.
     * @return array ['ok'=>bool, 'id'=>?string, 'ids'=>array, 'error'=>?string]
     */
    public static function send($mobiles, $message, $kind = null, $sentBy = null, bool $creditGuarded = false)
    {
        $mobiles = is_array($mobiles) ? array_values(array_filter(array_map('trim', $mobiles))) : [trim($mobiles)];
        if (!$mobiles) return ['ok' => false, 'error' => 'شماره‌ای برای ارسال وجود ندارد'];
        if (trim((string)$message) === '') return ['ok' => false, 'error' => 'متن پیامک خالی است'];
        if (!self::isEnabled()) return ['ok' => false, 'error' => 'سرویس پیامک فعال یا تنظیم نشده است'];
        // بررسی محدودیت روزانهٔ ارسال پیامک کاربر
        if ($sentBy) {
            $limitR = \Db::one("SELECT value FROM app_settings WHERE `key`='sms_daily_limit'");
            $limit = $limitR ? (int)json_decode($limitR['value'], true) : 0;
            if ($limit > 0) {
                $sentToday = (int)(\Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=? AND DATE(created_at)=CURDATE()", [$sentBy])['n'] ?? 0);
                if ($sentToday >= $limit) return ['ok' => false, 'error' => "سقف ارسال روزانه ({$limit} پیامک) برای شما تمام شده است."];
            }
            // محدودیت اختصاصی کاربر
            $userLimitR = \Db::one("SELECT value FROM app_settings WHERE `key`=?", ["sms_limit_user_{$sentBy}"]);
            if ($userLimitR) {
                $userLimit = (int)json_decode($userLimitR['value'], true);
                if ($userLimit > 0) {
                    $sentToday = (int)(\Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=? AND DATE(created_at)=CURDATE()", [$sentBy])['n'] ?? 0);
                    if ($sentToday >= $userLimit) return ['ok' => false, 'error' => "سقف ارسال روزانهٔ شما ({$userLimit} پیامک) تمام شده است."];
                }
            }
        }

        $ok = false; $ids = []; $firstId = null; $err = null; $result = -999; $creditFailure = null;
        try {
            $client = self::client();
            // متد اصلی و غیرمنسوخِ WSDL: SendSms(pUsername,pPassword,messages[],mobiles[])
            $resp = $client->SendSms([
                'pUsername' => self::user(), 'pPassword' => self::pass(),
                'messages' => [$message], 'mobiles' => $mobiles,
            ]);
            $result = isset($resp->SendSmsResult) ? (float)$resp->SendSmsResult : -999;
            $creditFailure = self::creditRejection($resp, count($mobiles));
            $ids = self::longArray($resp->pMessageIds ?? null);
            // تفسیر نتیجه: شناسه‌ها = موفق، نتیجهٔ منفی = موفق، مقدار کوچک مثبت = کد خطا
            if ($creditFailure !== null) {
                // A code can occur alongside default/error entries in pMessageIds.
                // Never report those entries as successful message IDs.
                $ids = $creditFailure['ids'] ?? [];
                $err = $creditFailure['error'];
            } elseif (!empty($ids)) { $ok = true; $firstId = (string)$ids[0]; }
            elseif ($result < 0) { $ok = true; $firstId = (string)$result; }
            else { $ok = false; $err = self::errorText((int)$result); }
        } catch (\Throwable $e) {
            $ok = false; $err = $e->getMessage();
        }

        $creditRejected = $creditFailure !== null;
        $acceptedMobiles = $ok ? $mobiles : [];
        if ($creditRejected) {
            foreach ($mobiles as $i => $m) if (($ids[$i] ?? null) !== null) $acceptedMobiles[] = $m;
            $firstId = array_values(array_filter($ids, static fn($id)=>$id!==null))[0] ?? null;
        }
        // ثبت در لاگ: برای هر شماره یک ردیف، با شناسهٔ متناظر در صورت وجود
        try {
            foreach ($mobiles as $i => $m) {
                $mid = $creditRejected ? ($ids[$i] ?? null) : ($ids[$i] ?? $firstId);
                $recipientOk = $creditRejected ? $mid !== null : $ok;
                Db::run("INSERT INTO sms_log(to_mobile,body,kind,status,message_id,sent_by) VALUES(?,?,?,?,?,?)",
                    [$m, $kind === 'login_otp' ? '[OTP REDACTED]' : $message, $kind, $recipientOk ? 'ok' : 'error', $mid !== null ? (string)$mid : null, $sentBy]);
            }
        } catch (\Throwable $e) {}

        // Mirror every SMS text to enabled messenger bots for connected users/drivers by mobile number.
        // This keeps Bale in sync with all previous SMS workflows without editing every route.
        try {
            $item = in_array((string)$kind, ['birthday'], true) ? 'birthday' :
                (preg_match('/notice|warning/i', (string)$kind) ? 'warnings' :
                (preg_match('/bill|debt/i', (string)$kind) ? 'bills' : 'messages'));
            if ($acceptedMobiles && $kind !== 'login_otp' && class_exists('MessengerHub')) MessengerHub::sendToMobiles($acceptedMobiles, $message, $item, 'sms', null);
            elseif ($acceptedMobiles && $kind !== 'login_otp' && class_exists('BaleBot')) BaleBot::sendToMobiles($acceptedMobiles, $message, $item, 'sms', null);
            if (!$ok && $kind !== 'login_otp' && !$creditRejected && class_exists('DeliveryQueue')) {
                $payload=['kind'=>$kind,'sent_by'=>$sentBy];
                if ($creditGuarded) $payload['credit_guarded']=true;
                foreach ($mobiles as $m) DeliveryQueue::enqueue('sms', $m, '', $message, $payload, 'sms', null);
            }
        } catch (\Throwable $e) {}

        $out=['ok' => $ok, 'id' => $firstId, 'ids' => $ids, 'error' => $ok ? null : ($err ?: 'ارسال ناموفق')];
        if ($creditGuarded || $creditRejected) $out['credit_rejected']=$creditRejected;
        if ($creditRejected) {
            $out['error_code']='sms_insufficient_credit';
            $out['provider_code']=self::CREDIT_REJECTED;
            $out['sent']=count($acceptedMobiles);
            $out['unknown']=count(array_filter($creditFailure['recipient_states'] ?? [],static fn($state)=>$state==='unknown'));
            if ($out['sent'] || $out['unknown']) $out['error'].=' (پذیرفته‌شده: '.$out['sent'].'، وضعیت نامشخص: '.$out['unknown'].')';
        }
        return $out;
    }

    /**
     * Web bulk transport only. No automatic retry or legacy logging: the durable
     * worker owns each recipient and records the outcome atomically.
     */
    public static function sendWebBatch(array $mobiles, string $message): array
    {
        if (!$mobiles || count($mobiles) > 50) throw new InvalidArgumentException('Invalid SMS provider batch');
        try {
            $client = self::client();
            $user = self::user(); $pass = self::pass();
        } catch (Throwable $e) {
            return ['state'=>'failed','error'=>'اتصال اولیه به سرویس پیامک ناموفق بود'];
        }
        try {
            $resp = $client->SendSms([
                'pUsername'=>$user, 'pPassword'=>$pass,
                'messages'=>[$message], 'mobiles'=>$mobiles,
            ]);
            return self::webBatchResult($resp, count($mobiles));
        } catch (Throwable $e) {
            // The provider might have accepted the request before the connection failed.
            return ['state'=>'unknown','error'=>'پاسخ قطعی وب‌سرویس دریافت نشد؛ ارسال مجدد خودکار انجام نمی‌شود'];
        }
    }

    /**
     * Negin SOAP reports credit exhaustion as result 14 or as an error entry
     * in the per-recipient message IDs. IDs below 1000 are provider error
     * codes, not accepted SMS IDs (SOAP docs). Keep confirmed accepted IDs
     * when a response contains both success and rejection; never retry an
     * uncorrelated or ambiguous recipient automatically.
     */
    public static function creditRejection($resp, int $count): ?array
    {
        $raw = $resp->SendSmsResult ?? null;
        $ids = self::longArray($resp->pMessageIds ?? null);
        $isCredit = static fn($v)=>is_numeric($v) && (float)$v=== (float)self::CREDIT_REJECTED;
        $global = $isCredit($raw);
        if (!$global && !array_filter($ids,$isCredit)) return null;

        $response=['state'=>'failed','code'=>self::CREDIT_REJECTED,'credit_rejected'=>true,'error'=>self::CREDIT_ERROR];
        $validId=static fn($id)=>is_numeric($id) && is_finite((float)$id) && (float)$id>=1000 && floor((float)$id)===(float)$id;
        if (count($ids)===$count && $count>0) {
            $states=[]; $accepted=[];
            foreach ($ids as $id) {
                $valid=$validId($id);
                $accepted[]=$valid?(string)$id:null;
                $states[]=$valid?'sent':(($isCredit($id)||$global)?'failed':'unknown');
            }
            $response['state']='individual';
            $response['ids']=$accepted;
            $response['recipient_states']=$states;
        } elseif (!$global || array_filter($ids,$validId)) {
            // A partial/misaligned ID array cannot identify which recipient succeeded.
            $response['state']='unknown';
            $response['recipient_states']=array_fill(0,$count,'unknown');
        }
        return $response;
    }

    public static function webBatchResult($resp, int $count): array
    {
        $creditFailure=self::creditRejection($resp,$count);
        if ($creditFailure!==null) return $creditFailure;
        $raw = $resp->SendSmsResult ?? null;
        $ids = self::longArray($resp->pMessageIds ?? null);
        if (count($ids) === $count && $count > 0) {
            $ids = array_map(static function($id) {
                return is_numeric($id) && (float)$id != 0 ? (string)$id : null;
            }, $ids);
            return ['state'=>'individual','ids'=>$ids,'error'=>'وضعیت برخی شماره‌ها قطعی نیست'];
        }
        if ($ids) return ['state'=>'unknown','error'=>'تعداد شناسه‌های دریافتی با گیرندگان مطابق نیست'];
        if (!is_numeric($raw)) return ['state'=>'unknown','error'=>'پاسخ وب‌سرویس ناقص است'];
        // Existing Negin integration documents negative SendSmsResult as acceptance.
        if ((float)$raw < 0) return ['state'=>'sent','id'=>(string)$raw];
        if ((int)$raw === 409) return ['state'=>'rate_limited','error'=>self::errorText(409)];
        // Explicit rejection codes only. Internal/unknown results are ambiguous.
        if (in_array((int)$raw,[1,2,3,4,6,13,14,16,17,18,19,22,24,25,27,101,106,107],true))
            return ['state'=>'failed','code'=>(int)$raw,'error'=>self::errorText((int)$raw)];
        return ['state'=>'unknown','error'=>'نتیجه قطعی وب‌سرویس مشخص نیست'];
    }

    public static function mirrorWebBatch(array $mobiles, string $message): void
    {
        if (!$mobiles) return;
        try {
            if (class_exists('MessengerHub')) MessengerHub::sendToMobiles($mobiles,$message,'messages','sms',null);
            elseif (class_exists('BaleBot')) BaleBot::sendToMobiles($mobiles,$message,'messages','sms',null);
        } catch (Throwable $e) { error_log('web_sms_mirror_failed'); }
    }

    /**
     * دریافت وضعیت تحویل پیامک‌ها بر اساس شناسه‌ها.
     * GetMessageStatus(pUsername,pPassword,pMessageIds[]) → GetMessageStatusResult(long) + pStatuses(int[]) + pMsgIds(long[])
     * @return array  ['<messageId>'=>statusCode, ...]  یا  ['ok'=>false,'error'=>..]
     */
    public static function messageStatus($messageIds)
    {
        $ids = array_values(array_filter(array_map('strval', (array)$messageIds), fn($x) => $x !== '' && is_numeric($x)));
        if (!$ids) return [];
        if (!self::isEnabled()) return ['ok' => false, 'error' => 'سرویس پیامک فعال نیست'];
        try {
            $client = self::client();
            $resp = $client->GetMessageStatus([
                'pUsername' => self::user(), 'pPassword' => self::pass(),
                'pMessageIds' => array_map('floatval', $ids),
            ]);
            $statuses = self::intArray($resp->pStatuses ?? null);
            $msgIds   = self::longArray($resp->pMsgIds ?? null);
            $out = [];
            if ($msgIds && $statuses && count($msgIds) === count($statuses)) {
                foreach ($msgIds as $i => $mid) $out[(string)$mid] = (int)$statuses[$i];
            } elseif ($statuses && count($statuses) === count($ids)) {
                foreach ($ids as $i => $mid) $out[(string)$mid] = (int)$statuses[$i];
            }
            return $out;
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * اعتبار باقی‌مانده (ریال).
     * GetCredit(pUsername,pPassword) → GetCreditResult(long) + pCredit(long)
     */
    public static function credit(bool $authoritativeOnly = false, bool $observeAlert = true)
    {
        if (!self::isEnabled()) return ['ok' => false, 'status' => 'disabled', 'error' => 'سرویس پیامک فعال نیست'];
        $sampleAt=microtime(true);
        try {
            $username=self::user(); $client = self::client();
            $resp = $client->GetCredit(['pUsername' => $username, 'pPassword' => self::pass()]);
            $authoritative=self::authoritativeCreditResponse($resp);
            if ($observeAlert) SmsCreditAlert::observe($authoritative,$sampleAt,hash('sha256',$username));
            if ($authoritativeOnly) return $authoritative;
            // Preserve the legacy credit contract for installed clients and dispatch.
            $credit = isset($resp->pCredit) ? (float)$resp->pCredit : null;
            if ($credit === null && isset($resp->GetCreditResult)) $credit = (float)$resp->GetCreditResult;
            return ['ok' => true, 'credit' => $credit];
        } catch (\Throwable $e) {
            if ($observeAlert && isset($username)) SmsCreditAlert::observe(['ok'=>false],$sampleAt,hash('sha256',$username));
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /** The WSDL exposes pCredit separately from the operation's result code. */
    public static function authoritativeCreditResponse($resp): array
    {
        $amount = $resp->pCredit ?? null;
        $code = $resp->GetCreditResult ?? null;
        if (!is_numeric($amount) || !is_finite((float)$amount) || (float)$amount < 0
            || ($code !== null && (!is_numeric($code) || (float)$code > 0))) {
            return ['ok'=>false, 'error'=>'دریافت اعتبار واقعی پنل پیامک ناموفق بود'];
        }
        return ['ok'=>true, 'credit'=>(float)$amount];
    }

    /** A capacity is a count of single billable SMS parts, not recipients. */
    public static function capacityFromCredit(array $result, int $costFa, int $costEn): array
    {
        $costFa=max(0,$costFa); $costEn=max(0,$costEn);
        $raw=$result['credit']??null;
        $ok=!empty($result['ok']) && is_numeric($raw) && is_finite((float)$raw) && (float)$raw>=0;
        $credit=$ok?(float)$raw:null;
        $count=static function(int $cost) use ($credit) {
            if ($credit===null || $cost<=0) return null;
            $parts=floor($credit/$cost);
            return $parts>=PHP_INT_MAX?PHP_INT_MAX:(int)$parts;
        };
        return [
            'ok'=>$ok,
            'status'=>$ok?'ok':(($result['status']??'')==='disabled'?'disabled':'unavailable'),
            'credit'=>$credit, 'currency'=>'ریال',
            'cost_fa'=>$costFa, 'cost_en'=>$costEn,
            'count_fa'=>$count($costFa), 'count_en'=>$count($costEn),
            'checked_at'=>$ok?time():null,
        ];
    }

    public static function capacity(): array
    {
        // Match the same saved per-part tariff used by web bulk dispatch.
        $fa=(int)self::cfg('sms_cost_fa',0);
        $en=(int)self::cfg('sms_cost_en',0);
        return self::capacityFromCredit(self::credit(true),$fa,$en);
    }

    /**
     * اطلاعات حساب: شمارهٔ خط، اعتبار، تاریخ انقضا.
     * GetInfo(pUsername,pPassword) → pUserId,pSmsNumber,pCredit,pEndDate
     */
    public static function info()
    {
        if (!self::isEnabled()) return ['ok' => false, 'error' => 'سرویس پیامک فعال نیست'];
        try {
            $client = self::client();
            $resp = $client->GetInfo(['pUsername' => self::user(), 'pPassword' => self::pass()]);
            return ['ok' => true,
                'sms_number' => $resp->pSmsNumber ?? null,
                'credit' => isset($resp->pCredit) ? (float)$resp->pCredit : null,
                'end_date' => $resp->pEndDate ?? null,
                'user_id' => $resp->pUserId ?? null];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    // ---- کمکی: تبدیل خروجی‌های آرایه‌ایِ SOAP به آرایهٔ ساده ----
    private static function longArray($node) { return self::soapArray($node, 'long'); }
    private static function intArray($node)  { return self::soapArray($node, 'int'); }
    private static function soapArray($node, $key)
    {
        if ($node === null) return [];
        if (is_object($node)) {
            if (isset($node->$key)) $node = $node->$key;
            else { $vals = array_values((array)$node); $node = (count($vals) === 1) ? $vals[0] : $vals; }
        }
        if (!is_array($node)) $node = [$node];
        return array_values(array_map(fn($x) => is_numeric($x) ? (0 + $x) : $x, $node));
    }

    public static function deliveryText($code)
    {
        $map = [-1 => 'ارسال نشده', 1 => 'تحویل به گیرنده', 2 => 'ناموفق (Fail)', 8 => 'تحویل به مخابرات', 16 => 'عدم تحویل مخابرات', 0 => 'نامشخص'];
        return $map[(int)$code] ?? ('کد ' . $code);
    }

    private static function errorText($code)
    {
        $map = [
            1 => 'شماره گیرنده نامعتبر است', 2 => 'شمارهٔ خط نامعتبر است', 3 => 'encoding نامعتبر',
            4 => 'messageClass نامعتبر', 6 => 'messageClass نامعتبر', 13 => 'متن پیامک خالی است',
            14 => self::CREDIT_ERROR, 15 => 'خطای داخلی سرور؛ دوباره ارسال کنید', 16 => 'حساب غیرفعال است',
            17 => 'حساب منقضی شده است', 18 => 'نام کاربری یا رمز اشتباه است', 19 => 'احراز هویت ناموفق',
            22 => 'این سرویس برای حساب شما فعال نیست', 23 => 'ترافیک بالا؛ دوباره تلاش کنید',
            24 => 'شناسهٔ پیامک نامعتبر است', 25 => 'نوع سرویس نامعتبر', 27 => 'انصراف مخاطب از دریافت',
            101 => 'عدم تطابق طول آرایهٔ پیام‌ها', 106 => 'فهرست گیرندگان خالی است', 107 => 'تعداد گیرندگان بیش از حد مجاز',
            409 => 'فاصلهٔ زمانی بین درخواست‌ها رعایت نشده (حداقل ۵ ثانیه)',
        ];
        return $map[$code] ?? ('کد خطای سرویس پیامک: ' . $code);
    }
}

/**
 * Low-balance warning uses existing app_settings and DeliveryQueue worker.
 * Observations made by live credit reads NEVER send a message inline: a
 * preflight must not consume any of the credit it just verified.
 */
class SmsCreditAlert
{
    const CONFIG = 'sms_low_credit_alert_config';
    const STATE = 'sms_low_credit_alert_state';
    const LOCK = 'khatyar:sms-credit-alert-v1';
    const DISPATCH_LOCK = 'khatyar:smsweb:dispatch';
    const INTERVAL = 600;
    const MAX_RECIPIENTS = 20;
    const DEFAULT_MESSAGE = 'مدیر گرامی، اعتبار پنل پیامک سامانه خطیار به کمتر از {threshold} تومان رسیده است. لطفاً پنل را شارژ کنید.';

    private static function read(string $key, array $fallback=[]): array
    {
        $row=Db::one("SELECT value FROM app_settings WHERE `key`=?",[$key]);
        $v=$row?json_decode($row['value'],true):null;
        return is_array($v)?$v:$fallback;
    }
    private static function write(string $key,array $value): void
    {
        Db::run("INSERT INTO app_settings(`key`,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)",
            [$key,json_encode($value,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
    }
    private static function lock(string $key): bool
    {
        return (int)(Db::one('SELECT GET_LOCK(?,0) acquired',[$key])['acquired']??0)===1;
    }
    private static function unlock(string $key): void
    {
        Db::one('SELECT RELEASE_LOCK(?) released',[$key]);
    }
    private static function config(): array
    {
        return self::read(self::CONFIG)+['enabled'=>false,'threshold_toman'=>1000000,'user_ids'=>[],'message'=>self::DEFAULT_MESSAGE];
    }
    private static function account(): string
    {
        $row=Db::one("SELECT value FROM app_settings WHERE `key`='sms_username'");
        return hash('sha256',(string)($row?json_decode($row['value'],true):''));
    }
    public static function mobile($value): ?string
    {
        $v=strtr(trim((string)$value),array_combine(preg_split('//u','۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',-1,PREG_SPLIT_NO_EMPTY),str_split('01234567890123456789')));
        $v=preg_replace('/[\s\-()]/u','',$v);
        if (preg_match('/^(?:\+98|0098|98)(9\d{9})$/D',$v,$m)) $v='0'.$m[1];
        return preg_match('/^09\d{9}$/D',$v)?$v:null;
    }
    private static function users(?array $ids=null): array
    {
        if ($ids===[]) return [];
        $where=$ids===null?'':" AND id IN (".implode(',',array_fill(0,count($ids),'?')).")";
        return Db::all("SELECT id,first_name,last_name,username,phone FROM users WHERE is_active=1".$where." ORDER BY last_name,first_name,id",$ids??[]);
    }
    public static function settings(): array
    {
        $state=self::read(self::STATE);
        unset($state['account']);
        $users=array_map(static function($u) {
            $mobile=self::mobile($u['phone']??null);
            return ['id'=>(int)$u['id'],'name'=>trim(($u['first_name']??'').' '.($u['last_name']??''))?:($u['username']??''),'mobile'=>$mobile];
        },self::users());
        return ['config'=>self::config(),'state'=>$state,'users'=>$users,'interval_minutes'=>10];
    }
    public static function save(array $input): array
    {
        $enabled=$input['enabled']??null; $threshold=$input['threshold_toman']??null;
        $message=$input['message']??null; $ids=$input['user_ids']??null;
        if (!is_bool($enabled)||!is_int($threshold)||$threshold<1||$threshold>1000000000)
            throw new InvalidArgumentException('آستانه اعتبار باید عدد صحیح مثبت بر حسب تومان باشد.');
        if (!is_string($message)||trim($message)===''||mb_strlen($message,'UTF-8')>300)
            throw new InvalidArgumentException('متن هشدار باید بین ۱ تا ۳۰۰ نویسه باشد.');
        if (!is_array($ids)||count($ids)>self::MAX_RECIPIENTS)
            throw new InvalidArgumentException('حداکثر ۲۰ گیرنده مجاز است.');
        foreach($ids as $id) if(!is_int($id)||$id<1) throw new InvalidArgumentException('شناسه گیرنده معتبر نیست.');
        $ids=array_values(array_unique($ids)); sort($ids);
        if ($enabled&&!$ids) throw new InvalidArgumentException('حداقل یک گیرنده را انتخاب کنید.');
        if ($enabled) {
            $eligible=array_column(array_filter(self::users($ids),static fn($u)=>self::mobile($u['phone']??null)!==null),'id');
            if (count($eligible)!==count($ids)) throw new InvalidArgumentException('همه گیرندگان باید کاربر فعال و دارای شماره همراه معتبر باشند.');
        }
        if(!self::lock(self::LOCK)) throw new RuntimeException('هشدار در حال پردازش است؛ دوباره تلاش کنید.',409);
        try {
            $next=['enabled'=>$enabled,'threshold_toman'=>$threshold,'user_ids'=>$ids,'message'=>trim($message)];
            if ($next!==self::config()) {
                // Force a fresh check on config changes, but never reset the
                // one-alert-per-low-episode latch while balance is still low.
                $state=self::read(self::STATE);
                $state['last_attempt_at']=0; $state['last_status']='pending';
                self::write(self::STATE,$state); self::write(self::CONFIG,$next);
            }
            return self::settings();
        } finally { self::unlock(self::LOCK); }
    }
    public static function nextState(array $state,array $config,array $result,float $now,string $account): array
    {
        if (($state['account']??null)!==$account) $state=['account'=>$account];
        if ((float)($state['last_attempt_at']??0)>$now) return $state;
        $state['last_attempt_at']=$now;
        $amount=$result['credit']??null;
        if (empty($result['ok'])||!is_numeric($amount)||!is_finite((float)$amount)||(float)$amount<0) {
            $state['last_status']='unavailable'; return $state;
        }
        $state['last_status']='ok'; $state['last_checked_at']=$now; $state['balance_rial']=(float)$amount;
        // The provider reports rial, whereas the configurable threshold is toman.
        $low=(float)$amount < ((int)$config['threshold_toman']*10);
        if (!$low||empty($state['low'])) $state['attempted']=false;
        $state['low']=$low;
        return $state;
    }
    /** Record real results from existing credit reads, without sending or extra provider traffic. */
    public static function observe(array $result,float $sampleAt,string $account): void
    {
        try {
            if (empty(self::config()['enabled'])||!self::lock(self::LOCK)) return;
            try {
                $config=self::config();
                if (empty($config['enabled'])||self::account()!==$account) return;
                $old=self::read(self::STATE); $next=self::nextState($old,$config,$result,$sampleAt,$account);
                if ($next!==$old) self::write(self::STATE,$next);
            } finally { self::unlock(self::LOCK); }
        } catch(Throwable $e) { error_log('sms_low_credit_observe_failed type='.get_class($e)); }
    }
    private static function pending(array $s): bool
    {
        return !empty($s['low'])&&empty($s['attempted']);
    }
    private static function due(array $s,float $now): bool
    {
        return (float)($s['last_attempt_at']??0)<=($now-self::INTERVAL);
    }
    private static function recent(array $s,float $now): bool
    {
        return ($s['last_status']??'')==='ok'&&isset($s['last_checked_at'])
            &&$now-(float)$s['last_checked_at']<=60;
    }
    private static function message(array $config,array $state): string
    {
        $fa=static fn($n)=>strtr(number_format($n,0,'.',','),array_combine(str_split('0123456789'),preg_split('//u','۰۱۲۳۴۵۶۷۸۹',-1,PREG_SPLIT_NO_EMPTY)));
        return strtr($config['message'],['{threshold}'=>$fa($config['threshold_toman']),'{balance}'=>$fa(floor($state['balance_rial']/10))]);
    }
    private static function tariff(string $key): int
    {
        $row=Db::one("SELECT value FROM app_settings WHERE `key`=?",[$key]);
        return $row?(int)json_decode($row['value'],true):0;
    }
    /**
     * Reuse the queue cron, including when empty. Named locks serialize
     * account spend and alert claims across simultaneous web/cron requests.
     * Transport callbacks are injectable only for isolated tests.
     */
    public static function process(?callable $readCredit=null,?callable $sendBatch=null,?callable $fallback=null,?float $now=null): array
    {
        $now=$now??microtime(true);
        $config=self::config();
        if (empty($config['enabled'])||!Sms::isEnabled()) return ['status'=>'disabled'];
        $state=self::read(self::STATE);
        if (!self::due($state,$now)&&!(self::pending($state)&&self::recent($state,$now))) return ['status'=>'throttled'];
        if(!self::lock(self::DISPATCH_LOCK)) return ['status'=>'busy'];
        try {
            if(!self::lock(self::LOCK)) return ['status'=>'busy'];
            try {
                $config=self::config();
                if(empty($config['enabled'])||!Sms::isEnabled()) return ['status'=>'disabled'];
                $account=self::account(); $state=self::read(self::STATE);
                if(($state['account']??null)!==$account) $state=['account'=>$account];
                if(self::due($state,$now)) {
                    // Store the attempt before IO, including failures/timeouts.
                    $state['last_attempt_at']=$now; $state['last_status']='checking'; self::write(self::STATE,$state);
                    try {$result=($readCredit??static fn()=>Sms::credit(true,false))();}
                    catch(Throwable $e){$result=['ok'=>false];}
                    $state=self::nextState($state,$config,$result,$now,$account); self::write(self::STATE,$state);
                }
                if(!self::pending($state)) return ['status'=>($state['last_status']??'')==='ok'?(!empty($state['low'])?'already_alerted':'normal'):'unavailable'];
                if(!self::recent($state,$now)) return ['status'=>'unavailable'];

                $users=self::users($config['user_ids']); $byMobile=[]; $failedUsers=[];
                foreach($users as $u){
                    $mobile=self::mobile($u['phone']??null); $uid=(int)$u['id'];
                    if($mobile===null) $failedUsers[]=$uid;
                    else $byMobile[$mobile][]=$uid;
                }
                $mobiles=array_keys($byMobile); $message=self::message($config,$state);
                // Persist the claim before any external call. An interrupted or
                // ambiguous attempt must not cause duplicate SMS after restart.
                $state['attempted']=true; $state['last_alert_at']=$now;
                $state['last_result']=['status'=>'claimed','accepted'=>0,'failed'=>0,'unknown'=>0,'fallback'=>0,'skipped'=>count($config['user_ids'])-count($users)];
                self::write(self::STATE,$state);
                $reason=null; $response=['state'=>'failed'];
                if ($mobiles) {
                    try {
                        $cost=SmsWebBulk::estimatedCost([['message'=>$message,'count'=>count($mobiles)]],self::tariff('sms_cost_fa'),self::tariff('sms_cost_en'));
                        if($state['balance_rial']<$cost) $reason='insufficient';
                    } catch(Throwable $e){$reason='tariff_unavailable';}
                    if($reason===null) {
                        try {$response=($sendBatch??static fn($m,$b)=>Sms::sendWebBatch($m,$b))($mobiles,$message);}
                        catch(Throwable $e){$response=['state'=>'unknown'];}
                        if (!empty($response['credit_rejected'])||($response['code']??null)===14) $reason='provider_credit_rejected';
                    }
                }
                $results=$state['last_result'];
                foreach($mobiles as $i=>$mobile) {
                    $status=$response['state']??'unknown'; $id=$response['id']??null;
                    if($status==='individual') {
                        $id=$response['ids'][$i]??null;
                        $status=is_numeric($id)&&(float)$id>=1000?'sent':($response['recipient_states'][$i]??'unknown');
                        if($status==='sent'&&(!is_numeric($id)||(float)$id<1000)) $status='unknown';
                    }
                    if(!in_array($status,['sent','failed','unknown'],true)) $status='unknown';
                    $results[$status==='sent'?'accepted':$status]++;
                    if($status!=='sent') $failedUsers=array_merge($failedUsers,$byMobile[$mobile]);
                    try { Db::run("INSERT INTO sms_log(to_mobile,body,kind,status,message_id,sent_by) VALUES(?,?,?,?,?,NULL)",
                        [$mobile,$message,'sms_low_credit',$status==='sent'?'ok':'error',$status==='sent'?$id:null]); }
                    catch(Throwable $e){error_log('sms_low_credit_log_failed');}
                }
                $failedUsers=array_values(array_unique($failedUsers));
                if($failedUsers) {
                    try {
                        ($fallback??static fn($ids,$msg)=>Push::notify($ids,'هشدار اعتبار پیامک',$msg,['type'=>'sms_low_credit']))($failedUsers,$message);
                        $results['fallback']=count($failedUsers);
                    } catch(Throwable $e){error_log('sms_low_credit_fallback_failed type='.get_class($e));}
                }
                $results['reason']=$reason;
                $results['status']=$results['unknown']?'unknown':($results['failed']||$failedUsers||$results['skipped']?($results['accepted']?'partial':($results['fallback']?'fallback':'failed')):'sent');
                $state['last_result']=$results; self::write(self::STATE,$state);
                return ['status'=>$results['status']]+$results;
            } finally {self::unlock(self::LOCK);}
        } finally {self::unlock(self::DISPATCH_LOCK);}
    }
}
