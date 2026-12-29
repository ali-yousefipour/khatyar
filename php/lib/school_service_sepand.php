<?php
/** Sepand source-of-truth import: never erase an existing value on an empty spreadsheet cell. */
function _ssv_sepand_schema(){
  static $ready=false;if($ready)return;
  Db::run("CREATE TABLE IF NOT EXISTS school_service_sepand_drivers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY, national_code VARCHAR(10) NOT NULL,
    request_id VARCHAR(30) NULL, first_name VARCHAR(120) NULL, last_name VARCHAR(160) NULL,
    gender VARCHAR(30) NULL, mobile VARCHAR(20) NULL, vin VARCHAR(40) NULL,
    plate_two VARCHAR(2) NULL, plate_letter VARCHAR(8) NULL, plate_three VARCHAR(3) NULL,
    plate_region_code VARCHAR(2) NULL, company_name VARCHAR(255) NULL,
    company_national_id VARCHAR(30) NULL, sepand_status VARCHAR(100) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_sepand_driver_nid(national_code),KEY idx_sepand_driver_vin(vin),
    KEY idx_sepand_driver_status(sepand_status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  Db::run("CREATE TABLE IF NOT EXISTS school_service_sepand_source_rows (
    id BIGINT AUTO_INCREMENT PRIMARY KEY, source_type VARCHAR(20) NOT NULL,
    row_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    record_key VARCHAR(120) NOT NULL, payload_json LONGTEXT NOT NULL,
    imported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_sepand_source_row(row_hash), KEY idx_sepand_source_record(source_type,record_key)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $existing=[];foreach(Db::all('SHOW COLUMNS FROM school_service_vehicles') as $column)$existing[(string)$column['Field']]=true;
  foreach([
    'sepand_vin'=>'VARCHAR(40) NULL','sepand_system'=>'VARCHAR(100) NULL',
    'sepand_tip'=>'VARCHAR(120) NULL','sepand_make_year'=>'VARCHAR(8) NULL',
    'sepand_capacity'=>'INT NULL','sepand_fuel_type'=>'VARCHAR(80) NULL',
    'sepand_engine_number'=>'VARCHAR(90) NULL','sepand_chassis_number'=>'VARCHAR(90) NULL',
    'sepand_insurance_number'=>'VARCHAR(100) NULL','sepand_driver_national_code'=>'VARCHAR(10) NULL',
    'sepand_student_national_code'=>'VARCHAR(10) NULL','sepand_company_national_id'=>'VARCHAR(30) NULL'
  ] as $column=>$definition){
    if(isset($existing[$column]))continue;
    try{Db::run("ALTER TABLE school_service_vehicles ADD COLUMN $column $definition");}
    catch(Throwable $e){if(strpos($e->getMessage(),'Duplicate column')===false&&strpos($e->getMessage(),'1060')===false)throw $e;}
  }
  $ready=true;
}
function _ssv_sepand_cell($row,$index){return _ssv_norm(_ssv_en($row[$index]??''));}
function _ssv_sepand_import($type,$file,$dryRun,$user=[]){
  if($type==='students')return _ssv_sepand_import_students($file,$dryRun,$user);
  if(!in_array($type,['drivers','vehicles'],true))Http::error('نوع فایل سپند نامعتبر است.',422);
  if(($file['size']??0)>12*1024*1024)Http::error('حجم فایل از ۱۲ مگابایت بیشتر است.',413);
  $sheets=_ssv_xlsx_rows($file);$rows=[];
  $required=$type==='drivers'?['شناسه درخواست','نام','نام خانوادگی','کد ملی','شماره موبایل','وضعیت']:['p1','p2_letter','p3','p4_iran','driver_national_code','vin','tip'];
  foreach($sheets as $sheet){if(!$sheet)continue;
    // XLSX parser keys are one-based Excel column positions; preserve those keys.
    $header=array_map(fn($value)=>trim((string)$value),$sheet[0]);
    foreach($required as $col){if(!in_array($col,$header,true))Http::error('ستون الزامی «'.$col.'» در فایل سپند وجود ندارد.',422);}
    $columns=array_flip($header);
    foreach(array_slice($sheet,1) as $row){if(count(array_filter($row,fn($v)=>trim((string)$v)!==''))>0)$rows[]=['cells'=>$row,'columns'=>$columns];}
  }
  if(!$rows)Http::error('فایل سپند ردیف اطلاعاتی ندارد.',422);
  if(count($rows)>25000)Http::error('حداکثر ۲۵ هزار ردیف در هر فایل مجاز است.',422);
  _ssv_tables();_ssv_sepand_schema();
  $pdo=Db::pdo();$created=0;$updated=0;$skipped=0;$errors=[];$seen=[];
  if(!$dryRun)$pdo->beginTransaction();
  try{
    foreach($rows as $i=>$source){
      $row=$source['cells'];$columns=$source['columns'];
      $get=fn($name)=>array_key_exists($name,$columns)?_ssv_sepand_cell($row,$columns[$name]):'';
      if($type==='drivers'){
        $nid=$get('کد ملی');if(!preg_match('/^\d{10}$/',$nid)){$errors[]='ردیف '.($i+2).': کد ملی نامعتبر';continue;}
        $data=['request_id'=>$get('شناسه درخواست'),'first_name'=>$get('نام'),'last_name'=>$get('نام خانوادگی'),'gender'=>$get('جنسیت'),'mobile'=>$get('شماره موبایل'),
          'vin'=>$get('شماره VIN'),'plate_two'=>$get('پلاک (دو رقم)'),'plate_letter'=>$get('پلاک (حرف)'),'plate_three'=>$get('پلاک (سه رقم)'),'plate_region_code'=>$get('پلاک (ایران)'),
          'company_name'=>$get('نام شرکت'),'company_national_id'=>$get('شناسه ملی شرکت'),'sepand_status'=>$get('وضعیت')];
        $table='school_service_sepand_drivers';$key='national_code';$value=$nid;
      }else{
        $p1=$get('p1');$letter=$get('p2_letter');$p3=$get('p3');$p4=$get('p4_iran');
        if(!preg_match('/^\d{2}$/',$p1)||$letter===''||!preg_match('/^\d{3}$/',$p3)||!preg_match('/^\d{2}$/',$p4)){$errors[]='ردیف '.($i+2).': پلاک نامعتبر';continue;}
        // Map by actual spreadsheet headers; `tip` is the displayed vehicle type.
        $data=['vehicle_type'=>$get('tip'),'vehicle_color'=>$get('color'),'sepand_driver_national_code'=>$get('driver_national_code'),
          'sepand_vin'=>$get('vin'),'sepand_system'=>$get('system'),'sepand_tip'=>$get('tip'),'sepand_make_year'=>$get('make_year'),
          'sepand_capacity'=>ctype_digit($get('capacity'))?(int)$get('capacity'):null,'sepand_fuel_type'=>$get('fuel_type'),
          'sepand_engine_number'=>$get('engine_number'),'sepand_chassis_number'=>$get('chassis_number'),
          'sepand_insurance_number'=>$get('insurance_number'),'sepand_student_national_code'=>$get('student_national_code'),
          'sepand_company_national_id'=>$get('co_national_id')];
        $table='school_service_vehicles';$key='plate_two';$value=$p1;
      }
      $fingerprint=$type==='drivers'?$value:implode('|',[$p1,$letter,$p3,$p4]);
      $repeated=isset($seen[$fingerprint]);if($repeated)$skipped++;$seen[$fingerprint]=true;
      $existing=$type==='drivers'?Db::one("SELECT id FROM $table WHERE national_code=?",[$value]):Db::one('SELECT id FROM school_service_vehicles WHERE plate_two=? AND plate_letter=? AND plate_three=? AND plate_region_code=?',[$p1,$letter,$p3,$p4]);
      if(!$repeated){if($existing)$updated++;else$created++;}
      if($dryRun)continue;
      $json=json_encode($row,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
      $hash=hash('sha256',$type.'|'.$fingerprint.'|'.$json);
      Db::run('INSERT IGNORE INTO school_service_sepand_source_rows(source_type,row_hash,record_key,payload_json) VALUES(?,?,?,?)',[$type,$hash,$fingerprint,$json]);
      if($existing){
        // Ignore missing cells rather than clearing information from previous imports or manual edits.
        $data=array_filter($data,fn($v)=>$v!==null&&$v!=='');
        if($data){$assign=implode(',',array_map(fn($k)=>"$k=?",array_keys($data)));Db::run("UPDATE $table SET $assign WHERE id=?",[...array_values($data),(int)$existing['id']]);}
      }else{
        if($type==='drivers')$data=['national_code'=>$nid]+$data;
        else $data=['plate_two'=>$p1,'plate_letter'=>$letter,'plate_three'=>$p3,'plate_region_code'=>$p4]+$data;
        $cols=implode(',',array_keys($data));$markers=implode(',',array_fill(0,count($data),'?'));
        Db::run("INSERT INTO $table ($cols) VALUES ($markers)",array_values($data));
      }
    }
    if(!$dryRun)$pdo->commit();
  }catch(Throwable $e){if(!$dryRun&&$pdo->inTransaction())$pdo->rollBack();throw $e;}
  return ['ok'=>true,'type'=>$type,'preview'=>$dryRun,'rows'=>count($rows),'created'=>$created,'updated'=>$updated,'duplicates'=>$skipped,'invalid'=>count($errors),'errors'=>array_slice($errors,0,60)];
}
route('POST','/api/school-service/sepand-import/{type}',function($p,$b,$u){
  _ssv_need($u,'import');return _ssv_sepand_import((string)$p['type'],$_FILES['file']??null,!empty($_GET['preview']),$u);
});
route('GET','/api/school-service/sepand-drivers',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();_ssv_sepand_schema();
  $page=max(1,(int)($_GET['page']??1));$limit=max(10,min(100,(int)($_GET['page_size']??25)));$search=_ssv_norm($_GET['search']??'');$status=_ssv_norm($_GET['status']??'');$where=['1=1'];$args=[];
  if($search!==''){$where[]='(national_code LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR mobile LIKE ? OR vin LIKE ?)';for($j=0;$j<5;$j++)$args[]='%'.$search.'%';}
  if($status!==''){$where[]='sepand_status=?';$args[]=$status;}
  $sql=implode(' AND ',$where);$total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_sepand_drivers WHERE $sql",$args)['n']??0);
  $sortColumns=['name'=>'first_name','national_code'=>'national_code','mobile'=>'mobile','vin'=>'vin','status'=>'sepand_status','id'=>'id'];
  $sortExpr=$sortColumns[(string)($_GET['sort_by']??'id')]??'id';
  $sortDir=strtolower((string)($_GET['sort_dir']??'desc'))==='asc'?'ASC':'DESC';
  $items=Db::all("SELECT * FROM school_service_sepand_drivers WHERE $sql ORDER BY $sortExpr $sortDir,id DESC LIMIT $limit OFFSET ".(($page-1)*$limit),$args);
  return ['items'=>$items,'total'=>$total,'page'=>$page,'pages'=>max(1,(int)ceil($total/$limit))];
});
/** Application history is distinct from the unique driver profile and field inspections. */
route('GET','/api/school-service/sepand-drivers/{national_code}/history',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();_ssv_sepand_schema();
  $nid=_ssv_en((string)$p['national_code']);
  if(!preg_match('/^\d{10}$/',$nid))Http::error('کد ملی معتبر نیست.',422);
  $driver=Db::one('SELECT id,national_code,first_name,last_name,sepand_status FROM school_service_sepand_drivers WHERE national_code=?',[$nid]);
  if(!$driver)Http::error('پرونده راننده پیدا نشد.',404);
  $records=Db::all("SELECT payload_json,imported_at FROM school_service_sepand_source_rows WHERE source_type='drivers' AND record_key=? ORDER BY id DESC LIMIT 200",[$nid]);
  $history=[];foreach($records as $record){$raw=json_decode($record['payload_json'],true);if(!is_array($raw))continue;
    $history[]=['request_id'=>(string)($raw[1]??''),'status'=>(string)($raw[14]??''),
      'vin'=>(string)($raw[7]??''),'plate_two'=>(string)($raw[8]??''),'plate_letter'=>(string)($raw[9]??''),
      'plate_three'=>(string)($raw[10]??''),'plate_region_code'=>(string)($raw[11]??''),
      'company_name'=>(string)($raw[12]??''),'imported_at'=>$record['imported_at']];
  }
  usort($history,fn($a,$b)=>(int)$b['request_id']<=>(int)$a['request_id']);
  return ['driver'=>$driver,'requests'=>$history,'count'=>count($history)];
});
/** Inspection records are event logs; vehicle metadata is never duplicated per inspection. */
route('GET','/api/school-service/sepand-vehicles/{id}/inspections',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();_ssv_sepand_schema();
  $vehicle=Db::one('SELECT id,plate_two,plate_letter,plate_three,plate_region_code FROM school_service_vehicles WHERE id=?',[(int)$p['id']]);
  if(!$vehicle)Http::error('پرونده خودرو یافت نشد.',404);
  $history=Db::all("SELECT i.id,i.violation_date,i.violation_time,i.created_at,i.description,
    s.name school_name,c.name company_name,
    (SELECT COUNT(*) FROM school_service_inspection_violations iv WHERE iv.inspection_id=i.id) violation_count
    FROM school_service_inspections i
    LEFT JOIN school_service_schools s ON s.id=i.school_id
    LEFT JOIN school_service_companies c ON c.id=i.company_id
    WHERE i.plate_two=? AND i.plate_letter=? AND i.plate_three=? AND i.plate_region_code=?
    ORDER BY i.id DESC LIMIT 200",[$vehicle['plate_two'],$vehicle['plate_letter'],$vehicle['plate_three'],$vehicle['plate_region_code']]);
  return ['vehicle'=>$vehicle,'inspections'=>$history,'count'=>count($history)];
});


/** Stream the large student export so 28k+ rows do not become a large PHP array. */
function _ssv_sepand_student_rows($file){
  if(!class_exists('ZipArchive')||!class_exists('XMLReader'))Http::error('امکان خواندن امن و جریانی فایل Excel روی سرور فعال نیست.',500);
  if(!$file||($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)Http::error('فایل Excel دریافت نشد.',422);
  if(($file['size']??0)>12*1024*1024)Http::error('حجم فایل از ۱۲ مگابایت بیشتر است.',413);
  $zip=new ZipArchive();if($zip->open($file['tmp_name'])!==true)Http::error('فایل Excel معتبر نیست.',422);
  try{
    $shared=[];$sharedXml=$zip->getFromName('xl/sharedStrings.xml');
    if($sharedXml!==false){$sx=@simplexml_load_string($sharedXml,'SimpleXMLElement',LIBXML_NONET);if($sx){$ns=$sx->getDocNamespaces(true);$sx->registerXPathNamespace('m',$ns['']??'http://schemas.openxmlformats.org/spreadsheetml/2006/main');foreach($sx->xpath('//m:si') as $item){$item->registerXPathNamespace('m',$ns['']??'http://schemas.openxmlformats.org/spreadsheetml/2006/main');$parts=$item->xpath('.//m:t');$shared[]=implode('',array_map('strval',$parts?:[]));}}}
    $wbXml=$zip->getFromName('xl/workbook.xml');$relXml=$zip->getFromName('xl/_rels/workbook.xml.rels');
    $wb=$wbXml!==false?@simplexml_load_string($wbXml,'SimpleXMLElement',LIBXML_NONET):false;
    $rels=$relXml!==false?@simplexml_load_string($relXml,'SimpleXMLElement',LIBXML_NONET):false;
    if(!$wb||!$rels)Http::error('ساختار برگه‌های فایل Excel معتبر نیست.',422);
    $wbNs=$wb->getDocNamespaces(true);$wb->registerXPathNamespace('m',$wbNs['']??'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
    $relNs=$rels->getDocNamespaces(true);$rels->registerXPathNamespace('r',$relNs['']??'http://schemas.openxmlformats.org/package/2006/relationships');
    $targets=[];foreach($rels->Relationship as $rel)$targets[(string)$rel['Id']]=(string)$rel['Target'];
    foreach($wb->xpath('//m:sheets/m:sheet') as $sheet){
      $rid=(string)$sheet->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships')['id'];$target=$targets[$rid]??'';$target=ltrim($target,'/');if($target!==''&&strpos($target,'xl/')!==0)$target='xl/'.$target;
      $sheetXml=$target!==''?$zip->getFromName($target):false;if($sheetXml===false)continue;
      $reader=new XMLReader();if(!$reader->XML($sheetXml,'UTF-8',LIBXML_NONET))continue;
      $columns=null;
      while($reader->read()){
        if($reader->nodeType!==XMLReader::ELEMENT||$reader->localName!=='row')continue;
        $rowNumber=(int)$reader->getAttribute('r');$rowXml=$reader->readOuterXML();if($rowXml==='')continue;
        $rowNode=@simplexml_load_string($rowXml,'SimpleXMLElement',LIBXML_NONET);if(!$rowNode)continue;
        $rowNs=$rowNode->getDocNamespaces(true);$rowNamespace=$rowNs['']??'';if($rowNamespace!=='')$rowNode->registerXPathNamespace('m',$rowNamespace);$cellPath=$rowNamespace!==''?'./m:c':'./c';$cells=[];
        foreach($rowNode->xpath($cellPath)?:[] as $cell){if($rowNamespace!=='')$cell->registerXPathNamespace('m',$rowNamespace);$ref=(string)$cell['r'];if(!preg_match('/^([A-Z]+)\d+$/',$ref,$match))continue;$index=0;foreach(str_split($match[1]) as $letter)$index=$index*26+(ord($letter)-64);$type=(string)$cell['t'];$value='';$v=$cell->xpath($rowNamespace!==''?'./m:v':'./v');
          if($type==='s')$value=$shared[(int)($v[0]??-1)]??'';
          elseif($type==='inlineStr'){$parts=$cell->xpath($rowNamespace!==''?'.//m:is//m:t':'.//is//t');$value=implode('',array_map('strval',$parts?:[]));}
          elseif($v)$value=(string)$v[0];
          $cells[$index]=$value;
        }
        if(!$cells)continue;
        if($columns===null){$headers=[];foreach($cells as $index=>$value)$headers[$index]=trim((string)$value);$columns=array_flip($headers);$required=['student_national_code','parent_mobile_number','school_code','school_name'];foreach($required as $name)if(!array_key_exists($name,$columns)){ $reader->close();Http::error('ستون الزامی «'.$name.'» در فایل دانش‌آموزان سپند وجود ندارد.',422); }continue;}
        if(count(array_filter($cells,fn($value)=>trim((string)$value)!==''))>0)yield ['row_number'=>$rowNumber?:0,'cells'=>$cells,'columns'=>$columns,'sheet'=>(string)$sheet['name']];
      }
      $reader->close();
      if($columns===null)Http::error('برگهٔ فایل دانش‌آموزان سربرگ قابل شناسایی ندارد.',422);
    }
  }finally{$zip->close();}
}
function _ssv_sepand_import_students($file,$dryRun,$user){
  _ssv_need($user,'import');
  $required=['student_national_code','parent_mobile_number','school_code','school_name'];
  $optional=['address','gender','grade','service_request_status','watchful','service_type','close_service','exceptional_student','tavan_yab','car_type','co_national_id','driver_national_code'];
  $labels=['student_national_code'=>'کد ملی دانش‌آموز','parent_mobile_number'=>'همراه ولی','address'=>'نشانی','gender'=>'جنسیت','grade'=>'پایه','service_request_status'=>'وضعیت درخواست سرویس','watchful'=>'وضعیت مراقب','service_type'=>'نوع سرویس','close_service'=>'وضعیت سرویس نزدیک','exceptional_student'=>'دانش‌آموز استثنایی','tavan_yab'=>'توان‌یاب','car_type'=>'نوع خودرو','school_code'=>'کد مدرسه','school_name'=>'نام مدرسه','co_national_id'=>'شناسه ملی شرکت','driver_national_code'=>'کد ملی راننده'];
  $preview=(bool)$dryRun;$total=0;$created=0;$updated=0;$duplicates=0;$invalid=0;$errors=[];$duplicateRows=[];$seen=[];$batch=[];$maxRows=35000;$mapped=[];if(!$preview&&function_exists('set_time_limit'))@set_time_limit(300);
  $pdo=Db::pdo();if(!$preview)$pdo->beginTransaction();
  $flush=function()use(&$batch,&$created,&$updated,&$duplicates,&$duplicateRows,&$seen,$preview,$pdo){if(!$batch)return;
    $codes=array_values(array_unique(array_column($batch,'national_code')));$existing=[];
    foreach(array_chunk($codes,300) as $part){$marks=implode(',',array_fill(0,count($part),'?'));foreach(Db::all("SELECT national_code FROM school_service_sepand_students WHERE national_code IN ($marks)",$part) as $row)$existing[(string)$row['national_code']]=true;}
    $insert=[];foreach($batch as $row){if(isset($seen[$row['national_code']]))continue;$seen[$row['national_code']]=true;if(isset($existing[$row['national_code']])){$duplicates++;if(count($duplicateRows)<2000)$duplicateRows[]='برگهٔ '.$row['sheet'].'، ردیف '.$row['row_number'].': رکورد از قبل موجود بود و دست‌نخورده باقی ماند';continue;}$created++;$insert[]=$row;}
    if(!$preview){
      foreach(array_chunk($insert,80) as $part){$fields=['national_code',...array_keys($part[0]['data'])];$values=[];$groups=[];foreach($part as $row){$data=['national_code'=>$row['national_code'],'parent_mobile_number'=>$row['data']['parent_mobile_number']]+array_diff_key($row['data'],['parent_mobile_number'=>true]);$groups[]='('.implode(',',array_fill(0,count($fields),'?')).')';foreach($fields as $field)$values[]=$data[$field]??'';}
        Db::run('INSERT IGNORE INTO school_service_sepand_students ('.implode(',',$fields).') VALUES '.implode(',',$groups),$values);
      }
    }
    $batch=[];
  };
  try{
    foreach(_ssv_sepand_student_rows($file) as $source){$mapped=$source['columns'];$total++;if($total>$maxRows)Http::error('حداکثر ۳۵ هزار ردیف دانش‌آموز در هر فایل مجاز است.',422);$row=$source['cells'];$columns=$source['columns'];$get=fn($key)=>array_key_exists($key,$columns)?_ssv_sepand_cell($row,$columns[$key]):'';
      $nationalCode=$get('student_national_code');$mobile=$get('parent_mobile_number');$mobile=preg_replace('/\D+/','',_ssv_en($mobile));if(str_starts_with($mobile,'0098'))$mobile='0'.substr($mobile,4);elseif(str_starts_with($mobile,'98')&&strlen($mobile)===12)$mobile='0'.substr($mobile,2);elseif(strlen($mobile)===10&&str_starts_with($mobile,'9'))$mobile='0'.$mobile;
      $reason='';if(!preg_match('/^\d{10}$/D',$nationalCode))$reason='کد ملی دانش‌آموز باید ۱۰ رقم باشد';elseif(!preg_match('/^09\d{9}$/D',$mobile))$reason='شماره همراه ولی معتبر نیست';elseif($get('school_code')===''||$get('school_name')==='')$reason='کد و نام مدرسه باید تکمیل باشد';
      if($reason!==''){$invalid++;if(count($errors)<2000)$errors[]='برگهٔ '.(string)$source['sheet'].'، ردیف '.(int)$source['row_number'].': '.$reason;continue;}
      if(isset($seen[$nationalCode])||array_filter($batch,fn($x)=>$x['national_code']===$nationalCode)){$duplicates++;if(count($duplicateRows)<2000)$duplicateRows[]='برگهٔ '.$source['sheet'].'، ردیف '.$source['row_number'].': شناسهٔ دانش‌آموز در همین فایل تکرار شده است';continue;}
      $data=['parent_mobile_number'=>$mobile];foreach($optional as $key)$data[$key]=$get($key);
      foreach(['address'=>700,'gender'=>30,'grade'=>80,'service_request_status'=>100,'watchful'=>80,'service_type'=>100,'close_service'=>80,'exceptional_student'=>80,'tavan_yab'=>80,'car_type'=>100,'school_code'=>80,'school_name'=>255,'co_national_id'=>30,'driver_national_code'=>10] as $key=>$limit)$data[$key]=function_exists('mb_substr')?mb_substr($data[$key],0,$limit,'UTF-8'):substr($data[$key],0,$limit);
      $batch[]=['national_code'=>$nationalCode,'data'=>$data,'cells'=>$row];if(count($batch)>=500)$flush();
    }
    $flush();if(!$preview)$pdo->commit();
  }catch(Throwable $e){if(!$preview&&$pdo->inTransaction())$pdo->rollBack();throw $e;}
  return ['ok'=>true,'type'=>'students','preview'=>$preview,'rows'=>$total,'created'=>$created,'updated'=>$updated,'duplicates'=>$duplicates,'duplicate_rows'=>$duplicateRows,'duplicate_row_count'=>$duplicates,'invalid'=>$invalid,'errors'=>$errors,'error_count'=>$invalid,'mapped_columns'=>array_map(fn($key)=>['source'=>$key,'label'=>$labels[$key]??$key],array_values(array_filter(array_merge($required,$optional),fn($key)=>array_key_exists($key,$mapped))))];
}
route('GET','/api/school-service/sepand-students',function($p,$b,$u){
  _ssv_need($u,'view');$page=max(1,(int)($_GET['page']??1));$limit=max(10,min(100,(int)($_GET['page_size']??25)));$search=_ssv_norm($_GET['search']??'');$status=_ssv_norm($_GET['status']??'');$grade=_ssv_norm($_GET['grade']??'');$school=_ssv_norm($_GET['school']??'');$where=['1=1'];$args=[];
  if($search!==''){$where[]='(s.national_code LIKE ? OR s.parent_mobile_number LIKE ? OR s.school_name LIKE ? OR s.school_code LIKE ? OR s.driver_national_code LIKE ?)';for($i=0;$i<5;$i++)$args[]='%'.$search.'%';}
  if($status!==''){$where[]='s.service_request_status=?';$args[]=$status;}if($grade!==''){$where[]='s.grade=?';$args[]=$grade;}if($school!==''){$where[]='s.school_code=?';$args[]=$school;}
  $filter=implode(' AND ',$where);$total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_sepand_students s WHERE $filter",$args)['n']??0);$sortColumns=['national_code'=>'s.national_code','mobile'=>'s.parent_mobile_number','school'=>'s.school_name','grade'=>'s.grade','status'=>'s.service_request_status','id'=>'s.id'];$sort=$sortColumns[(string)($_GET['sort_by']??'id')]??'s.id';$direction=strtolower((string)($_GET['sort_dir']??'desc'))==='asc'?'ASC':'DESC';
  $items=Db::all("SELECT s.id,s.national_code,s.parent_mobile_number,s.address,s.gender,s.grade,s.service_request_status,s.watchful,s.service_type,s.close_service,s.exceptional_student,s.tavan_yab,s.car_type,s.school_code,s.school_name,s.co_national_id,s.driver_national_code,s.updated_at,sc.id school_id,sc.name matched_school_name,d.first_name driver_first_name,d.last_name driver_last_name,d.mobile driver_mobile,v.id service_vehicle_id,v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code,v.vehicle_type service_vehicle_type FROM school_service_sepand_students s LEFT JOIN school_service_schools sc ON sc.code=s.school_code LEFT JOIN school_service_sepand_drivers d ON d.national_code=s.driver_national_code LEFT JOIN school_service_vehicles v ON v.id=(SELECT MIN(v2.id) FROM school_service_vehicles v2 WHERE v2.sepand_student_national_code=s.national_code) WHERE $filter ORDER BY $sort $direction,s.id DESC LIMIT $limit OFFSET ".(($page-1)*$limit),$args);
  return ['items'=>$items,'total'=>$total,'page'=>$page,'pages'=>max(1,(int)ceil($total/$limit))];
});
route('GET','/api/school-service/sepand-students/export',function($p,$b,$u){
  _ssv_need($u,'report');$search=_ssv_norm($_GET['search']??'');$status=_ssv_norm($_GET['status']??'');$grade=_ssv_norm($_GET['grade']??'');$school=_ssv_norm($_GET['school']??'');$where=['1=1'];$args=[];
  if($search!==''){$where[]='(national_code LIKE ? OR parent_mobile_number LIKE ? OR school_name LIKE ? OR school_code LIKE ? OR driver_national_code LIKE ?)';for($i=0;$i<5;$i++)$args[]='%'.$search.'%';}if($status!==''){$where[]='service_request_status=?';$args[]=$status;}if($grade!==''){$where[]='grade=?';$args[]=$grade;}if($school!==''){$where[]='school_code=?';$args[]=$school;}
  $rows=Db::all('SELECT national_code,parent_mobile_number,school_name,school_code,grade,gender,service_request_status,service_type,car_type,driver_national_code FROM school_service_sepand_students WHERE '.implode(' AND ',$where).' ORDER BY school_name,grade,national_code LIMIT 35000',$args);$writer=new XlsxWriter(['کد ملی دانش‌آموز','شماره همراه ولی','مدرسه','کد مدرسه','پایه','جنسیت','وضعیت درخواست سرویس','نوع سرویس','نوع خودرو','کد ملی راننده']);foreach($rows as $row)$writer->addRow(array_values($row));$writer->output('گزارش_دانش‌آموزان_سپند.xlsx','دانش‌آموزان سپند');
});
