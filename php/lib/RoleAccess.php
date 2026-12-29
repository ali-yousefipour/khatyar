<?php
/** Role-scoped panel access with backwards compatibility for role_perms. */
final class RoleAccess {
  public static function validConfig($config): bool {
    if(!is_array($config)||count($config)>500)return false;
    foreach($config as $role=>$roleConfig){
      if(!ctype_digit((string)$role)||(int)$role<1||!is_array($roleConfig)||array_diff(array_keys($roleConfig),['items','tabs']))return false;
      $items=$roleConfig['items']??[];$tabs=$roleConfig['tabs']??[];
      if(!is_array($items)||count($items)>128||!is_array($tabs)||count($tabs)>128)return false;
      foreach($items as $item=>$grant){
        if(!preg_match('/^[a-z][a-z0-9_-]{0,40}$/',(string)$item)||!is_array($grant)||array_diff(array_keys($grant),['view','edit'])||!is_bool($grant['view']??null)||!is_bool($grant['edit']??null)||(!empty($grant['edit'])&&!$grant['view']))return false;
      }
      foreach($tabs as $item=>$itemTabs){
        if(!preg_match('/^[a-z][a-z0-9_-]{0,40}$/',(string)$item)||!is_array($itemTabs)||count($itemTabs)>64)return false;
        foreach($itemTabs as $tab=>$grant){
          if(!preg_match('/^[a-z][a-z0-9_-]{0,40}$/',(string)$tab)||!is_array($grant)||array_diff(array_keys($grant),['view','edit'])||!is_bool($grant['view']??null)||!is_bool($grant['edit']??null)||(!empty($grant['edit'])&&!$grant['view']))return false;
        }
      }
    }
    return true;
  }

  public static function allows(array $user,string $item,string $action='view',?string $tab=null,?array $legacy=null,?array $access=null): bool {
    if(!in_array($action,['view','edit'],true))return false;
    $role=(string)($user['role_id']??'');
    $legacyConfigured=is_array($legacy)&&array_key_exists($role,$legacy);
    $legacyItems=$legacyConfigured&&is_array($legacy[$role])?$legacy[$role]:[];
    $legacyAllowed=!$legacyConfigured||in_array($item,$legacyItems,true);
    if(is_array($access)&&array_key_exists('__invalid_all',$access))return false;
    $roleAccess=is_array($access)&&array_key_exists($role,$access)?$access[$role]:null;
    if($roleAccess!==null&&!is_array($roleAccess))return false;
    $itemGrants=is_array($roleAccess['items']??null)?$roleAccess['items']:[];
    $itemGrant=is_array($itemGrants[$item]??null)?$itemGrants[$item]:null;
    if($itemGrant!==null&&array_key_exists('view',$itemGrant)&&!is_bool($itemGrant['view']))return false;
    if($itemGrant!==null&&array_key_exists('edit',$itemGrant)&&!is_bool($itemGrant['edit']))return false;
    $view=$itemGrant!==null&&array_key_exists('view',$itemGrant)?$itemGrant['view']:$legacyAllowed;
    $edit=$itemGrant!==null&&array_key_exists('edit',$itemGrant)?$itemGrant['edit']:$legacyAllowed;
    if(!$view||($action==='edit'&&!$edit))return false;
    if($tab===null)return true;
    if($item==='attreport'&&!in_array($tab,['daily','work','incomplete','absent','vehicle'],true))return false;
    if($item==='attreport'&&$action==='edit'&&!in_array($tab,['daily','work'],true))return false;
    if(!preg_match('/^[a-z][a-z0-9_-]{0,40}$/',$tab))return false;
    $tabGroups=is_array($roleAccess['tabs']??null)?$roleAccess['tabs']:[];
    $itemTabs=is_array($tabGroups[$item]??null)?$tabGroups[$item]:[];
    $tabGrant=is_array($itemTabs[$tab]??null)?$itemTabs[$tab]:null;
    if($tabGrant===null)return true;
    if(array_key_exists('view',$tabGrant)&&!is_bool($tabGrant['view']))return false;
    if(array_key_exists('edit',$tabGrant)&&!is_bool($tabGrant['edit']))return false;
    $tabView=array_key_exists('view',$tabGrant)?$tabGrant['view']:$view;
    $tabEdit=array_key_exists('edit',$tabGrant)?$tabGrant['edit']:$edit;
    return $tabView&&($action!=='edit'||$tabEdit);
  }

  public static function need(array $user,string $item,string $action='view',?string $tab=null): void {
    $rows=Db::all("SELECT `key`,value FROM app_settings WHERE `key` IN ('role_perms','role_access')");
    $legacy=null;$access=null;
    foreach($rows as $row){
      $decoded=json_decode((string)($row['value']??''),true);
      if(($row['key']??'')==='role_perms')$legacy=is_array($decoded)?$decoded:[];
      if(($row['key']??'')==='role_access')$access=is_array($decoded)?$decoded:['__invalid_all'=>true];
    }
    if(!self::allows($user,$item,$action,$tab,$legacy,$access))
      Http::error('دسترسی لازم برای این بخش از گزارش تردد را ندارید.',403);
  }

  public static function attendanceRoute(string $method,string $path,array $query): ?array {
    $action=in_array($method,['GET','HEAD'],true)?'view':'edit';
    if($path==='/api/admin/attendance-report')return ['item'=>'attreport','tab'=>'daily','action'=>$action];
    if(in_array($path,[
      '/api/admin/shift-report','/api/admin/shift-report/export',
      '/api/admin/shift-report/organization-export','/api/admin/shift-report/progress',
      '/api/admin/shift-report/finalization',
    ],true))return ['item'=>'attreport','tab'=>'work','action'=>$action];
    if($path==='/api/admin/shift-report/range'){
      $finding=(string)($query['finding_view']??'');
      $tab=$finding==='incomplete_grouped'?'incomplete':($finding==='absence_grouped'?'absent':'work');
      return ['item'=>'attreport','tab'=>$tab,'action'=>$action];
    }
    if($path==='/api/admin/shift-report/vehicle-duty')return ['item'=>'attreport','tab'=>'vehicle','action'=>$action];
    if(in_array($path,[
      '/api/admin/attendance-gps-waiver','/api/admin/attendance-internet-waiver',
      '/api/admin/attendance-surplus/convert','/api/admin/attendance-surplus/reset',
      '/api/admin/attendance/recalculate','/api/admin/attendance-punch',
    ],true)||preg_match('~^/api/admin/attendance-punch/\d+$~',$path))
      return ['item'=>'attreport','tab'=>'daily','action'=>'edit'];
    if(in_array($path,['/api/admin/attendance-day-audit','/api/admin/attendance-day-requests','/api/admin/attendance-surplus/list'],true))
      return ['item'=>'attreport','tab'=>'daily','action'=>'view'];
    return null;
  }
}
