<?php
/** Presentation settings only: routing, recipients and authentication stay unchanged. */
class BalePresentation {
  public static function variables(): array {return ['text','title','body','reference','user_name','personnel_code','date','time','station_name','shift_name','entry_time','exit_time','delay_minutes','request_status','manager_name','description'];}
  private static function validTemplate(string $template): bool {
    if(mb_strlen($template)>3000)return false;
    $remaining=preg_replace('/\{\{[a-zA-Z0-9_]+\}\}|\{[a-zA-Z0-9_]+\}/u','',$template);
    if(strpbrk($remaining,'{}')!==false)return false;
    preg_match_all('/\{\{?([a-zA-Z0-9_]+)\}\}?/u',$template,$matches);
    foreach($matches[1] as $key)if(!in_array($key,self::variables(),true))return false;
    return strpos($template,'{{')!==false || strpos($template,'{text}')!==false;
  }
  public static function validate(array $settings): void {
    if(array_key_exists('bale_builtin_menu',$settings)){
      if(!is_array($settings['bale_builtin_menu']))throw new InvalidArgumentException('تنظیمات منوی اصلی معتبر نیست.');
      foreach($settings['bale_builtin_menu'] as $key=>$enabled)if(!in_array($key,['register','profile','help','disconnect'],true)||!is_bool($enabled))throw new InvalidArgumentException('گزینه منوی اصلی معتبر نیست.');
    }
    if (isset($settings['bale_notification_rules'])) {
      $rules=$settings['bale_notification_rules'];
      if (!is_array($rules) || count($rules)>60) throw new InvalidArgumentException('حداکثر ۶۰ قالب اعلان مجاز است.');
      foreach ($rules as $key=>$rule) {
        if (!preg_match('/^[a-z][a-z0-9_]{0,59}$/D',(string)$key) || !is_array($rule)) throw new InvalidArgumentException('شناسه قالب اعلان معتبر نیست.');
        if (isset($rule['enabled']) && !is_bool($rule['enabled'])) throw new InvalidArgumentException('وضعیت قالب باید بله یا خیر باشد.');
        $template=$rule['template']??'{text}';
        if (!is_string($template) || !self::validTemplate($template)) throw new InvalidArgumentException('قالب باید شامل {text} باشد و حداکثر ۳۰۰۰ نویسه داشته باشد.');
        if (!self::validTemplate($template)) throw new InvalidArgumentException('متغیر قالب ناشناخته است.');
      }
    }
    if (array_key_exists('bale_menu_columns',$settings) && !in_array($settings['bale_menu_columns'],[1,2,3],true)) throw new InvalidArgumentException('تعداد ستون منو باید بین ۱ تا ۳ باشد.');
  }
  public static function render(string $text,array $data,array $rules): ?string {
    // Retry bodies are already rendered and must never acquire a second header/footer.
    if (!empty($data['bale_rendered']) || ($data['target_type']??'')==='bale_cron_retry') return $text;
    $keys=[$data['bale_event']??null,$data['type']??null,$data['item']??null,$data['target_type']??null];
    $rule=null;
    foreach ($keys as $key) if ($key!==null && isset($rules[$key])) {$rule=$rules[$key];break;}
    if (!$rule) return $text;
    if (array_key_exists('enabled',$rule) && $rule['enabled']===false) return null;
    $template=$rule['template']??'{text}';
    if (!is_string($template) || !self::validTemplate($template)) return $text;
    $parts=explode("\n",$text,2);
    $values=['{text}'=>$text,'{title}'=>(string)($data['title']??$parts[0]),'{body}'=>(string)($data['body']??($parts[1]??'')),'{reference}'=>(string)($data['report_id']??$data['request_id']??$data['target_id']??'')];
    $replacements=[];foreach(self::variables() as $key){$value=$values['{'.$key.'}']??$data[$key]??'';if(!is_scalar($value))$value='';$replacements['{{'.$key.'}}']=(string)$value;$replacements['{'.$key.'}']=(string)$value;}
    $result=strtr($template,$replacements);return mb_strlen($result)>4096?$text:$result;
  }
}
