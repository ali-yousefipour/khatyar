<?php
/** Presentation settings only: routing, recipients and authentication stay unchanged. */
class BalePresentation {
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
        if (!is_string($template) || mb_strlen($template)>3000 || strpos($template,'{text}')===false) throw new InvalidArgumentException('قالب باید شامل {text} باشد و حداکثر ۳۰۰۰ نویسه داشته باشد.');
        if (preg_match('/\{(?!text\}|title\}|body\}|reference\})[^{}]*\}/u',$template)) throw new InvalidArgumentException('متغیر قالب ناشناخته است.');
      }
    }
    if (array_key_exists('bale_menu_columns',$settings) && !in_array($settings['bale_menu_columns'],[1,2,3],true)) throw new InvalidArgumentException('تعداد ستون منو باید بین ۱ تا ۳ باشد.');
  }
  public static function render(string $text,array $data,array $rules): ?string {
    // Retry bodies are already rendered and must never acquire a second header/footer.
    if (!empty($data['bale_rendered']) || ($data['target_type']??'')==='bale_cron_retry') return $text;
    $keys=[$data['type']??null,$data['item']??null,$data['target_type']??null];
    $rule=null;
    foreach ($keys as $key) if ($key!==null && isset($rules[$key])) {$rule=$rules[$key];break;}
    if (!$rule) return $text;
    if (array_key_exists('enabled',$rule) && $rule['enabled']===false) return null;
    $template=$rule['template']??'{text}';
    if (!is_string($template) || strpos($template,'{text}')===false) return $text;
    $parts=explode("\n",$text,2);
    return strtr($template,['{text}'=>$text,'{title}'=>(string)($data['title']??$parts[0]),'{body}'=>(string)($data['body']??($parts[1]??'')),'{reference}'=>(string)($data['target_id']??'')]);
  }
}
