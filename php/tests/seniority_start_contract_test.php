<?php
// Regression guard: employment start and seniority remain independent sources.
// This test does not connect to the production database or mutate files.
$root=dirname(__DIR__);
$panel=file_get_contents($root.'/tools/panel_source.jsx');
$routes=file_get_contents($root.'/lib/routes.php');
$entry=file_get_contents($root.'/app/index.php');
$report=file_get_contents($root.'/lib/UserFullReport.php');
$checks=[
  'create form exposes employment start separately'=>str_contains($panel,'<label>تاریخ شروع به کار (اختیاری)</label>'),
  'create form exposes seniority separately'=>str_contains($panel,'<label>تاریخ شروع سنوات (اختیاری)</label>'),
  'edit form exposes both dates separately'=>str_contains($panel,'value={edit.employment_start_date||""}') && str_contains($panel,'value={edit.seniority_start||""}') && !str_contains($panel,'seniority_start:v,employment_start_date:v'),
  'report exports single canonical date'=>str_contains($report,"'seniority_start'=>'شروع سنوات'") && !str_contains($report,"'employment_start_date'=>'شروع همکاری'"),
  'report filters use canonical date'=>str_contains($report,"'employment_start_from'=>['seniority_start','>=']"),
  'create persists independent dates'=>str_contains($routes,'birth_date,seniority_start,employment_start_date,must_change_pw') && str_contains($routes,'$seniorityDate, $employmentStartDate'),
  'update validates employment start independently'=>str_contains($entry,"$"."body['employment_start_date']=$"."normalize($"."body['employment_start_date'],'شروع به کار')"),
  'update preserves seniority independently'=>str_contains($entry,"$"."body['seniority_start']=$"."normalize($"."body['seniority_start'],'شروع سنوات')") && !str_contains($entry,"$"."body['employment_start_date'] = $"."canonical;"),
  'historical seniority ledger remains untouched'=>!str_contains($entry,'UPDATE personnel_seniority') && !str_contains($routes,'UPDATE personnel_seniority_months')
];
foreach($checks as $name=>$ok){if(!$ok){fwrite(STDERR,"FAIL: $name\n");exit(1);}}
echo "Seniority date source/compatibility contract checks passed (".count($checks).").\n";
