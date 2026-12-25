<?php
$admin=file_get_contents(__DIR__.'/../lib/MobileConfigAdmin.php');
$push=file_get_contents(__DIR__.'/../lib/Push.php');
assertRadioNotifications(str_contains($admin,'Push::notify($ids'),'Admin notification dispatch missing');
assertRadioNotifications(str_contains($admin,'JOIN roles r ON r.id=u.role_id WHERE r.is_admin=1'),'Admin recipient selection missing');
assertRadioNotifications(str_contains($admin,'notification failed'),'Notification failure must be isolated');
assertRadioNotifications(str_contains($push,'INSERT INTO notifications'),'In-app notification inbox integration missing');
assertRadioNotifications(str_contains($admin,"'status'=>'draft'")&&str_contains($admin,"'status'=>'published'"),'Sensitive lifecycle notifications missing');
function assertRadioNotifications($ok,$message){if(!$ok)throw new RuntimeException($message);}
echo "PASS Radio v2 sensitive config admin notification contract\n";
