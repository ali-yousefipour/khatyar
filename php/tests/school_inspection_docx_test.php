<?php
require_once __DIR__.'/../lib/SchoolInspectionDocx.php';
function expect($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$row=['certificate_status'=>'معتبر','company_name'=>'نمونه','plate_two'=>'12','plate_letter'=>'ب','plate_three'=>'345','plate_region_code'=>'67','passenger_count'=>0,'violations'=>['سرنشین اضافی','عدم اعتبار معاینه فنی']];
$a=SchoolInspectionDocx::cells($row);
expect(count($a)===17,'17 columns');expect($a[0]==='نمونه'&&$a[4]==='✓'&&$a[7]==='۰','licensed mapping');expect($a[3]==='×'&&$a[6]==='×'&&$a[8]==='','no invented compliance');
$row['certificate_status']='ارائه نشد';$row['school_name']='مدرسه';$row['educational_district']='2';$a=SchoolInspectionDocx::cells($row);
expect($a[0]===''&&$a[14]==='مدرسه'&&$a[13]==='۲'&&$a[15]==='×','unlicensed mapping');
expect(!SchoolInspectionDocx::validTemplate('PK'),'reject other template');
echo "PASS school inspection Word mapping and template identity\n";
