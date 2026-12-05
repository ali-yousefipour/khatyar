<?php
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
error_reporting(E_ALL);
register_shutdown_function(function () {
  $err = error_get_last();
  if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true)) {
    if (!headers_sent()) { http_response_code(500); header('Content-Type: application/json; charset=utf-8'); }
    while (ob_get_level() > 0) { @ob_end_clean(); }
    $debug = getenv('API_DEBUG') === '1'; $out = ['error' => 'خطای داخلی سرور'];
    if ($debug) { $out['detail'] = $err['message']; $out['file'] = basename($err['file']); $out['line'] = $err['line']; }
    echo json_encode($out, JSON_UNESCAPED_UNICODE);
  }
});
if (!headers_sent() && extension_loaded('zlib') && !ini_get('zlib.output_compression')) { @ob_start('ob_gzhandler'); }
$ROOT = __DIR__ . '/..';
require "$ROOT/lib/Db.php"; require "$ROOT/lib/Jwt.php"; require "$ROOT/lib/Http.php"; require "$ROOT/lib/Push.php"; require "$ROOT/lib/Sms.php"; require "$ROOT/lib/Bale.php"; require "$ROOT/lib/MessengerBots.php";
require "$ROOT/lib/ShiftCalc.php"; require "$ROOT/lib/Media.php"; require "$ROOT/lib/XlsxWriter.php"; require "$ROOT/lib/Backup.php";
if (is_file("$ROOT/lib/DeliveryQueue.php")) require "$ROOT/lib/DeliveryQueue.php";
if (is_file("$ROOT/lib/SubstituteShift.php")) require "$ROOT/lib/SubstituteShift.php";
$CONFIG = require "$ROOT/config.php";
if (method_exists('Db', 'installApiExceptionHandler') && strpos($_SERVER['REQUEST_URI'] ?? '', '/api') === 0) Db::installApiExceptionHandler();
// A reused hosting .env may still point at the previous virtual host.
// The new application's canonical URL must follow the verified HTTP host.
if (strtolower((string)($_SERVER['HTTP_HOST'] ?? '')) === 'khat-yar.ir') $CONFIG['public_url'] = 'https://khat-yar.ir';
header('X-Content-Type-Options: nosniff'); header('X-Frame-Options: SAMEORIGIN'); header("Content-Security-Policy: frame-ancestors 'self'"); header('Referrer-Policy: strict-origin-when-cross-origin');
header('Permissions-Policy: camera=(self), microphone=(self), geolocation=(self)'); header('Cross-Origin-Resource-Policy: same-origin');
if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
if (strpos($_SERVER['REQUEST_URI'] ?? '', '/api') === 0) header('Cache-Control: no-store, max-age=0');
$allowed = array_filter([$CONFIG['public_url'] ?: 'https://khat-yar.ir', 'https://admin.yousefipour.ir']); $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowed, true)) header('Access-Control-Allow-Origin: ' . $origin); header('Vary: Origin'); header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Access-Token, X-Requested-With'); header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
$method = $_SERVER['REQUEST_METHOD']; $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH); $path = rtrim($path, '/'); if ($path === '') $path = '/';
$apiRequestStart = microtime(true);
register_shutdown_function(static function() use (&$apiRequestStart) {
  $ms=(int)round((microtime(true)-$apiRequestStart)*1000);
  $threshold=max(200,(int)(getenv('KHATYAR_SLOW_API_MS') ?: 1200));
  if ($ms < $threshold) return;
  $path=parse_url((string)($_SERVER['REQUEST_URI']??''),PHP_URL_PATH) ?: '/';
  // Exclude user IDs, credentials and query parameters from timing logs.
  $method=(string)($_SERVER['REQUEST_METHOD']??'GET');
  $status=http_response_code();
  error_log('slow_api method='.$method.' route='.$path.' status='.$status.' elapsed_ms='.$ms);
});

// Explicit browser interaction only. This path performs no SQL and cannot
// revive an expired lease. Ordinary reads, polling and renewals never touch it.
if ($path === '/api/session/web-activity' && $method==='POST') {
  $token=Http::bearer();
  $payload=$token?Jwt::verify($token,$CONFIG['jwt_secret']):null;
  $activity=json_decode((string)file_get_contents('php://input',false,null,0,256),true);
  $age=is_array($activity)&&is_int($activity['age_seconds']??null)?$activity['age_seconds']:0;
  if(!is_array($payload)||!Jwt::webIdleTouch($payload,$CONFIG['jwt_secret'],$age))Http::error('نشست مرورگر منقضی شده است؛ دوباره وارد شوید.',401);
  Http::json(['ok'=>true,'idle_timeout_seconds'=>Jwt::WEB_IDLE_SECONDS]);
}
// Liveness is PHP-only; readiness remains a real database check at /api/health.
if ($path === '/api/live' && in_array($method,['GET','HEAD'],true)) {
  header('Cache-Control: no-store, max-age=0');
  Http::json(['ok'=>true,'live'=>true]);
}
if ($path === '/health' || $path === '/api/health') {
  header('Cache-Control: no-store, max-age=0');
  $db_ok = false;
  try { Db::pdo(false)->query('SELECT 1'); $db_ok = true; }
  catch (Throwable $e) {
    if (method_exists('Db', 'capacityResponse')) Db::capacityResponse($e);
    error_log('health db unavailable type='.get_class($e).' driver_code='.(int)($e instanceof PDOException ? ($e->errorInfo[1] ?? 0) : 0));
  } finally { Db::releaseIdle(); }
  $siteV = '2.0.40'; $appV = '2.0.40';
  $releaseNotes = [
    'version' => '2.0.40',
    'title' => 'تغییرات نسخه ۲.۰.۴۰',
    'items' => [
      'اصلاح شمارنده اعلان‌ها، وضعیت خوانده‌شدن و جلوگیری از پاسخ‌های دیررس',
      'تولید محلی QR تحویل شیفت و ثبت اتمیک خروج و ورود با جلوگیری از تکرار',
      'تکمیل اطلاعات خطوط موقت و اعتبار خودرو در مسیرهای جزئیات راننده',
      'انتقال تاریخ شمسی و آب‌وهوا به بخش چپ کارت مشخصات و حذف فضای اضافه داشبورد',
      'حذف عنوان و شمارنده ابزارها و دسته‌بندی‌های داشبورد با حفظ مجوزهای دسترسی',
      'نوار یکپارچه جست‌وجو، ستاره طلایی موارد دلخواه و آیکون تنظیم ترتیب',
      'کنترل‌های آیکونی ولوم مثبت، شنود مجاز، محدودیت شیفت، بروزرسانی شبکه و راهنمای بی‌سیم در کنار انتخاب کانال',
      'رفع هم‌پوشانی متن نوار آمار داشبورد در فونت بزرگ و صفحهٔ باریک',
      'بهبود خوانایی، کنتراست، اندازهٔ هدف لمس و بازگشت از منوی کشویی',
      'حفظ مجوزهای ابزارها، علاقه‌مندی‌ها و ترتیب شخصی',
      'راهنمای جست‌وجوپذیر و نمایش فارسی ارقام بدون تغییر دادهٔ اصلی',
      'تفکیک خطای گزارش از فهرست خالی و نمایش وضعیت اطلاعات ذخیره‌شده',
      'کش محدود فهرست‌های مرجع با تفکیک حساب و نقش و بدون پایش تازه',
      'فشرده‌سازی تمام عکس‌های JPG به حداکثر ۱۲۰ کیلوبایت قبل از ارسال',
      'ذخیره اتمیک و صحت‌سنجی فایل تصاویر سرویس مدارس، ایستگاه و خودرو',
      'اعتبارسنجی رسید عکس و جلوگیری از پیام موفقیت زودهنگام',
      'پایداری مستقل صف تصویر راننده و کاهش ترافیک آپلود در اختلال شبکه',
      'کش امن عکس پرسنل و خودرو با تفکیک حساب و ابطال صحیح نسخه قدیمی',
      'اصلاح ارسال سلفی JPG و بازیابی رسید درخواست تردد دستی بدون ثبت تکراری',
      'افزایش مهلت نشست ورود اطلاعات اکسل به ۶۰ دقیقه',
      'حفظ صفرهای ابتدای کد ملی تاکسیران و اصلاح مکان‌نمای ورودی',
      'تفکیک اختلال واقعی ارتباط با سرور از خطاهای مقطعی و به‌روزرسانی فوری وضعیت صف',
      'ارسال باینری بومی JPG چک‌لیست با حفظ تصویر و شناسه صف و کنترل زمان انتظار',
      'رفع خطای تشخیص اینترنت و بازیابی ارسال چک‌لیست با همان شناسه و رسید معتبر',
      'حفظ همه تصاویر صف و محدودسازی مجموع حجم تصاویر مطابق سقف ارسال',
      'حذف فشرده‌سازی مجدد تصاویر معتبر در هاست',
      'ایمن‌سازی رسید درخواست‌ها و جلوگیری از ثبت تکراری یا تداخل حساب‌ها',
      'محدودسازی درخواست‌های هم‌زمان و اولویت ثبت حضور و احراز هویت',
      'بهبود اعتبارسنجی پاسخ سرور و مدیریت صف آفلاین و Retry-After',
      'بهینه‌سازی اسکن مرحله‌ای پاکسازی و مهاجرت تصاویر قدیمی',
      'راه‌اندازی یکپارچه بی‌سیم با یک درخواست سرور و بازیابی خودکار اتصال',
      'حذف عملیات ساخت و تغییر جداول از مسیرهای اجرایی بی‌سیم و کاهش کوئری‌های تکراری',
      'تفکیک وضعیت خاموش، در حال اتصال و آماده به کار و جلوگیری از ارسال قبل از همگام‌سازی',
      'تغییر خودکار دکمه حضور به ارسال برای درخواست آفلاین و بازگشت به وضعیت صحیح پس از دریافت رسید سرور',
      'جلوگیری از ثبت ورود و خروج تکراری با قفل عملیات و اصلاح callback اسلایدر',
      'اصلاح فراخوانی مشترک دوربین و گالری سرویس مدارس و آزادسازی دوربین در جابه‌جایی صفحات',
      'پایش محلی سریع‌تر زمان صحت‌سنجی، حفظ درخواست فوری و رفع رقابت شروع و توقف هشدار صوتی',
      'ممیزی یکپارچگی نشست و جلوگیری از انتقال پاسخ‌های دیررس حساب قبلی به حساب جدید',
      'حفظ خروج و ورود در صف آفلاین هنگام دریافت پاسخ ناموفق و جلوگیری از سبقت گرفتن جلسات بعدی',
      'تازه‌سازی اعتبار هویت آفلاین پس از تأیید نشست و کنترل پاسخ دیررس سرویس بی‌سیم',
      'اصلاح رفتار نگهبان GPS بعد از بازگشایی برنامه و جلوگیری از اعمال اعلان حساب قبلی',
      'بی‌سیم با فعال‌سازی دستی و فاصله دریافت سه ثانیه؛ توقف خودکار پس از رد مجوز شیفت',
      'ادغام پیام، اعلان و شمارنده‌ها در API دو دقیقه‌ای و کاهش استعلام فرمان تصویر به سی دقیقه',
      'ارسال موقعیت از یک مسیر هر ده دقیقه و پایش مشترک GPS و اینترنت هر سی دقیقه',
      'گزارش سلامت دستگاه هر سی دقیقه بدون درخواست مستقل سلامت API',
      'اعتبارسنجی نشست هر پانزده دقیقه و گزارش VPN هنگام تغییر یا هر بیست دقیقه',
      'کش Bootstrap نسخه‌دار و صف آفلاین با اولویت حضور و حداکثر ده عملیات در هر نوبت',
      'اصلاح ارتباط API، ارسال JPG به جای Base64، زمان‌بندی محلی شش صحت‌سنجی بر اساس شیفت و بهینه‌سازی صف آفلاین',
      'اصلاح محاسبه محلی کارکرد هنگام دریافت تأیید خروج از جلسه‌ای که قبلاً بسته شده است',
      'اصلاح تطبیق خروج‌های آفلاین با جلسه اصلی حضور و حفظ رسیدهای تکراری بدون تغییر کارکرد',
      'رفع مسدود شدن ورود جدید پس از خروج قدیمی، با استعلام معتبر وضعیت حضور از سرور',
      'جلوگیری از بسته شدن جلسه جدید بر اثر ارسال دیرهنگام خروج جلسه قبلی',
      'نمایش وضعیت نیازمند تطبیق، خطای موقت و رد نهایی در صف ارسال آفلاین',
      'حفظ درخواست‌های خروج و تصاویر تا دریافت رسید معتبر سرور و اصلاح زمان ثبت خروج خودکار',
      'رفع محدودیت زمانی ثابت در تطبیق صحت‌سنجی با جلسه معتبر حضور بر اساس زمان واقعی ثبت تصویر',
      'اعتبارسنجی ساختاری آفلاین کد ملی و شبا در وب و اندروید، ممیزی دسته‌ای اطلاعات بانکی کاربران',
      'رفع خطای اتصال و پخش بی‌سیم و بهبود مدیریت اتصال‌های دیتابیس',
      'تکرار هشدار صحت‌سنجی تا بازشدن ویزارد و اصلاح مهلت انجام آن',
      'استفاده از دوربین سیستمی گوشی و نمایش صحت‌سنجی انجام‌شده در صف ارسال',
      'حفظ ثبت ورود و تایمر هنگام خروج و بازگشت به صفحه ثبت حضور',
      'اصلاح انتقال درخواست‌های در انتظار و جدید به مسئول ثابت سیاست کاری',

      'رفع بسته‌شدن ویزارد بازدید سرویس مدارس هنگام انتقال از مرحله پلاک به مشخصات راننده و تخلفات',
      'افزودن فلاشر تمام‌صفحه با چراغ‌های سفید و زرد و دکمه توقف سریع در اندروید',
      'افزودن دزدگیر اندروید با تشخیص حرکت و جداشدن شارژر و توقف آژیر با رمز قفل خطیار',
      'بازطراحی داشبورد سرویس مدارس و تب‌های مدیریت، بهبود جستجوی مدارس و نمایش واکنش‌گرا',
      'بازطراحی پنل شکایات تاکسیرانان و بهبود ثبت، اعتبارسنجی، گردش کار و گزارش‌گیری',
      'هماهنگ‌سازی نسخه پنل وب و اندروید و آماده‌سازی انتشار امضاشده مایکت',
      'اصلاح راه‌اندازی دوربین پشت در صحت‌سنجی حضور و افزودن دوربین اصلی گوشی به‌عنوان روش جایگزین',
      'اصلاح کنترل دسترسی بی‌سیم بر اساس آخرین ورود و خروج و پخش پیام در پس‌زمینه',
      'اصلاح نمایش نیروهای زیرمجموعه بر اساس منطقه و ساعت ورود',
      'افزودن تاریخ شروع و پایان اشتغال با تقویم شمسی در مدیریت کاربران و اعتبارسنجی بازه اشتغال',
      'اعمال بازه اشتغال در گزارش تردد و محاسبه کارکرد و جلوگیری از احتساب روزهای خارج از قرارداد',
      'امکان بررسی و حذف اثر کسر کار بازه‌های GPS توسط مدیر مجاز همراه با ثبت سوابق و بروزرسانی گزارش',
      'اصلاح تجمیع دقایق کسر کار GPS و نمایش دقیق بازه‌ها، دلایل و شواهد در گزارش تردد',
      'نمایش روش واقعی ثبت ورود و خروج (GPS یا Wi-Fi) در کنار اطلاعات محل تردد',
      'بهبود رنگ‌بندی گزارش تردد برای جمعه‌ها، تعطیلات، غیبت‌ها و کسری کار',
      'تصحیح تقویم تعطیلات رسمی سال ۱۴۰۵ و جلوگیری از درج تعطیلات استانی و شهری به‌عنوان تعطیل سراسری',
      'جلوگیری از ثبت تکراری تعطیلات رسمی و محافظت از تعطیلات دستی هنگام همگام‌سازی تقویم',
      'اصلاح نمایش چارت مناطق و زیرمجموعه‌ها و عدم نمایش نیروهای غیرفعال',
      'اصلاح بارگذاری پنل بازدید سرویس مدارس و تنظیم مرکز اولیه نقشه بر مشهد',
      'بهبود بارگذاری اطلاعات تاریخ اشتغال و اطمینان از ذخیره صحیح آن در ویرایش کاربر',
      'اصلاح فرآیند باندل و انتشار فایل‌های پنل و کتابخانه‌های ضروری روی هاست',
    ],
    'download_url' => 'https://github.com/ali-yousefipour/khatyar-releases/releases/latest/download/khat-yar.apk',
    'release_url' => 'https://github.com/ali-yousefipour/khatyar-releases/releases/latest',
    'apk_asset' => 'khat-yar.apk',
  ];
  // A web server returning 200 while the database is unavailable is not healthy.
  // Deployment and monitoring must detect this instead of reporting success.
  Http::json([
    'ok' => $db_ok,
    'installed' => is_file("$ROOT/.installed"),
    'db' => $db_ok,
    'site_version' => $siteV,
    'app_version' => $appV,
    'api_build' => '2026-12-05-v2.0.40-uiux',
    'release_notes' => $releaseNotes,
  ], $db_ok ? 200 : 503);
}
if (strpos($path, '/api') !== 0) {
  // Public brochure pages are isolated from the authenticated admin shell and API.
  if ($method === 'GET' && in_array($path, ['/', '/index.php', '/features', '/about', '/faq', '/contact'], true)) {
    $seoRoutes = [
      '/' => ['خطیار | سامانه مدیریت هوشمند خطوط و ناوگان تاکسیرانی', 'خطیار سامانه مدیریت هوشمند خطوط تاکسیرانی، ناوگان، بازرسی، حضور و غیاب نیروها و گزارش‌های مدیریتی است.'],
      '/features' => ['امکانات خطیار | مدیریت خطوط، بازرسی و حضور و غیاب', 'با امکانات سامانه خطیار برای مدیریت خطوط تاکسیرانی، کنترل ناوگان، بازرسی میدانی، تردد پرسنل، سرویس مدارس و گزارش‌ها آشنا شوید.'],
      '/about' => ['درباره خطیار | سامانه مدیریت و نظارت تاکسیرانی', 'درباره سامانه خطیار، راهکار یکپارچه مدیریت عملیات، منابع انسانی، بازرسی و ناوگان تاکسیرانی بیشتر بدانید.'],
      '/faq' => ['سؤالات متداول خطیار | راهنمای سامانه', 'پاسخ سؤالات متداول درباره ورود به خطیار، دسترسی کاربران، امکانات سامانه و استفاده از نرم‌افزار اندروید.'],
      '/contact' => ['تماس با ما | پشتیبانی خطیار', 'راه‌های ارتباط با پشتیبانی خطیار و فرم ارسال پیام برای پرسش‌ها و پیشنهادهای مرتبط با سامانه.'],
    ];
    $canonicalPath = $path === '/index.php' ? '/' : $path;
    [$seoTitle, $seoDescription] = $seoRoutes[$canonicalPath];
    $canonical = 'https://khat-yar.ir' . $canonicalPath;
    $publicHtml = @file_get_contents(__DIR__ . '/landing.html');
    if ($publicHtml === false) { http_response_code(503); echo 'Public page unavailable'; exit; }
    // Make the requested page visible in the initial HTML, even without JavaScript.
    // The client script still enhances navigation and animations when available.
    $pageMarker = '<div class="page" data-page="' . $canonicalPath . '">';
    $activeMarker = '<div class="page active" data-page="' . $canonicalPath . '">';
    $publicHtml = str_replace($pageMarker, $activeMarker, $publicHtml);
    $escapeMeta = static fn(string $v):string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $publicHtml = preg_replace('~<title>.*?</title>~si', '<title>' . $escapeMeta($seoTitle) . '</title>', $publicHtml, 1);
    $publicHtml = preg_replace('~<meta name="description" content="[^"]*">~i', '<meta name="description" content="' . $escapeMeta($seoDescription) . '">', $publicHtml, 1);
    $seoTags = '<link rel="canonical" href="' . $escapeMeta($canonical) . '">'
      . '<meta name="robots" content="index,follow,max-image-preview:large">'
      . '<meta property="og:type" content="website">'
      . '<meta property="og:locale" content="fa_IR">'
      . '<meta property="og:site_name" content="خطیار">'
      . '<meta property="og:title" content="' . $escapeMeta($seoTitle) . '">'
      . '<meta property="og:description" content="' . $escapeMeta($seoDescription) . '">'
      . '<meta property="og:url" content="' . $escapeMeta($canonical) . '">'
      . '<meta property="og:image" content="https://khat-yar.ir/assets/khatyar-hero-emerald-v3.webp">'
      . '<meta name="twitter:card" content="summary_large_image">';
    $schema = [
      '@context' => 'https://schema.org',
      '@type' => 'WebSite',
      'name' => 'خطیار',
      'url' => 'https://khat-yar.ir/',
      'inLanguage' => 'fa-IR',
      'description' => $seoRoutes['/'][1],
      'publisher' => ['@type' => 'Organization', 'name' => 'گروه برنامه نویسی همیاران مشهد'],
    ];
    $seoTags .= '<script type="application/ld+json">' . json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
    $publicHtml = str_replace('</head>', $seoTags . '</head>', $publicHtml);
    // Allow only the exact inline brochure scripts (including JSON-LD).
    // No unsafe-inline JavaScript, eval, plugins or framing.
    $scriptSources = ["'self'"];
    if (preg_match_all('~<script\\b[^>]*>(.*?)</script>~si', $publicHtml, $inlineScripts)) {
      foreach ($inlineScripts[1] as $inlineCode) {
        if (trim($inlineCode) !== '') $scriptSources[] = "'sha256-" . base64_encode(hash('sha256', $inlineCode, true)) . "'";
      }
    }
    header("Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src " . implode(' ', $scriptSources) . "; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; upgrade-insecure-requests");
    header('Cache-Control: public, max-age=300');
    header('Content-Type: text/html; charset=utf-8');
    echo $publicHtml;
    exit;
  }
  // Standalone complaint-only portal, not part of staff administration.
  if ($method === 'GET' && $path === '/school-complaints-portal') {
    header('Cache-Control: no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow');
    header('Content-Type: text/html; charset=utf-8');
    readfile(__DIR__.'/school-complaints-portal.html');
    exit;
  }
  // Keep the original login/admin application unchanged; old bookmarks may use /panel.
  if ($method === 'GET' && in_array($path, ['/panel', '/login'], true)) {
    header('Cache-Control: no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow');
    header('Content-Type: text/html; charset=utf-8');
    readfile(__DIR__ . '/panel.html');
    exit;
  }
  if ($path === '/app' || $path === '/app.html') {
    header('X-Robots-Tag: noindex, nofollow');
    header('Cache-Control: no-cache, must-revalidate'); $html = @file_get_contents(__DIR__ . '/app.html');
    if ($html === false) { http_response_code(500); echo 'Web App unavailable'; exit; }
    $tag = '<script src="/assets/version-badge.js?v=20260905.12" defer></script>';
    if (stripos($html, '</head>') !== false) $html = preg_replace('~</head>~i', $tag . '</head>', $html, 1); else $html .= $tag;
    header('Content-Type: text/html; charset=utf-8'); echo $html; exit;
  }
  http_response_code(404); echo 'Not Found'; exit;
}
// IMPORTANT: do not reconcile substitute shifts in the global request bootstrap.
// It performs schema writes and scans request data, potentially blocking API calls.
// Reconciliation belongs to its dedicated workflow, not API authentication.
$routes = [];
function route($m, $p, $fn, $public = false, $minLevel = 99) { global $routes; $routes[] = compact('m', 'p', 'fn', 'public', 'minLevel'); }
function nid($v){ $s = preg_replace('/\D/', '', (string)$v); return $s === '' ? null : str_pad($s, 10, '0', STR_PAD_LEFT); }
// Configurable full user export; the same admin permission check applies to schema and download.
route('GET', '/api/admin/users/full-report-options', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/UserFullReport.php';
  UserFullReport::run([],false,(int)$user['id']);
}, false, 3);
route('POST', '/api/admin/users/full-report-export', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/UserFullReport.php';
  UserFullReport::run(is_array($body)?$body:[],false,(int)$user['id']);
}, false, 3);
// Named export presets: list, save, and delete enforce ownership and shared-editor authorization.
route('GET', '/api/admin/users/full-report-presets', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/UserFullReportPresets.php';
  return ['presets'=>UserFullReportPresets::listFor((int)$user['id'])];
}, false, 3);
route('POST', '/api/admin/users/full-report-presets', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/UserFullReportPresets.php';
  try{return UserFullReportPresets::save((int)$user['id'],!empty($user['is_admin']),(array)$body);}
  catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
  catch(DomainException $e){Http::error($e->getMessage(),403);}
}, false, 3);
route('DELETE', '/api/admin/users/full-report-presets/{id}', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/UserFullReportPresets.php';
  try{return UserFullReportPresets::remove((int)$user['id'],!empty($user['is_admin']),(int)$params['id']);}
  catch(DomainException $e){Http::error($e->getMessage(),403);}
}, false, 3);
// Regional chart uses live user roles and nearest eligible zone leadership.
// Explicit refresh does not alter manual graph links or operational approvals.
route('POST', '/api/admin/zones/{id}/sync-chart', static function($params,$body,$user) {
  require_once dirname(__DIR__).'/lib/ZoneChartSync.php';
  $raw=(string)($params['id']??'');
  if(!ctype_digit($raw)||(int)$raw<1)Http::error('شناسه منطقه نامعتبر است',422);
  return ZoneChartSync::synchronize((int)$raw);
}, false, 3);


/* گزارش تردد canonical: مالکیت punch بر اساس تاریخ ورود؛ قبل از route قدیمی ثبت می‌شود. */
route('GET', '/api/admin/attendance-report', function($p,$b,$u){
  require_once __DIR__ . '/api/admin-attendance-report-owned.php';
  $uid=(int)($_GET['user_id']??0);
  $from=trim($_GET['from']??''); $to=trim($_GET['to']??'');
  if(!$uid||!$from||!$to) Http::error('پرسنل و بازهٔ تاریخ را مشخص کنید',400);
  if(!Db::one('SELECT id FROM users WHERE id=? AND is_active=1',[$uid]))Http::error('پرسنل فعال یافت نشد',404);
  return attendance_report_owned_by_entry_date($uid,$from,$to);
}, false, 3);
// Waive one verified GPS deduction without deleting any original device event.
route('POST', '/api/admin/attendance-gps-waiver', function($p,$b,$u) {
  require_once __DIR__.'/../lib/GpsWorkIntervals.php';
  require_once __DIR__.'/api/admin-attendance-report-owned.php';
  $uid=(int)($b['user_id']??0);
  $jdate=trim((string)($b['jdate']??''));
  $start=trim((string)($b['start_at']??''));
  $end=trim((string)($b['end_at']??''));
  $reason=trim((string)($b['reason']??''));
  if($uid<=0 || !preg_match('/^1[34]\\d{2}-\\d{2}-\\d{2}$/',$jdate) ||
     !preg_match('/^20\\d{2}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}$/',$start) ||
     !preg_match('/^20\\d{2}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}$/',$end) ||
     strtotime($end)<=strtotime($start) || mb_strlen($reason)<5 || mb_strlen($reason)>500) {
       Http::error('بازه کسر کار یا علت لغو معتبر نیست',422);
  }
  if(_frozen_attendance_report($uid,$jdate,$jdate)!==null) Http::error('گزارش نهایی‌شده قابل تغییر نیست',409);
  $report=attendance_report_owned_by_entry_date($uid,$jdate,$jdate,true);
  $found=false;
  foreach(($report['days']??[]) as $day) {
    if(str_replace('/','-',(string)($day['jdate']??''))!==$jdate)continue;
    foreach(($day['gps_inactive_details']??[]) as $detail)
      if(($detail['start_at']??'')===$start && ($detail['end_at']??'')===$end)$found=true;
  }
  if(!$found) Http::error('این بازه دیگر در محاسبات کسر کار موجود نیست؛ گزارش را تازه‌سازی کنید',409);
  gps_work_waiver_schema();
  Db::run('INSERT INTO gps_work_waivers(user_id,start_at,end_at,reason,actor_id) VALUES(?,?,?,?,?)',
    [$uid,$start,$end,$reason,(int)$u['id']]);
  return ['ok'=>true,'removed_minutes'=>(int)ceil((strtotime($end)-strtotime($start))/60)];
}, false, 3);
route('POST', '/api/admin/attendance-internet-waiver', function($p,$b,$u) {
  require_once __DIR__.'/../lib/InternetWorkIntervals.php';
  require_once __DIR__.'/api/admin-attendance-report-owned.php';
  $uid=(int)($b['user_id']??0);$jdate=trim((string)($b['jdate']??''));
  $start=trim((string)($b['start_at']??''));$end=trim((string)($b['end_at']??''));$reason=trim((string)($b['reason']??''));
  if($uid<=0||!preg_match('/^1[34]\d{2}-\d{2}-\d{2}$/',$jdate)||
    !preg_match('/^20\d{2}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/',$start)||
    !preg_match('/^20\d{2}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/',$end)||
    strtotime($end)<=strtotime($start)||mb_strlen($reason)<5||mb_strlen($reason)>500)Http::error('بازه یا علت رفع کسر کار معتبر نیست',422);
  if(_frozen_attendance_report($uid,$jdate,$jdate)!==null)Http::error('گزارش نهایی‌شده قابل تغییر نیست',409);
  $report=attendance_report_owned_by_entry_date($uid,$jdate,$jdate,true);$found=false;
  foreach(($report['days']??[]) as $day){
    if(str_replace('/','-',(string)($day['jdate']??''))!==$jdate)continue;
    foreach(($day['internet_inactive_details']??[]) as $detail)if(($detail['start_at']??'')===$start&&($detail['end_at']??'')===$end)$found=true;
  }
  if(!$found)Http::error('بازه خاموشی اینترنت در گزارش تازه یافت نشد',409);
  internet_work_waiver_schema();
  Db::run('INSERT INTO internet_work_waivers(user_id,start_at,end_at,reason,actor_id) VALUES(?,?,?,?,?)',[$uid,$start,$end,$reason,(int)$u['id']]);
  return ['ok'=>true,'removed_minutes'=>(int)ceil((strtotime($end)-strtotime($start))/60)];
}, false, 3);
require __DIR__ . '/api/daily-performance-gps-separate.php'; require "$ROOT/lib/routes.php";
if (strpos($path,'/api/admin/attendance-correction/')===0) {
  if (!is_file(__DIR__.'/api/attendance-correction.php')) Http::error('ماژول اصلاح تردد هنوز آماده نیست',503);
  require_once __DIR__.'/api/attendance-correction.php';
}
 // Optional module must not break login, public settings or the whole API if
// FTP deployment uploads index.php before WorkContracts.php.
if (strpos($path,'/api/admin/work-contracts')===0) {
  if (is_file("$ROOT/lib/WorkContracts.php")) {
    require_once "$ROOT/lib/WorkContracts.php";
    WorkContracts::register();
  } else {
    error_log('work contracts module not deployed yet; skipping contract routes');
  }
} if (is_file("$ROOT/lib/presence_reverse_geocode.php")) require "$ROOT/lib/presence_reverse_geocode.php"; if (is_file("$ROOT/lib/subscription_invoice_routes.php")) require "$ROOT/lib/subscription_invoice_routes.php"; if (is_file("$ROOT/lib/complaints_routes_extra.php")) require "$ROOT/lib/complaints_routes_extra.php"; if (is_file("$ROOT/lib/school_complaints_routes.php")) require "$ROOT/lib/school_complaints_routes.php"; // Read a user's employment period directly from the authoritative table.
// This endpoint is independent of the variable-shaped admin/users list response.
$routes[] = [
  'm' => 'GET',
  'p' => '/api/admin/users/{id}/employment-period',
  'public' => false,
  'minLevel' => 3,
  'fn' => static function ($params, $body, $user) {
    $id=(int)($params['id']??0);
    if($id<=0) Http::error('شناسه کاربر معتبر نیست',422);
    $fields=Db::one("SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ('employment_start_date','employment_end_date')");
    if((int)($fields['n']??0)!==2) Http::error('ستون‌های تاریخ همکاری در پایگاه داده ایجاد نشده‌اند',503);
    $record=Db::one('SELECT id,seniority_start,COALESCE(NULLIF(seniority_start,\'\'),employment_start_date) AS employment_start_date,employment_end_date FROM users WHERE id=?',[$id]);
    if(!$record) Http::error('کاربر یافت نشد',404);
    return $record;
  }
];
$body = Http::body(false);
// Extend existing authenticated user routes without altering their authorization checks.
foreach ($routes as &$employmentRoute) {
  $routePath = (string)($employmentRoute['p'] ?? '');
  $routeMethod = (string)($employmentRoute['m'] ?? '');
  if (!preg_match('~(?:^|/)admin/users(?:/\\{id\\})?$~', $routePath)) continue;
  if (!in_array($routeMethod, ['GET','PUT'], true)) continue;
  $originalHandler = $employmentRoute['fn'];
  $employmentRoute['fn'] = static function($params,$body,$user) use ($originalHandler,$routeMethod,$routePath) {
    // Canonical write contract: seniority_start is authoritative; legacy
    // employment_start_date remains synchronized for older Android clients
    // and employment-window payroll calculations.
    if ($routeMethod === 'PUT' && isset($params['id']) && is_array($body)) {
      $hasSeniority = array_key_exists('seniority_start',$body);
      $hasLegacy = array_key_exists('employment_start_date',$body);
      if ($hasSeniority || $hasLegacy) {
        $normalize = static function($value): ?string {
          if ($value === null || trim((string)$value) === '') return null;
          $date = strtr(trim((string)$value),[
            '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4',
            '۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
            '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4',
            '٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9'
          ]);
          $date = str_replace('/','-',$date);
          if (!preg_match('/^1[34][0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/',$date)) Http::error('تاریخ شروع سنوات معتبر نیست',422);
          [$y,$m,$d]=array_map('intval',explode('-',$date));
          if ($d>IranCalendar::monthLength($y,$m)) Http::error('روز تاریخ شروع سنوات معتبر نیست',422);
          return $date;
        };
        $seniority = $hasSeniority ? $normalize($body['seniority_start']) : null;
        $legacy = $hasLegacy ? $normalize($body['employment_start_date']) : null;
        if ($hasSeniority && $hasLegacy && $seniority!==$legacy)
          Http::error('تاریخ شروع سنوات و فیلد قدیمی شروع همکاری متفاوت هستند',422);
        $canonical = $hasSeniority ? $seniority : $legacy;
        $body['seniority_start'] = $canonical;
        $body['employment_start_date'] = $canonical;
      }
    }
    $hasColumns = Db::one("SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ('employment_start_date','employment_end_date')");
    if ((int)($hasColumns['n'] ?? 0) !== 2) { if ($routeMethod === 'PUT' && is_array($body) && (array_key_exists('employment_start_date',$body)||array_key_exists('employment_end_date',$body))) Http::error('ستون‌های تاریخ همکاری در پایگاه داده ایجاد نشده‌اند؛ ابتدا اسکریپت مهاجرت اجرا شود',503); return $originalHandler($params,$body,$user); }
    if ($routeMethod === 'PUT' && isset($params['id']) && is_array($body)) {
      $updates=[];$values=[];
      foreach (['employment_start_date','employment_end_date'] as $field) {
        if (!array_key_exists($field,$body)) continue;
        $date=trim((string)($body[$field]??''));
        $date=str_replace('/','-',$date);
        if ($date!=='' && !preg_match('/^1[34][0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/',$date)) Http::error('تاریخ همکاری معتبر نیست',422);
        if ($date!=='') {
          [$year,$month,$day]=array_map('intval',explode('-',$date));
          if ($day>IranCalendar::monthLength($year,$month)) Http::error('روز تاریخ همکاری معتبر نیست',422);
        }
        $updates[]="$field=?";$values[]=$date?:null;
      }
      if ($updates) {
        $current=Db::one('SELECT employment_start_date,employment_end_date FROM users WHERE id=?',[(int)$params['id']]);
        $start=array_key_exists('employment_start_date',$body)?str_replace('/','-',trim((string)($body['employment_start_date']??''))):($current['employment_start_date']??null);
        $end=array_key_exists('employment_end_date',$body)?str_replace('/','-',trim((string)($body['employment_end_date']??''))):($current['employment_end_date']??null);
        if ($start && $end && strcmp($start,$end)>0) Http::error('تاریخ پایان همکاری قبل از شروع است',422);
        $values[]=(int)$params['id'];
      }
    }
    // Unified admin edit: core user fields, employment dates, and custom
    // values must be one transaction. Legacy PUT requests remain unchanged.
    if($routeMethod==='PUT' && isset($params['id']) && is_array($body)
       && array_key_exists('custom_values',$body)){
      $custom=$body['custom_values'];
      if(!is_array($custom)||count($custom)>400)Http::error('فیلدهای سفارشی نامعتبر هستند',422);
      foreach(array_keys($custom) as $key)
        if(!ctype_digit((string)$key)||(int)$key<1)Http::error('شناسه فیلد سفارشی نامعتبر است',422);
      $newPassword=(string)($body['new_password']??'');
      if($newPassword!==''&&(
        strlen($newPassword)<12||strlen($newPassword)>128||
        in_array($newPassword,['123456','12345678','123456789','password123'],true)))
        Http::error('رمز جدید باید بین ۱۲ تا ۱۲۸ کاراکتر و غیرقابل حدس باشد',422);
      $targetId=(int)$params['id'];
      if($targetId<1||!Db::one('SELECT id FROM users WHERE id=?',[$targetId]))
        Http::error('کاربر انتخابی یافت نشد',404);
      // The older update handler can create compatibility columns via ALTER.
      // DDL implicitly commits in MySQL, so reject incomplete migrations
      // before opening a transaction instead of risking a partial write.
      $required=['security_exempt'];
      foreach(['can_be_substitute','can_welfare','can_cultural','can_manage_temp_drivers',
                 'personnel_code','birth_date','rank_stars'] as $key)
        if(array_key_exists($key,$body))$required[]=$key;
      $marks=implode(',',array_fill(0,count($required),'?'));
      $existingCols=Db::all("SELECT column_name FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ($marks)",$required);
      if(count($existingCols)!==count($required))
        Http::error('ساختار اطلاعات کاربران نیازمند اجرای مهاجرت پایگاه داده است',503);
      $pdo=Db::pdo();
      if($pdo->inTransaction())Http::error('عملیات ذخیره هم‌زمان مجاز نیست',409);
      $pdo->beginTransaction();
      try{
        $result=$originalHandler($params,$body,$user);
        _save_custom_values($targetId,$custom,false);
        if(!empty($updates))Db::run('UPDATE users SET '.implode(',',$updates).' WHERE id=?',$values);
        if($newPassword!=='')Db::run('UPDATE users SET password_hash=?,must_change_pw=1 WHERE id=?',
          [password_hash($newPassword,PASSWORD_BCRYPT),$targetId]);
        $pdo->commit();
        return $result;
      }catch(Throwable $error){
        if($pdo->inTransaction())$pdo->rollBack();
        error_log('Unified admin user save rolled back: '.get_class($error));
        Http::error('ذخیره کامل اطلاعات کاربر انجام نشد؛ تغییرات بازگردانده شدند',503);
      }
    }
    $result = $originalHandler($params,$body,$user);
    if (!empty($updates)) Db::run('UPDATE users SET '.implode(',',$updates).' WHERE id=?',$values);
    if ($routeMethod === 'GET' && is_array($result)) {
      // User listing endpoints may return a plain array or wrap records in data/users/items/rows.
      $ids=[];
      $collect=function($node) use (&$collect,&$ids) {
        if(!is_array($node))return;
        if(isset($node['id']) && (isset($node['username']) || isset($node['first_name']) || isset($node['role_id'])))$ids[(int)$node['id']]=true;
        foreach($node as $child)if(is_array($child))$collect($child);
      };
      $collect($result);
      if($ids){
        $lookup=[];
        foreach(array_chunk(array_keys($ids),300) as $chunk){
          $marks=implode(',',array_fill(0,count($chunk),'?'));
          foreach(Db::all('SELECT id,employment_start_date,employment_end_date FROM users WHERE id IN ('.$marks.')',$chunk) as $record)$lookup[(int)$record['id']]=$record;
        }
        $decorate=function(&$node) use (&$decorate,$lookup){
          if(!is_array($node))return;
          if(isset($node['id']) && isset($lookup[(int)$node['id']]) && (isset($node['username'])||isset($node['first_name'])||isset($node['role_id'])))$node=array_merge($node,$lookup[(int)$node['id']]);
          foreach($node as &$child)if(is_array($child))$decorate($child);
          unset($child);
        };
        $decorate($result);
      }
    }
    return $result;
  };
}
unset($employmentRoute);
// Apply employment window to the primary attendance API irrespective of live/frozen source.
foreach($routes as &$attendanceRoute){
  if(($attendanceRoute['m']??'')!=='GET' || !preg_match('~(?:^|/)admin/attendance-report$~',(string)($attendanceRoute['p']??'')))continue;
  $originalAttendanceHandler=$attendanceRoute['fn'];
  $attendanceRoute['fn']=static function($params,$body,$user) use($originalAttendanceHandler){
    require_once dirname(__DIR__).'/lib/EmploymentAttendance.php';
    $report=$originalAttendanceHandler($params,$body,$user);
    if(!is_array($report))return $report;
    $target=(int)($_GET['user_id']??0);
    return $target>0?kh_filter_attendance_employment($report,$target,(string)($_GET['from']??''),(string)($_GET['to']??'')):$report;
  };
}
unset($attendanceRoute);
// The team endpoint must follow the same server-side regional responsibility
// rules as zone leadership. Replace the legacy roster without changing auth.
foreach ($routes as &$teamRoute) {
  if (($teamRoute['m']??'')==='GET' && ($teamRoute['p']??'')==='/api/my/team') {
    $teamRoute['fn']=static function($params,$body,$user) {
      require_once dirname(__DIR__).'/lib/RegionalTeam.php';
      return RegionalTeam::response($user);
    };
  }
}
unset($teamRoute);
// Only forms endpoints need the schema adapter. Do not traverse the entire
// route collection or load the forms migration on every login, dashboard,
// attendance, radio or Android polling request.
if (preg_match('~^/api/(?:admin/(?:forms(?:/.*)?|form-submit)|public/forms(?:/.*)?)$~', $path)) {
  if(is_file("$ROOT/lib/KhatyarFormsSchema.php"))
    require_once "$ROOT/lib/KhatyarFormsSchema.php";
  foreach($routes as &$formsRoute) {
    $formsPath=(string)($formsRoute['p']??'');
    if(!preg_match('~^/api/(?:admin/(?:forms(?:/.*)?|form-submit)|public/forms(?:/.*)?)$~',$formsPath))continue;
    $formsOriginal=$formsRoute['fn'];
    $formsRoute['fn']=static function($params,$body,$user)use($formsOriginal){
      if(!class_exists('KhatyarFormsSchema')) Http::error('ماژول ساختار فرم‌ها هنوز روی سرور نصب نشده است',503);
      KhatyarFormsSchema::ensure();
      return $formsOriginal($params,$body,$user);
    };
  }
  unset($formsRoute);
}
// Reserve pending substitutes and expose confirmed leave/coverage to the shift calendar.
if (is_file("$ROOT/lib/LeaveSubstituteCoverage.php")) {
  require_once "$ROOT/lib/LeaveSubstituteCoverage.php";
  LeaveSubstituteCoverage::register($routes);
}
$inboxHandlers=[];
foreach ($routes as $candidate) {
  if ($candidate['m']==='GET' && !$candidate['public'] && (int)$candidate['minLevel']===99 && in_array($candidate['p'], ['/api/my/notifications','/api/my/messages','/api/my/unread-counts'], true)) $inboxHandlers[$candidate['p']]=$candidate['fn'];
}
if (count($inboxHandlers)===3) route('GET','/api/my/inbox-sync',static function($p,$b,$u)use($inboxHandlers){
  $notifications=$inboxHandlers['/api/my/notifications']($p,$b,$u);
  $messages=Db::all('SELECT m.id,m.title,m.created_at,mr.read_at FROM message_recipients mr JOIN messages m ON m.id=mr.message_id WHERE mr.user_id=? ORDER BY m.created_at DESC LIMIT 100',[(int)$u['id']]);
  $counts=$inboxHandlers['/api/my/unread-counts']($p,$b,$u);
  $counts['notifications']=(int)($notifications['unread']??0);
  return ['notifications'=>$notifications,'messages'=>$messages,'unread_counts'=>$counts];
});
// The mobile bootstrap uses only explicitly whitelisted, user-scoped GET handlers.
$mobileBootstrapMap=['app_config'=>'/api/my/app-config','app_items'=>'/api/my/app-items','school_access'=>'/api/school-service/access','lines'=>'/api/my/lines','shift_schedule'=>'/api/my/shift-schedule','checkin_config'=>'/api/my/checkin-config','profile'=>'/api/me/full-profile'];
$mobileBootstrapHandlers=[];
foreach ($routes as $candidate) {
  if ($candidate['m']!=='GET'||$candidate['public']||(int)$candidate['minLevel']!==99)continue;
  $key=array_search($candidate['p'],$mobileBootstrapMap,true);
  if($key!==false)$mobileBootstrapHandlers[$key]=$candidate['fn'];
}
if(count($mobileBootstrapHandlers)===count($mobileBootstrapMap))route('GET','/api/my/mobile-bootstrap',static function($p,$b,$u)use($mobileBootstrapHandlers){
  $data=[];$oldGet=$_GET;
  try{
    foreach($mobileBootstrapHandlers as $key=>$handler){
      $_GET=$oldGet;
      if($key==='shift_schedule')$_GET['scope']='current-month';
      $data[$key]=$handler([],[],$u);
    }
  }finally{$_GET=$oldGet;}
  return ['schema_version'=>1,'user_id'=>(int)$u['id'],'revision'=>hash('sha256',json_encode($data,JSON_INVALID_UTF8_SUBSTITUTE)),'generated_at'=>time(),'data'=>$data];
});
foreach ($routes as $r) {
  if ($r['m'] !== $method) continue; $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $r['p']) . '$#'; if (!preg_match($regex, $path, $mm)) continue; $params = array_filter($mm, 'is_string', ARRAY_FILTER_USE_KEY); $user = null;
  try {
  if (!$r['public']) {
    $tok = Http::bearer(); $payload = $tok ? Jwt::verify($tok, $GLOBALS['CONFIG']['jwt_secret']) : null;
    if (is_array($payload) && ($payload['t'] ?? '') === 'sc') {
      // Scoped tokens cannot authorize any organizational API endpoint.
      if (strpos($path,'/api/school-complaints/') !== 0)
        Http::error('توکن اختصاصی فقط برای شکایات سرویس مدارس مجاز است',403);
      if (!function_exists('sc_operator_auth'))
        Http::error('ماژول کاربران شکایات نصب نشده است',503);
      $user=sc_operator_auth($payload);
      Http::$currentToken=$tok;
    } else {
    // Keep bootstrap authentication independent of newly deployed helper methods.
    // Legacy access tokens have no type claim; refresh/image tokens have explicit types.
    $isMediaToken = is_array($payload) && ($payload['t'] ?? '') === 'media';
    if ($isMediaToken) {
      $mediaPath = $_GET['path'] ?? null;
      if ($method !== 'GET' || $path !== '/api/media' || !is_string($mediaPath) ||
          !isset($payload['path_hash']) || !is_string($payload['path_hash']) ||
          !hash_equals($payload['path_hash'], hash('sha256', $mediaPath))) {
        Http::error('توکن تصویر نامعتبر است', 401);
      }
    } elseif (!is_array($payload) || ($payload['t'] ?? 'a') !== 'a') {
      Http::error('توکن منقضی یا نامعتبر است', 401);
    }
    Http::$currentToken = $tok;
    // Optional user columns differ across older shared-host installations.
    // Hydrate the existing user row without referencing optional columns in SQL;
    // their absence must not break every authenticated API request.
    $user = Db::one("SELECT u.*,r.title AS role_title,r.level,r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?", [$payload['sub']]);
    if (!$user || !$user['is_active']) Http::error('کاربر نامعتبر', 401); $dt = $payload['dt'] ?? 'web'; $tokenDeviceId = (string)($payload['device_id'] ?? '');
    if (!in_array($dt, ['web','android'], true) || !(int)$user['allow_'.$dt]) Http::error('دسترسی این دستگاه غیرفعال شده است', 403);
    // Match the exact device session. Looking up only by user/device_type can select another
    // browser's session and incorrectly reject a valid token when the user has multiple sessions.
    if ($tokenDeviceId !== '') {
      $sess = Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1", [$user['id'], $dt, $tokenDeviceId]);
    } else {
      $sess = Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? LIMIT 1", [$user['id'], $dt]);
    }
    $unlimitedRole = $dt === 'web' && in_array($user['role_title']??'', ['مدیر کل', 'رییس اداره بازرسی', 'نیروی اداری ارشد'], true);
    if (!$sess || $sess['revoked_at'] || (!$unlimitedRole && $sess['device_id'] !== ($payload['device_id'] ?? ''))) Http::error('نشست این دستگاه توسط مدیر باطل شده یا دستگاه دیگری جایگزین شده است', 401);
    $user['device_id'] = $payload['device_id'] ?? null; $user['device_type'] = $dt; $user['web_idle']=$payload['web_idle']??null;
    // A compulsory password reset is an API policy, not merely a client-side screen.
    if (!empty($user['must_change_pw']) && !in_array($path, [
      '/api/auth/me', '/api/my/initial-setup', '/api/my/first-login-password', '/api/admin/change-password', '/api/auth/logout',
    ], true)) Http::error('برای ادامه ابتدا رمز عبور پیش‌فرض را تغییر دهید', 403);
    if (empty($user['is_admin'])) { $mrow = Db::one("SELECT value FROM app_settings WHERE `key`='maintenance_mode'"); $mcfg = $mrow ? json_decode($mrow['value'], true) : null; if (!empty($mcfg['enabled'])) Http::error((string)($mcfg['message'] ?? '') ?: 'نرم‌افزار و پنل موقتاً برای تعمیرات غیرفعال است. لطفاً بعداً تلاش کنید.', 503); }
    if ($r['minLevel'] <= 3) { if (empty($user['is_admin'])) Http::error('دسترسی مدیریتی لازم است', 403); } elseif ((int)$user['level'] > $r['minLevel']) Http::error('سطح دسترسی کافی نیست', 403);
    }
  }
  // Seniority is a privileged HR ledger. Enforce the same explicit role-permissions
  // registry used by the web panel even if an API is called directly.
  if(strpos($path,'/api/admin/seniority')===0) {
    if (!$user || empty($user['is_admin'])) Http::error('دسترسی مدیریتی سنوات مجاز نیست',403);
    $permissionRow=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms' LIMIT 1");
    $permissionConfig=$permissionRow?json_decode((string)$permissionRow['value'],true):null;
    $roleId=(string)($user['role_id']??'');
    if(is_array($permissionConfig) && array_key_exists($roleId,$permissionConfig)
        && !in_array('seniority',is_array($permissionConfig[$roleId])?$permissionConfig[$roleId]:[],true))
      Http::error('مجوز دسترسی به سنوات برای سمت شما فعال نیست',403);
  }
  if(strpos($path,'/api/admin/work-contracts')===0) {
    // The same role_perms key used by the web sidebar is enforced on API.
    $permRow=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms' LIMIT 1");
    $permConfig=$permRow?json_decode((string)$permRow['value'],true):null;
    $rid=(string)($user['role_id']??'');
    if(is_array($permConfig) && array_key_exists($rid,$permConfig)
       && !in_array('workcontracts',is_array($permConfig[$rid])?$permConfig[$rid]:[],true))
      Http::error('دسترسی ایجاد و پرینت قرارداد برای سمت شما فعال نیست',403);
  }
  // Reserve the request only after the matched route's authorization succeeds.
  // Older Http.php versions reserve inside body(), so keep rolling FTP compatibility.
  $telemetryPolicy=null;
  if($method==='POST'&&$user&&empty($user['sc_only'])&&method_exists('Http','telemetryExpiry')){
    $telemetryPolicy=Http::telemetryExpiry($path,$body);
    if($telemetryPolicy['invalid'])Http::error('زمان رخداد پایش نامعتبر است.',422);
    if($telemetryPolicy['response']!==null)Http::json($telemetryPolicy['response']);
  }
  if (method_exists('Http','reserveClientRequest')) Http::reserveClientRequest($body,$user);
  if($telemetryPolicy!==null)$body=$telemetryPolicy['body'];
  // Audit authenticated mutations across both web and Android. Never store request
  // bodies, query strings, tokens or user-agent strings in the audit trail.
  if ($user && empty($user['sc_only']) && in_array($method, ['POST','PUT','PATCH','DELETE'], true)
      && !preg_match('~^/api/(?:admin/logs|session/renew|location|gps|heartbeat|radio|push|notifications/(?:poll|heartbeat)|activity/(?:device-health|telemetry))~', $path)) {
    $auditUserId=(int)$user['id'];
    $auditRoute=(string)$r['p'];
    $auditMethod=$method;
    $auditPlatform=in_array((string)($user['device_type']??''),['android','app','mobile'],true)?'android':'web';
    $auditTarget=isset($params['id']) && ctype_digit((string)$params['id']) ? (int)$params['id'] : null;
    register_shutdown_function(static function() use($auditUserId,$auditRoute,$auditMethod,$auditPlatform,$auditTarget) {
      $status=http_response_code();
      try {
        Db::run('INSERT INTO activity_logs(user_id,event,meta) VALUES(?,?,?)', [
          $auditUserId,'api_action',json_encode([
            'route'=>$auditRoute,'method'=>$auditMethod,'platform'=>$auditPlatform,
            'status'=>$status,'target_id'=>$auditTarget
          ], JSON_UNESCAPED_UNICODE)
        ]);
      } catch (Throwable $auditError) { error_log('activity audit unavailable: '.$auditError->getMessage()); }
    });
  }
  $result = $r['fn']($params, $body, $user); Http::json($result);
  } catch (Throwable $e) {
     // A rejected MySQL connection is transient capacity pressure, not a
     // user/session failure. Preserve the request idempotency key for safe retry.
     $mysqlCode = $e instanceof PDOException ? (int)($e->errorInfo[1] ?? 0) : 0;
     if ((method_exists('Db', 'capacityResponse') && Db::capacityResponse($e)) || $mysqlCode === 1203 || ($e instanceof PDOException && stripos($e->getMessage(), 'max_user_connections') !== false)) {
       error_log('API database connection capacity reached method=' . $method . ' route=' . $path);
       if (!headers_sent() && !method_exists('Db', 'capacityResponse')) header('Retry-After: 3');
       Http::error('سرور به‌دلیل تعداد زیاد درخواست‌های هم‌زمان موقتاً در دسترس نیست. درخواست خود را با همان شناسه دوباره ارسال کنید.', 503);
     }
     error_log('API error [' . $method . ' ' . $path . '] ' . get_class($e) . ': ' . $e->getMessage() . ' at ' . basename($e->getFile()) . ':' . $e->getLine());
     $debug = getenv('API_DEBUG') === '1' || (defined('API_DEBUG') && API_DEBUG);
     if ($debug) Http::json(['error' => 'خطای داخلی سرور', 'detail' => $e->getMessage(), 'line' => $e->getLine(), 'file' => basename($e->getFile())], 500);
     else Http::error('خطای داخلی سرور', 500);
   }
}
Http::error('مسیر یافت نشد', 404);
