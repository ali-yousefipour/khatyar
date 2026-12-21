# ممیزی پایداری خطیار

مبنای ممیزی نسخه ۲.۰.۴۶ در `8b25c9a` است. تغییر `93fc47f` فقط نسخه منتشرشده را اعلام کرد. اصلاحات بی‌سیم در `d56df82` و اعلام انتشار در `98c88dd` حفظ شده‌اند. مسیرهای زیر در نسخه ۲.۰.۴۸ بازبینی شدند. آزمون‌های محلی از داده ساختگی استفاده می‌کنند. برای نتایج MySQL باید اجرای همان کامیت در GitHub Actions بررسی شود.

| محور | مسیر و کنترل | شاهد قابل تکرار |
|---|---|---|
| AUD-01 | درخواست اندروید، پاسخ JSON، خطای HTTP و وقفه ارتباط | test-network-response-contract.cjs و test-network-permission-recovery.cjs |
| AUD-02 | دریافت وب و درخواست آزمایشی پس از رفع ازدحام | panel_api_backpressure_test.cjs و panel_post_login_loading_test.cjs |
| AUD-03 | اتصال غیرماندگار، مهلت محدود و جلوگیری از تکرار اتصال پس از رد ظرفیت | db_connection_capacity_test.php |
| AUD-04 | آزادسازی اتصال بیکار، حفظ تراکنش باز و آزادسازی پیش از انتظار بی‌سیم | db_release_idle_test.php و radio_transport_test.php |
| AUD-05 | تشخیص سکون، خاموشی GPS، دقت و حصار جغرافیایی، سهمیه و هم‌پوشانی | test-smart-presence.cjs و SmartPresenceEngineTest.java |
| AUD-06 | نگهداری شناسه و مهلت اصلی هنگام بازیابی برنامه و حذف هشدار تکراری برای رسید محلی | test-presence-offline-fallback.cjs و presence_challenge_guard_test.php |
| AUD-07 | ذخیره تصاویر سلفی و ایستگاه، کنترل صحت فایل و پاسخ دارای شناسه | test-presence-offline-assets.cjs و presence_photo_storage_test.php |
| AUD-08 | تطبیق مالک، فرصت ارسال مجدد و حفظ داده تا دریافت رسید | test-background-queue.cjs و test-field-presence-recovery.cjs |
| AUD-09 | رسید یکتای حساب و عملیات و بازیابی پس از گم شدن پاسخ | delivery_recovery_mysql_test.php و presence_mysql_idempotency_test.php |
| AUD-10 | ترتیب ورود و خروج، وابستگی خروج به شناسه ورود و پاسخ دیرهنگام | test-attendance-checkout-dependencies.cjs و test-attendance-receipts-and-session.cjs |
| AUD-11 | اعتبار محدوده و مالکیت راننده، ثبت آفلاین و تطبیق رسید | driver_attendance_reliability_test.php و test-driver-attendance-offline.cjs |
| AUD-12 | رعایت Retry-After و محدودسازی تلاش مجدد | panel_api_backpressure_test.cjs و test-radio-connection-recovery.cjs |
| AUD-13 | جلوگیری از هم‌زمانی ارسال صف و تغییر نشست حین پاسخ | test-session-renewal-epoch.cjs و test-attendance-remount.cjs |
| AUD-14 | انقضای نشست وب و جداسازی توکن دسترسی و تمدید | web_idle_session_test.php و token_access_policy_test.php |
| AUD-15 | دریافت رویداد راه‌اندازی، زمان‌بندی محلی و مالکیت سرویس | test-smart-presence.cjs و test-presence-alarm.cjs |
| AUD-16 | مرز پیام زنده، تغییر کانال و لغو مجوز شیفت | test-radio-live.cjs و radio_shift_gate_test.php |
| AUD-17 | ثبت موقعیت، هزینه کوئری و محاسبه وقفه | location_hotpath_regression_test.php و gps_work_intervals_test.php |
| AUD-18 | جداسازی کش حساب‌ها و اعتبار بازبینی جستجو | search_cache_access_test.php و search_cache_revision_mysql.integration.php |
| AUD-19 | تصاحب اتمیک پیام، اعتبار، توقف و تکرار ارسال | delivery_queue_retry_test.php و sms_web_bulk_test.php با ارائه‌دهنده ساختگی |
| AUD-20 | گزارش کارکرد، تاریخ قطع، نهایی‌سازی و تطبیق ماهانه | work_shift_regression_test.php و work_report_snapshot_test.php و attendance_monthly_reconciliation_test.php |
| AUD-21 | بررسی ساختار مسیرهای پرتکرار و شاخص یکتای رسید | mysql_hotpath_schema_guard_test.php و delivery_recovery_mysql_test.php |
| AUD-22 | بودجه پردازش و زمان اجرای گزارش روی داده مصنوعی | Work calculation benchmark و remaining_load_audit_test.php |
| AUD-23 | سطح دسترسی، مالکیت تصویر، نشست لغوشده و مجوز بی‌سیم | presence_image_security_test.php و radio_auth_security_test.php |
| AUD-24 | آزمون ۲۴ اتصال کاری، ۱۲۰۰ نوشتن و خواندن رسید، ۵۰ کلید و ۲۴ اتصال مجدد | attendance_parallel_mysql_test.php در پایگاه موقت delivery_test |
| AUD-25 | تطبیق نسخه پنل، فایل تولیدشده، صفحه اولیه، API و اندروید | panel_message_loading_test.cjs و test-release-version.cjs |

## محدودیت شواهد

آزمون هم‌زمانی، ردیف‌های رسید را در MySQL موقت بررسی می‌کند. صدک ۹۵ شامل نوشتن و خواندن رسید است. از آن نمی‌توان زمان پاسخ HTTP یا ظرفیت هاست اشتراکی را نتیجه گرفت. آمار واقعی اتصالات، حافظه PHP، نقشه اجرای کوئری‌ها و شاخص‌های تأخیر تولید نیازمند پایش مجاز همان محیط‌اند.

آزمون گوشی باید در یک حساب آزمایشی مجاز با ثبت ورود، قفل صفحه، خاموشی نمایشگر، قطع شبکه، ثبت دو تصویر و اتصال مجدد انجام شود. باید شناسه قبل و بعد یکسان باشد، تنها یک رسید معتبر ثبت شود و فایل‌ها تا زمان رسید باقی بمانند. در راه‌اندازی مجدد داخل مهلت باید همان درخواست بدون تمدید مهلت بازیابی شود. پس از خروج نباید پخش پیام یا هشدار جدید رخ دهد. اجرای Java و ساخت APK جای مشاهده این رفتار روی گوشی را نمی‌گیرد.

## اندازه‌گیری پیش از انتشار

در [اجرای MySQL درخواست ۱۹۹](https://github.com/ali-yousefipour/khatyar/actions/runs/50845226655/job/156927584419)، ۲۴ پردازشگر پس از برقراری اتصال با یک فرمان مشترک شروع کردند. ۱۲۰۰ عملیات روی ۵۰ شناسه به ۵۰ رسید یکتا منتهی شد. هر پردازشگر یک بار پس از ثبت، اتصال را بست و رسید را با اتصال جدید خواند. صدک ۹۵ برابر ۶٫۲۴ میلی‌ثانیه و زمان کل پس از شروع مشترک ۱۷۶٫۹۹ میلی‌ثانیه بود. آزمون جداگانه انتشار، ناهماهنگی دو فایل build-version.json و کلید کش Service Worker را شناسایی کرد. هر دو فایل و پوسته آفلاین با نسخه ۲.۰.۴۸ هماهنگ شدند.
