<?php
function verify_radio_realtime(bool $condition,string $message){if(!$condition)throw new RuntimeException($message);}
$api=file_get_contents(__DIR__.'/../app/radio-api-v2.php');
$publisher=file_get_contents(__DIR__.'/../lib/RadioRealtime.php');
$ws=file_get_contents(__DIR__.'/../../services/radio-ws/server.js');
$mobile=file_get_contents(__DIR__.'/../../mobile/src/radio/RadioContext.js');
$sendStart=strpos($api,"if(\$op==='send'&&\$method==='POST')");
$sendEnd=strpos($api,"if(\$op==='poll-all'",$sendStart);
$send=$sendStart!==false&&$sendEnd!==false?substr($api,$sendStart,$sendEnd-$sendStart):'';
$commit=strpos($send,'$pdo->commit();');$publish=strpos($send,'kh_radio_realtime_publish($cid,$id);');
verify_radio_realtime($commit!==false&&$publish!==false&&$publish>$commit,'Redis publish must follow the durable MySQL commit');
verify_radio_realtime(str_contains($publisher,"['PUBLISH', 'khatyar:radio:events', \$payload]")&&str_contains($publisher,"['channel_id'=>\$channelId, 'message_id'=>\$messageId]"),'Redis payload must stay minimal');
verify_radio_realtime(str_contains($ws,"ws.send('{\"type\":\"radio_changed\"}')")&&!str_contains($ws,'audio_url'),'WebSocket cannot carry message metadata or audio URLs');
verify_radio_realtime(str_contains($ws,'redis.getDel(')&&str_contains($ws,'grantMatches(client.grant, payload.channel_id)'),'Ticket must be one-use and notifications channel-scoped');
verify_radio_realtime(str_contains($mobile,"op=realtime-ticket")&&str_contains($mobile,'radio_changed')&&str_contains($mobile,'op=poll-all')&&str_contains($mobile,'op=poll&channel_id='),'Foreground notification must use the existing cursor API');
verify_radio_realtime(str_contains($api,'radio_audio_url($id,(int)$u[\'id\'],$u)'),'Existing signed audio URL flow must remain');
echo "PASS MySQL commit ordering, minimal Redis hints, one-use scoped tickets, cursor API and signed audio contract\n";
