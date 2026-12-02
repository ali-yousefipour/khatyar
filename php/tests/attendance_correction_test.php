<?php
require __DIR__.'/../app/api/attendance-correction.php';
function check($ok,$m){if(!$ok)throw new RuntimeException($m);}
function rejects(callable $f){try{$f();}catch(KhAttendanceCorrectionError $e){return true;}return false;}
check(KhAttendanceCorrection::dates('2024-02-28','2024-03-01')===['2024-02-28','2024-02-29','2024-03-01'],'leap day');
check(rejects(fn()=>KhAttendanceCorrection::dates('2024-02-30','2024-03-01')),'invalid date');
check(rejects(fn()=>KhAttendanceCorrection::dates('2024-01-01','2024-04-01')),'range');
check(rejects(fn()=>KhAttendanceCorrection::pair('2024-01-01','24:00','14:00',false)),'invalid time');
check(rejects(fn()=>KhAttendanceCorrection::pair('2024-01-01','09:00','09:00',false)),'zero duration');
check(KhAttendanceCorrection::pair('2024-01-01','22:00','06:00',true)===['2024-01-01 22:00:00','2024-01-02 06:00:00'],'overnight');
check(rejects(fn()=>KhAttendanceCorrection::pair('2024-01-01','09:00','10:00',true)),'over 24 hours');
check(KhAttendanceCorrection::suggestion('2024-01-01','09:00','14:00',0)===['in_time'=>'09:00','out_time'=>'14:00','out_next_day'=>false],'zero variance');
for($i=0;$i<200;$i++){
 $r=KhAttendanceCorrection::suggestion('2024-01-01','22:00','06:00',10);
 [$ci,$co]=KhAttendanceCorrection::pair('2024-01-01',$r['in_time'],$r['out_time'],$r['out_next_day']);
 check(abs(strtotime($ci)-strtotime('2024-01-01 22:00:00'))<=600,'entry variance');
 check(abs(strtotime($co)-strtotime('2024-01-02 06:00:00'))<=600,'exit variance');
}
check(KhAttendanceCorrection::conflict([['check_in'=>'2024-01-01 09:00:00','check_out'=>'2024-01-01 14:00:00']],'2024-01-01 15:00:00','2024-01-01 16:00:00'),'existing day');
check(KhAttendanceCorrection::conflict([['check_in'=>'2023-12-31 22:00:00','check_out'=>null]],'2024-01-01 09:00:00','2024-01-01 14:00:00'),'open session');
check(!KhAttendanceCorrection::conflict([['check_in'=>'2023-12-31 22:00:00','check_out'=>'2024-01-01 06:00:00']],'2024-01-01 09:00:00','2024-01-01 14:00:00'),'nonoverlap');
check(rejects(fn()=>KhAttendanceCorrection::admin(['is_admin'=>1,'level'=>2])),'root only');
KhAttendanceCorrection::admin(['is_admin'=>1,'level'=>1]);
check(KhAttendanceCorrection::lineIds([1,'2',2])===[1,2],'unique line ids');
check(rejects(fn()=>KhAttendanceCorrection::lineIds([])),'empty lines');
check(rejects(fn()=>KhAttendanceCorrection::lineIds([1,0])),'invalid line');
check(rejects(fn()=>KhAttendanceCorrection::lineIds(range(1,101))),'line count limit');
for($i=0;$i<200;$i++){
 check(in_array(KhAttendanceCorrection::suggestedLine([2,4,6]),[2,4,6],true),'suggested line membership');
 check(KhAttendanceCorrection::suggestedLine([4])===4,'single line unchanged');
}
echo "PASS: attendance correction date, duration, variance, overlap, authorization and line selection contracts\n";

check(KhAttendanceCorrection::suggestion('2024-01-01','09:00','14:00',10,true,false)===['in_time'=>'08:50','out_time'=>'14:10','out_next_day'=>false],'fixed outward');
check(KhAttendanceCorrection::suggestion('2024-01-01','09:00','14:00',10,false,false)===['in_time'=>'09:00','out_time'=>'14:00','out_next_day'=>false],'no change when both unchecked');
for($i=0;$i<100;$i++){
 $r=KhAttendanceCorrection::suggestion('2024-01-01','09:00','14:00',10,true,true);
 check($r['in_time']>='08:50'&&$r['in_time']<='09:00'&&$r['out_time']>='14:00'&&$r['out_time']<='14:10','outward random bounds');
}
echo "PASS correction time option combinations\n";
