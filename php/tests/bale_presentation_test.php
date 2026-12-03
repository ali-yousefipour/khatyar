<?php
require __DIR__.'/../lib/BalePresentation.php';
function verify($condition,$name){if(!$condition)throw new RuntimeException($name);echo "PASS $name\n";}
$rules=['attendance'=>['enabled'=>true,'template'=>"خطیار\n{text}\n#{reference}"],'presence_check'=>['enabled'=>false,'template'=>'{text}']];
BalePresentation::validate(['bale_notification_rules'=>$rules,'bale_menu_columns'=>2]);
verify(BalePresentation::render('اصل پیام',['item'=>'attendance','target_id'=>7],$rules)==="خطیار\nاصل پیام\n#7",'Persian text and reference preserved');
verify(BalePresentation::render('اصل پیام',['type'=>'presence_check','item'=>'attendance'],$rules)===null,'specific event overrides category');
verify(BalePresentation::render('اصل پیام',['bale_rendered'=>true,'item'=>'attendance'],$rules)==='اصل پیام','durable retry does not reapply template');
verify(BalePresentation::render('اصل پیام',['target_type'=>'bale_cron_retry'],$rules)==='اصل پیام','legacy cron retry does not reapply template');
verify(BalePresentation::render('اصل پیام',[],$rules)==='اصل پیام','unconfigured message unchanged');
verify(BalePresentation::render('{body}',['item'=>'attendance'],$rules)==="خطیار\n{body}\n#",'replacement content is never interpreted as a template');
foreach ([['bale_menu_columns'=>4],['bale_notification_rules'=>['attendance'=>['template'=>'بدون متن اصلی']]],['bale_notification_rules'=>['attendance'=>['template'=>'{text}{secret}']]],['bale_notification_rules'=>['attendance'=>['enabled'=>'false']]]] as $bad){
  try{BalePresentation::validate($bad);throw new RuntimeException('invalid settings accepted');}catch(InvalidArgumentException $expected){echo "PASS invalid settings rejected\n";}
}
