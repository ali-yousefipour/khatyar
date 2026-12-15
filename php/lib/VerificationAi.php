<?php
/**
 * Location-only, asynchronous attendance verification. This module never writes
 * attendance state and never executes DDL from an HTTP request.
 */
final class VerificationAi {
    public const RULES_VERSION = 'rules-only-location-v1';

    public static function enqueue(int $checkId, int $userId, array $body): void {
        if ($checkId <= 0 || $userId <= 0) return;
        $accuracy = $body['gps_accuracy_m'] ?? null;
        $accuracy = is_numeric($accuracy) && (float)$accuracy >= 0 && (float)$accuracy <= 10000
            ? (float)$accuracy : null;
        $timestamp = $body['gps_timestamp_ms'] ?? null;
        $timestamp = is_numeric($timestamp) && (float)$timestamp > 0 && (float)$timestamp < 10000000000000
            ? (int)$timestamp : null;
        $mockRaw=$body['mocked_location']??null;
        $mocked=is_bool($mockRaw)?$mockRaw:(in_array($mockRaw,[1,'1','true'],true)?true:(in_array($mockRaw,[0,'0','false'],true)?false:null));
        $assignment = ['available'=>false,'line_ids'=>[],'fences'=>[]];
        try {
            $assignment = self::assignmentSnapshot($checkId, $userId);
        } catch (Throwable $snapshotError) {
            error_log('presence_ai_assignment_snapshot_failed exception='.get_class($snapshotError));
        }
        $snapshotAt = time();
        $input = [
            'gps_accuracy_m' => $accuracy,
            'gps_timestamp_ms' => $timestamp,
            'mocked_location' => $mocked,
            'received_at' => date('Y-m-d H:i:s'),
            'received_at_epoch' => $snapshotAt,
            'assignment_snapshot_at_epoch' => $snapshotAt,
            'assignment_snapshot' => $assignment,
        ];
        Db::run('INSERT IGNORE INTO verification_ai_jobs(check_id,user_id,request_id,source_json) VALUES(?,?,?,?)', [
            $checkId, $userId, isset($body['request_id']) ? substr((string)$body['request_id'], 0, 128) : null,
            json_encode($input, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
    }

    private static function assignmentSnapshot(int $checkId, int $userId): array {
        // A persisted attendance session is the strongest available evidence
        // for the line the person was serving when the check was captured.
        $session = Db::one('SELECT sa.line_id FROM staff_attendance sa JOIN presence_checks pc ON pc.user_id=sa.user_id
            WHERE pc.id=? AND pc.user_id=? AND sa.check_in<=pc.captured_at
              AND (sa.check_out IS NULL OR sa.check_out>=pc.captured_at)
            ORDER BY sa.id DESC LIMIT 1', [$checkId, $userId]);
        $attendanceLineId = (int)($session['line_id'] ?? 0);
        $lineIds = [];
        $basis = 'checkin_authorized_lines';
        if ($attendanceLineId > 0) {
            $lineIds[$attendanceLineId] = $attendanceLineId;
            $basis = 'attendance_session_line';
        } else {
            // Older installations may not yet have the explicit check-in scope
            // table. Fall back only when that table is absent, never when its
            // query fails or it deliberately contains no permitted lines.
            $permissionTable = Db::one("SHOW TABLES LIKE 'user_line_checkin_permissions'");
            if ($permissionTable) {
                $rows = Db::all('SELECT cp.line_id FROM user_line_checkin_permissions cp
                    JOIN user_lines ul ON ul.user_id=cp.user_id AND ul.line_id=cp.line_id
                    WHERE cp.user_id=? ORDER BY cp.line_id', [$userId]);
            } else {
                $basis = 'legacy_assigned_lines';
                $rows = Db::all('SELECT line_id FROM user_lines WHERE user_id=? ORDER BY line_id', [$userId]);
            }
            foreach ($rows as $row) {
                $lineId = (int)($row['line_id'] ?? 0);
                if ($lineId > 0) $lineIds[$lineId] = $lineId;
            }
        }
        $lineIds = array_values($lineIds);
        $fences = [];
        if ($lineIds) {
            $marks = implode(',', array_fill(0, count($lineIds), '?'));
            foreach (Db::all("SELECT id fence_id,line_id,name fence_name,type fence_type,center_lat,center_lng,radius_m,polygon
                FROM geofences WHERE line_id IN ($marks) ORDER BY line_id,id", $lineIds) as $row) {
                if ((int)($row['fence_id'] ?? 0) <= 0) continue;
                $fences[] = [
                    'id'=>(int)$row['fence_id'], 'line_id'=>(int)$row['line_id'],
                    'name'=>(string)($row['fence_name'] ?? ''), 'type'=>(string)($row['fence_type'] ?? ''),
                    'center_lat'=>$row['center_lat'] ?? null, 'center_lng'=>$row['center_lng'] ?? null,
                    'radius_m'=>$row['radius_m'] ?? null, 'polygon'=>$row['polygon'] ?? null,
                ];
            }
        }
        return ['available'=>true,'basis'=>$basis,'attendance_line_id'=>$attendanceLineId ?: null,
            'line_ids'=>$lineIds,'fences'=>$fences];
    }

    public static function haversine(float $lat1, float $lng1, float $lat2, float $lng2): float {
        $r = 6371000.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return 2 * $r * asin(min(1.0, sqrt($a)));
    }

    public static function polygonDistance(float $lat, float $lng, array $polygon): ?float {
        $points = [];
        foreach ($polygon as $point) {
            if (!is_array($point) || count($point) < 2 || !is_numeric($point[0]) || !is_numeric($point[1])) return null;
            $points[] = [(float)$point[0], (float)$point[1]];
        }
        if (count($points) < 3) return null;
        $inside = false;
        $min = INF;
        $n = count($points);
        for ($i = 0, $j = $n - 1; $i < $n; $j = $i++) {
            [$yi, $xi] = $points[$i]; [$yj, $xj] = $points[$j];
            if ((($yi > $lat) !== ($yj > $lat)) && $lng < ($xj - $xi) * ($lat - $yi) / (($yj - $yi) ?: 1e-12) + $xi) $inside = !$inside;
            $min = min($min, self::segmentDistance($lat, $lng, $yi, $xi, $yj, $xj));
        }
        return $inside ? -$min : $min;
    }

    private static function segmentDistance(float $plat, float $plng, float $alat, float $alng, float $blat, float $blng): float {
        $latRef = ($alat + $blat) / 2;
        $px = ($plng - $alng) * 111320.0 * cos(deg2rad($latRef));
        $py = ($plat - $alat) * 111320.0;
        $bx = ($blng - $alng) * 111320.0 * cos(deg2rad($latRef));
        $by = ($blat - $alat) * 111320.0;
        $len2 = $bx * $bx + $by * $by;
        if ($len2 <= 1e-9) return hypot($px, $py);
        $t = max(0.0, min(1.0, ($px * $bx + $py * $by) / $len2));
        return hypot($px - $t * $bx, $py - $t * $by);
    }

    /** Signed distance is negative inside, positive outside, zero on boundary. */
    public static function signedFenceDistance(float $lat, float $lng, array $fence): ?float {
        $type = strtolower((string)($fence['type'] ?? ''));
        if ($type === 'circle' || ($type !== 'polygon' && isset($fence['center_lat'], $fence['center_lng'], $fence['radius_m']))) {
            if (!is_numeric($fence['center_lat'] ?? null) || !is_numeric($fence['center_lng'] ?? null) || !is_numeric($fence['radius_m'] ?? null)) return null;
            return self::haversine($lat, $lng, (float)$fence['center_lat'], (float)$fence['center_lng']) - max(0.0, (float)$fence['radius_m']);
        }
        $polygon = $fence['polygon'] ?? null;
        if (is_string($polygon)) $polygon = json_decode($polygon, true);
        return is_array($polygon) ? self::polygonDistance($lat, $lng, $polygon) : null;
    }

    public static function classifyLocation(array $input, array $fences, array $settings, ?string $capturedAt = null): array {
        $lat = $input['lat'] ?? null; $lng = $input['lng'] ?? null;
        $accuracy = $input['gps_accuracy_m'] ?? null;
        $timestamp = $input['gps_timestamp_ms'] ?? null;
        $reasons = [];
        if (!is_numeric($lat) || !is_numeric($lng) || abs((float)$lat) > 90 || abs((float)$lng) > 180) {
            return ['state'=>'invalid_location','nearest_distance_m'=>null,'boundary_distance_m'=>null,'reasons'=>['gps_invalid']];
        }
        if (!is_numeric($timestamp) || (int)$timestamp <= 0) {
            $reasons[] = 'gps_timestamp_missing';
        } elseif ($capturedAt !== null) {
            try {
                $captured = new DateTimeImmutable($capturedAt, new DateTimeZone('Asia/Tehran'));
                $delta = abs($captured->getTimestamp() - (int)floor((float)$timestamp / 1000));
                if ($delta > max(1, (int)($settings['max_fix_age_seconds'] ?? 300))) $reasons[] = 'gps_fix_stale';
            } catch (Throwable $e) { $reasons[] = 'gps_timestamp_invalid'; }
        }
        if (!is_numeric($accuracy) || (float)$accuracy < 0) $reasons[] = 'gps_accuracy_missing';
        elseif ((float)$accuracy > (float)($settings['minimum_gps_accuracy_m'] ?? 100)) $reasons[] = 'gps_accuracy_insufficient';
        if (!empty($input['mocked_location'])) $reasons[] = 'possible_mock_location';
        if (!$fences) $reasons[] = 'authorized_station_reference_missing';
        $distances = [];
        foreach ($fences as $fence) {
            $signed = self::signedFenceDistance((float)$lat, (float)$lng, $fence);
            if ($signed !== null && is_finite($signed)) $distances[] = ['signed'=>$signed,'fence_id'=>(int)($fence['id']??0),'line_id'=>(int)($fence['line_id']??0),'name'=>(string)($fence['name']??'')];
        }
        if (!$distances) {
            if (!in_array('authorized_station_reference_invalid',$reasons,true)) $reasons[]='authorized_station_reference_invalid';
            $state=in_array('gps_fix_stale',$reasons,true)?'stale_or_invalid':(in_array('gps_accuracy_insufficient',$reasons,true)||in_array('gps_accuracy_missing',$reasons,true)?'accuracy_insufficient':(in_array('possible_mock_location',$reasons,true)?'possible_tampering':'needs_review'));
            return ['state'=>$state,'nearest_distance_m'=>null,'boundary_distance_m'=>null,'reasons'=>$reasons];
        }
        usort($distances, static fn($a,$b)=>abs($a['signed'])<=>abs($b['signed']));
        $nearest = $distances[0];
        $distanceDetails=['nearest_distance_m'=>round(max(0.0,$nearest['signed']),1),'boundary_distance_m'=>round(abs($nearest['signed']),1),'nearest_fence_id'=>$nearest['fence_id'],'nearest_line_id'=>$nearest['line_id'],'nearest_fence_name'=>$nearest['name']];
        if ($reasons) {
            $state=in_array('gps_fix_stale',$reasons,true)?'stale_or_invalid':(in_array('gps_accuracy_insufficient',$reasons,true)||in_array('gps_accuracy_missing',$reasons,true)?'accuracy_insufficient':(in_array('possible_mock_location',$reasons,true)?'possible_tampering':'needs_review'));
            return ['state'=>$state]+$distanceDetails+['reasons'=>$reasons];
        }
        $accuracy = (float)$accuracy;
        $tolerance = max(0.0, (float)($settings['boundary_tolerance_m'] ?? 20));
        foreach ($distances as $distance) if ($distance['signed'] < -max($tolerance, $accuracy))
            return ['state'=>'inside','nearest_distance_m'=>0,'boundary_distance_m'=>round(abs($distance['signed']),1),'nearest_fence_id'=>$distance['fence_id'],'nearest_line_id'=>$distance['line_id'],'nearest_fence_name'=>$distance['name'],'reasons'=>[]];
        foreach ($distances as $distance) if (abs($distance['signed']) <= max($tolerance, $accuracy))
            return ['state'=>'near_boundary','nearest_distance_m'=>round(max(0.0,$distance['signed']),1),'boundary_distance_m'=>round(abs($distance['signed']),1),'nearest_fence_id'=>$distance['fence_id'],'nearest_line_id'=>$distance['line_id'],'nearest_fence_name'=>$distance['name'],'reasons'=>['gps_near_geofence_boundary']];
        return ['state'=>'outside_candidate','nearest_distance_m'=>round(max(0.0,$nearest['signed']),1),'boundary_distance_m'=>round(max(0.0,$nearest['signed']),1),'nearest_fence_id'=>$nearest['fence_id'],'nearest_line_id'=>$nearest['line_id'],'nearest_fence_name'=>$nearest['name'],'reasons'=>['outside_current_authorized_geofences']];
    }

    public static function assignmentSnapshotIsUsable(array $source, ?string $capturedAt, int $maxAgeSeconds = 300): bool {
        $snapshot = $source['assignment_snapshot'] ?? null;
        if (!is_array($snapshot) || empty($snapshot['available']) || !is_array($snapshot['line_ids'] ?? null) || !is_array($snapshot['fences'] ?? null)) return false;
        $received = (int)($source['received_at_epoch'] ?? 0);
        $snapshotAt = (int)($source['assignment_snapshot_at_epoch'] ?? 0);
        if ($received <= 0 || $snapshotAt <= 0 || !$capturedAt) return false;
        try { $captured = (new DateTimeImmutable($capturedAt, new DateTimeZone('Asia/Tehran')))->getTimestamp(); }
        catch (Throwable $e) { return false; }
        $window = max(1, $maxAgeSeconds);
        return abs($received - $captured) <= $window && abs($snapshotAt - $captured) <= $window;
    }

    public static function applyAssignmentHistoryGuard(array $location, array $source, ?string $capturedAt, int $maxAgeSeconds = 300): array {
        if (self::assignmentSnapshotIsUsable($source, $capturedAt, $maxAgeSeconds)) return $location;
        $location['observed_state_before_assignment_review'] = $location['state'] ?? null;
        $location['state'] = 'needs_review';
        $reasons = array_values(array_diff($location['reasons'] ?? [], ['outside_current_authorized_geofences','gps_near_geofence_boundary']));
        $location['reasons'] = array_values(array_unique(array_merge($reasons, ['historical_assignment_unverified'])));
        return $location;
    }

    public static function settings(): array {
        $rows=Db::all('SELECT setting_key,value_json FROM verification_ai_settings'); $out=[];
        foreach($rows as $row){$value=json_decode((string)$row['value_json'],true);$out[$row['setting_key']]=$value;}
        return $out;
    }

    public static function processBatch(int $limit = 5): array {
        $settings=self::settings();
        if (array_key_exists('enabled',$settings) && $settings['enabled'] === false) return ['processed'=>0,'paused'=>true];
        $limit=max(1,min(10,$limit));
        // A killed worker must not strand a leased job forever. The CLI task
        // itself is protected by GET_LOCK, and only old leases are recovered.
        Db::run("UPDATE verification_ai_jobs SET status='retry',locked_at=NULL,available_at=NOW() WHERE status='processing' AND locked_at<DATE_SUB(NOW(),INTERVAL 10 MINUTE)");
        $jobs=Db::all("SELECT id,check_id,user_id,source_json,attempts FROM verification_ai_jobs WHERE status IN ('queued','retry') AND available_at<=NOW() ORDER BY id LIMIT ".(int)$limit);
        $processed=0;$errors=0;$totalMs=0;
        foreach($jobs as $job){
            $claimed=Db::exec("UPDATE verification_ai_jobs SET status='processing',locked_at=NOW(),attempts=attempts+1 WHERE id=? AND status IN ('queued','retry')",[(int)$job['id']]);
            if(!$claimed)continue;
            $started=microtime(true);
            try{self::processOne($job,$settings);$processed++;}
            catch(Throwable $e){
                $errors++;
                $attempts=(int)($job['attempts']??0)+1;
                $delay=min(3600,30*(2**min(7,max(0,$attempts-1))));
                $terminal=$attempts>=max(1,(int)($settings['max_attempts']??5));
                Db::run("UPDATE verification_ai_jobs SET status=?,available_at=DATE_ADD(NOW(),INTERVAL ".(int)$delay." SECOND),last_error_code=?,locked_at=NULL,processed_at=IF(?,NOW(),NULL) WHERE id=?",[$terminal?'dead':'retry','processing_error',$terminal?1:0,(int)$job['id']]);
                error_log('verification_ai_job_failed id='.(int)$job['id'].' exception='.get_class($e));
            }
            $totalMs+=(int)round((microtime(true)-$started)*1000);
        }
        if($processed>0){
            try{Db::run("INSERT INTO verification_ai_settings(setting_key,value_json) VALUES('worker_last_success_at',?) ON DUPLICATE KEY UPDATE value_json=VALUES(value_json)",[json_encode(date('Y-m-d H:i:s'))]);
                Db::run("INSERT INTO verification_ai_settings(setting_key,value_json) VALUES('worker_average_ms',?) ON DUPLICATE KEY UPDATE value_json=VALUES(value_json)",[json_encode((int)round($totalMs/$processed))]);}catch(Throwable $ignored){}
        }
        return ['processed'=>$processed,'errors'=>$errors,'average_ms'=>$processed?(int)round($totalMs/$processed):0];
    }

    private static function processOne(array $job,array $settings): void {
        $started=microtime(true);
        $check=Db::one('SELECT id,user_id,lat,lng,captured_at FROM presence_checks WHERE id=? AND user_id=? LIMIT 1',[(int)$job['check_id'],(int)$job['user_id']]);
        if(!$check)throw new RuntimeException('check_missing');
        $source=json_decode((string)$job['source_json'],true);if(!is_array($source))$source=[];
        $assignment=is_array($source['assignment_snapshot']??null)?$source['assignment_snapshot']:[];
        $lineIds=array_values(array_unique(array_filter(array_map('intval',$assignment['line_ids']??[]),static fn($id)=>$id>0)));
        $fences=is_array($assignment['fences']??null)?$assignment['fences']:[];
        $radiusOverride=(int)($settings['station_radius_override_m']??0);
        if($radiusOverride>0)foreach($fences as &$fence)if(strtolower((string)($fence['type']??''))!=='polygon'&&isset($fence['radius_m']))$fence['radius_m']=$radiusOverride;unset($fence);
        $locationInput=$source+['lat'=>$check['lat'],'lng'=>$check['lng']];
        $location=empty($settings['location_enabled'])?['state'=>'disabled','nearest_distance_m'=>null,'reasons'=>[]]:self::classifyLocation($locationInput,$fences,$settings,(string)$check['captured_at']);
        if(!empty($settings['location_enabled']))$location=self::applyAssignmentHistoryGuard($location,$source,(string)$check['captured_at'],(int)($settings['max_fix_age_seconds']??300));
        $reasons=array_values(array_unique(array_filter($location['reasons']??[],'is_string')));
        $locationJson=$location;
        $locationJson['gps_accuracy_m']=$source['gps_accuracy_m']??null;
        $locationJson['gps_timestamp_ms']=$source['gps_timestamp_ms']??null;
        $locationJson['mocked_location_reported']=$source['mocked_location']??null;
        $locationJson['authorized_line_ids']=$lineIds;
        $locationJson['assignment_basis']=$assignment['basis']??'server_snapshot_at_request_receive';
        $locationJson['assignment_snapshot_at_epoch']=$source['assignment_snapshot_at_epoch']??null;
        $elapsed=(int)round((microtime(true)-$started)*1000);
        Db::run('INSERT INTO verification_ai_results(check_id,user_id,model_version,location_json,processing_ms,analyzed_at) VALUES(?,?,?,?,?,NOW()) ON DUPLICATE KEY UPDATE model_version=VALUES(model_version),location_json=VALUES(location_json),processing_ms=VALUES(processing_ms),analyzed_at=VALUES(analyzed_at)',[
            (int)$check['id'],(int)$check['user_id'],self::RULES_VERSION,json_encode($locationJson,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES),$elapsed,
        ]);
        $needsAlert=(bool)$reasons;
        if($needsAlert){
            $priority=in_array('possible_mock_location',$reasons,true)?'high':(in_array('outside_current_authorized_geofences',$reasons,true)?'review':'attention');
            Db::run("INSERT INTO verification_ai_alerts(check_id,user_id,priority,reason_codes) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE priority=VALUES(priority),reason_codes=VALUES(reason_codes),updated_at=NOW()",[(int)$check['id'],(int)$check['user_id'],$priority,json_encode($reasons,JSON_UNESCAPED_UNICODE)]);
            $alert=Db::one('SELECT id FROM verification_ai_alerts WHERE check_id=?',[(int)$check['id']]);
            if($alert&&!empty($settings['notifications_enabled'])&&empty($settings['shadow_mode']))self::queueRecipients((int)$alert['id'],(int)$check['user_id']);
        }
        Db::run("UPDATE verification_ai_jobs SET status='done',locked_at=NULL,processed_at=NOW(),last_error_code=NULL WHERE id=?",[(int)$job['id']]);
    }

    private static function queueRecipients(int $alertId,int $targetUserId): void {
        $target=Db::one('SELECT zone_id FROM users WHERE id=?',[$targetUserId]);$zoneId=(int)($target['zone_id']??0);
        $zones=Db::all('SELECT id,parent_id FROM zones');$parents=[];foreach($zones as $z)$parents[(int)$z['id']]=(int)($z['parent_id']??0);
        $responsible=[];$seen=[];
        for($id=$zoneId;$id>0&&!isset($seen[$id]);$id=$parents[$id]??0){$seen[$id]=true;$responsible[]=$id;}
        $rows=Db::all('SELECT u.id,u.zone_id,r.level,r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.is_active=1 AND (r.is_admin=1 OR r.level BETWEEN 1 AND 4)');
        $leaders=[];
        if($responsible){$marks=implode(',',array_fill(0,count($responsible),'?'));try{$leaders=Db::all("SELECT zone_id,senior_user_id,inspector_ids FROM zone_leadership WHERE zone_id IN ($marks)",$responsible);}catch(Throwable $ignored){}}
        $leaderIds=[];foreach($leaders as $row){if((int)($row['senior_user_id']??0)>0)$leaderIds[(int)$row['senior_user_id']]=true;foreach(json_decode((string)($row['inspector_ids']??'[]'),true)?:[] as $id)$leaderIds[(int)$id]=true;}
        foreach($rows as $row){$id=(int)$row['id'];if(!empty($row['is_admin'])||isset($leaderIds[$id])||($zoneId>0&&(int)($row['zone_id']??0)===$zoneId))Db::run('INSERT IGNORE INTO verification_ai_notification_outbox(alert_id,recipient_id) VALUES(?,?)',[$alertId,$id]);}
    }

    public static function deliverNotices(int $limit=20): int {
        $settings=self::settings();if((array_key_exists('enabled',$settings)&&$settings['enabled']===false)||empty($settings['notifications_enabled'])||!empty($settings['shadow_mode']))return 0;
        Db::run("UPDATE verification_ai_notification_outbox SET status='retry',locked_at=NULL,available_at=NOW(),last_error_code='worker_lease_expired' WHERE status='sending' AND locked_at<DATE_SUB(NOW(),INTERVAL 10 MINUTE)");
        $rows=Db::all("SELECT o.id,o.alert_id,o.recipient_id,o.attempts FROM verification_ai_notification_outbox o WHERE o.status IN ('queued','retry') AND o.available_at<=NOW() ORDER BY o.id LIMIT ".max(1,min(50,$limit)));
        $sent=0;
        foreach($rows as $row){
            $claimed=Db::exec("UPDATE verification_ai_notification_outbox SET status='sending',attempts=attempts+1,locked_at=NOW() WHERE id=? AND status IN ('queued','retry') AND available_at<=NOW()",[(int)$row['id']]);if($claimed!==1)continue;
            $alertId=(int)$row['alert_id'];$recipientId=(int)$row['recipient_id'];
            try{
                $data=['type'=>'verification_ai_review','alert_id'=>$alertId,'screen'=>'VerificationAiCase'];
                $existing=Db::one("SELECT id FROM notifications WHERE user_id=? AND JSON_UNQUOTE(JSON_EXTRACT(data,'$.type'))=? AND JSON_UNQUOTE(JSON_EXTRACT(data,'$.alert_id'))=? LIMIT 1",[$recipientId,'verification_ai_review',(string)$alertId]);
                if($existing)Push::send([$recipientId],'پروندهٔ صحت‌سنجی نیازمند بررسی است','یک صحت‌سنجی در محدودهٔ مسئولیت شما نیازمند بررسی انسانی است.',$data);
                else Push::notify([$recipientId],'پروندهٔ صحت‌سنجی نیازمند بررسی است','یک صحت‌سنجی در محدودهٔ مسئولیت شما نیازمند بررسی انسانی است.',$data);
                Db::run("UPDATE verification_ai_notification_outbox SET status='sent',sent_at=NOW(),locked_at=NULL,last_error_code=NULL WHERE id=? AND status='sending'",[(int)$row['id']]);$sent++;
            }catch(Throwable $e){
                $attempts=(int)($row['attempts']??0)+1;$maxAttempts=max(1,(int)($settings['max_attempts']??5));
                $delay=min(3600,30*(2**min(7,max(0,$attempts-1))));$terminal=$attempts>=$maxAttempts;
                Db::run("UPDATE verification_ai_notification_outbox SET status=?,available_at=DATE_ADD(NOW(),INTERVAL ".(int)$delay." SECOND),locked_at=NULL,last_error_code='notification_delivery_failed' WHERE id=? AND status='sending'",[$terminal?'dead':'retry',(int)$row['id']]);
                error_log('verification_ai_notice_failed id='.(int)$row['id'].' exception='.get_class($e));
            }
        }
        return $sent;
    }

    public static function canView(array $actor,int $targetUserId): bool {
        if(!empty($actor['is_admin']))return true;
        $ids=self::visibleUserIds($actor);
        return $ids===null||in_array($targetUserId,$ids,true);
    }

    /** Null means global admin; an empty list is deliberately fail-closed. */
    public static function visibleUserIds(array $actor): ?array {
        if(!empty($actor['is_admin']))return null;
        if((int)($actor['level']??99)>4)return [];
        $zones=Db::all('SELECT id,parent_id FROM zones');$children=[];
        foreach($zones as $z)$children[(int)($z['parent_id']??0)][]=(int)$z['id'];
        $roots=[];$actorZone=(int)($actor['zone_id']??0);if($actorZone>0)$roots[]=$actorZone;
        try{$leadRows=Db::all('SELECT zone_id,senior_user_id,inspector_ids FROM zone_leadership');}catch(Throwable $ignored){$leadRows=[];}
        foreach($leadRows as $lead){$ids=array_map('intval',json_decode((string)($lead['inspector_ids']??'[]'),true)?:[]);if((int)($lead['senior_user_id']??0)===(int)($actor['id']??0)||in_array((int)($actor['id']??0),$ids,true))$roots[]=(int)$lead['zone_id'];}
        if(!$roots)return [];
        $zoneIds=[];$stack=$roots;while($stack){$id=array_pop($stack);if($id<=0||isset($zoneIds[$id]))continue;$zoneIds[$id]=true;foreach($children[$id]??[] as $child)$stack[]=$child;}
        $ids=[];if($zoneIds){$marks=implode(',',array_fill(0,count($zoneIds),'?'));$ids=array_map('intval',array_column(Db::all("SELECT id FROM users WHERE is_active=1 AND zone_id IN ($marks)",array_keys($zoneIds)),'id'));}
        return array_values(array_unique($ids));
    }

    public static function review(int $alertId,array $actor,array $body): array {
        $alert=Db::one('SELECT a.id,a.check_id,a.user_id,a.review_status FROM verification_ai_alerts a WHERE a.id=?',[$alertId]);
        if(!$alert)Http::error('پرونده پیدا نشد',404);
        if(!self::canView($actor,(int)$alert['user_id']))Http::error('دسترسی به پرونده مجاز نیست',403);
        $action=(string)($body['action']??'');$allowed=['confirm_check','false_alert','request_explanation','escalate','close'];
        if(!in_array($action,$allowed,true))Http::error('اقدام بررسی معتبر نیست',422);
        $note=trim((string)($body['note']??''));if(strlen($note)>2000)Http::error('توضیح بیش از حد مجاز است',422);
        $status=$action==='close'?'closed':($action==='escalate'?'escalated':($action==='request_explanation'?'awaiting_explanation':'reviewed'));
        Db::run('INSERT INTO verification_ai_reviews(alert_id,check_id,user_id,actor_id,action,actor_note) VALUES(?,?,?,?,?,?)',[$alertId,(int)$alert['check_id'],(int)$alert['user_id'],(int)$actor['id'],$action,$note?:null]);
        Db::run('UPDATE verification_ai_alerts SET review_status=?,reviewed_by=?,reviewed_at=NOW() WHERE id=?',[$status,(int)$actor['id'],$alertId]);
        Db::run('INSERT INTO verification_ai_audit_logs(actor_id,alert_id,check_id,action,detail_json) VALUES(?,?,?,?,?)',[(int)$actor['id'],$alertId,(int)$alert['check_id'],'human_review',json_encode(['action'=>$action],JSON_UNESCAPED_UNICODE)]);
        return ['ok'=>true,'review_status'=>$status,'attendance_changed'=>false];
    }
}
