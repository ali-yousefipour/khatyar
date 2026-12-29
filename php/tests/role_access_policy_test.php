<?php
require_once __DIR__.'/../lib/RoleAccess.php';
function expect_access($expected,$actual,string $case): void {
  if($expected!==$actual)throw new RuntimeException('Role access mismatch: '.$case);
}
$user=['role_id'=>7,'is_admin'=>1];
expect_access(true,RoleAccess::allows($user,'attreport','view',null,null,null),'unconfigured roles retain current default');
$legacy=[7=>['attreport']];
expect_access(true,RoleAccess::allows($user,'attreport','edit',null,$legacy,null),'legacy grant retains edit compatibility');
expect_access(false,RoleAccess::allows($user,'monthlyworkreport','view',null,$legacy,null),'legacy item deny');
$viewOnly=[7=>['items'=>['attreport'=>['view'=>true,'edit'=>false]],'tabs'=>['attreport'=>['daily'=>['view'=>true,'edit'=>false],'work'=>['view'=>false,'edit'=>false]]]]];
expect_access(true,RoleAccess::allows($user,'attreport','view','daily',$legacy,$viewOnly),'daily view');
expect_access(false,RoleAccess::allows($user,'attreport','edit','daily',$legacy,$viewOnly),'daily edit denied');
expect_access(false,RoleAccess::allows($user,'attreport','view','work',$legacy,$viewOnly),'work tab denied');
expect_access(true,RoleAccess::allows($user,'attreport','edit','work',null,[7=>['items'=>['attreport'=>['view'=>true,'edit'=>true]],'tabs'=>['attreport'=>['work'=>['view'=>true,'edit'=>true]]]]]),'work finalization requires its explicit edit grant');
expect_access(false,RoleAccess::allows($user,'attreport','view','unknown',$legacy,$viewOnly),'unknown tab denied');
expect_access(false,RoleAccess::allows($user,'attreport','view','daily',$legacy,['__invalid_all'=>true]),'invalid config fails closed');
expect_access(true,RoleAccess::validConfig($viewOnly),'valid detailed grant accepted');
expect_access(false,RoleAccess::validConfig([7=>['items'=>['attreport'=>['view'=>false,'edit'=>true]]]]),'edit cannot exceed view');
expect_access(false,RoleAccess::validConfig([7=>['tabs'=>['attreport'=>['daily'=>['view'=>1,'edit'=>false]]]]]),'non-boolean access denied');
expect_access(['item'=>'attreport','tab'=>'daily','action'=>'edit'],RoleAccess::attendanceRoute('POST','/api/admin/attendance-punch',[]),'punch mutation route');
expect_access(['item'=>'attreport','tab'=>'work','action'=>'view'],RoleAccess::attendanceRoute('GET','/api/admin/shift-report/export',[]),'work export view route');
expect_access(['item'=>'attreport','tab'=>'work','action'=>'edit'],RoleAccess::attendanceRoute('POST','/api/admin/shift-report/finalization',[]),'work finalization mutation route');
expect_access(['item'=>'attreport','tab'=>'absent','action'=>'view'],RoleAccess::attendanceRoute('GET','/api/admin/shift-report/range',['finding_view'=>'absence_grouped']),'absence tab route');
expect_access(['item'=>'attreport','tab'=>'vehicle','action'=>'view'],RoleAccess::attendanceRoute('GET','/api/admin/shift-report/vehicle-duty',[]),'vehicle tab route');
expect_access(null,RoleAccess::attendanceRoute('GET','/api/admin/staff-attendance',[]),'separate attendance item remains separate');
echo "PASS role item/tab view-edit policy and attendance route mapping\n";
