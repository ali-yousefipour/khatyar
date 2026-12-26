# ممیزی فشار شبکه و دیتابیس خطیار

تاریخ بررسی: ۱۴۰۵/۱۰/۰۶ (۲۰۲۶-۱۲-۲۷)

## محدوده و روش

کد محلی Android، PHP/API، صف‌ها، Radio v2، telemetry، ثبت لاگ و زمان‌بندی فعلی cPanel به‌صورت read-only بررسی شد. مسیرها از caller و endpoint تا handler و query/schema دنبال شدند. تست‌های موجود و mock محلی اجرا شدند؛ روی دیتابیس Production، API زنده یا گوشی عملیات آزمایشی انجام نشد.

`git status` پیش و پس از ممیزی بررسی شد. فایل‌های untracked محلی شامل خروجی‌ها، بستهٔ APK، cache، تنظیمات خصوصی و فایل‌های کاربر بودند؛ هیچ‌کدام تغییر یا وارد این گزارش نشدند.

## یافته‌های قطعی

1. در cPanel فعلی، کار پردازش صف ارسال هر دقیقه، هشدار حضور هر دقیقه، system health هر ۱۵ دقیقه و نگهداری Bale روزانه ساعت ۰۲:۱۵ تنظیم شده‌اند. هیچ job مربوط به پایش/نگهداری Bale با تناوب ۵ دقیقه دیده نشد.
2. نگهداری Bale با گزینهٔ `--maintenance-only` اجرا می‌شود؛ retry ارسال پیام و dispatch اعلان شکایت را اجرا نمی‌کند. cleanup نشست‌های ۷ روزه، رویدادهای ۹۰ روزه و cache گزارش‌های ۱۸۰ روزه است. پردازش صف ارسال جداگانه و هر دقیقه اجرا می‌شود؛ پس اجرای نگهداری هر ۵ دقیقه ضرورتی از کد یا زمان‌بندی مشاهده‌شده ندارد و فقط تعداد اجرای PHP/DB را بالا می‌برد.
3. system-health هر بار چندین بررسی شمارشی روی صف، خطاهای موبایل، همگام‌سازی آفلاین، لاگ Bale و جدول‌های پیام‌رسان اجرا و نتیجه را ثبت می‌کند. تناوب ۱۵ دقیقه از وضعیت فعلی ثبت شده؛ cPanel برای دورهٔ دیده‌شده اشباع CPU، حافظه یا Entry Process نشان نمی‌داد. این شواهد برای نسبت‌دادن خطای `Too many connections` به health job کافی نیست.
4. `Db` اتصال persistent را غیرفعال می‌کند و تنها هنگام گرفتن اتصال با خطای ظرفیت مشخص حداکثر یک بار retry می‌کند؛ statementهای اجراشده را خودکار replay نمی‌کند. سقف واقعی MySQL و اتصال‌های هم‌زمان در cPanel خوانده‌شده نمایش داده نشد.
5. درخواست‌های روزانهٔ مرخصی استحقاقی در صورت الزام منطقه‌ای باید جایگزین داشته باشند و سرور مستقل از UI دوباره policy و دسترس‌پذیری را اعتبارسنجی می‌کند. API تقویم فقط پوشش تأییدشده را به‌عنوان شیفت واقعی نمایش می‌دهد؛ رزرو pending از پوشش قطعی جداست. اطلاعات ساعت و محل خدمت از snapshotهای معتبر می‌آید و محل تاریخی ناموجود به‌عنوان نامعلوم گزارش می‌شود.
6. قاعدهٔ Auto Shift برای جمعه، تعطیلی، روز بدون برنامه و پنجرهٔ زمانی در تست‌های موجود پوشش داده شده است: پنجرهٔ تعریف‌شده اعمال می‌شود و وقتی Auto Shift فعال است ولی پنجره‌ای تعریف نشده، ورود مسدود می‌شود؛ حالت آزاد باید صریحاً تنظیم شده باشد. fallback ضمنی به Auto Shift در نبود هرگونه انتساب، عمداً مجاز نیست.
7. گزارش‌های تست محلی، اتصال واقعی دیتابیس، اجرای job واقعی، پاسخ HTTP هاست یا اجرای برنامه روی گوشی را اثبات نمی‌کنند.

## ماتریس مسیرهای شبکه و دیتابیس

| قابلیت و caller | endpoint / مقصد | داده و محدودیت | تناوب / trigger | timeout و retry | بودجهٔ DB / اتصال | شواهد و مصرف‌کننده |
|---|---|---|---|---|---|---|
| خواندن عمومی اپ | `mobile/src/api.js` → `/api/...` | JSON؛ GETهای مرجع ETag و cache محدود دارند؛ GETهای حساس زنده می‌مانند | بازشدن صفحه/refresh؛ بعضی bootstrapها single-flight و TTL دارند | deadline پیش‌فرض ۲۵ ثانیه؛ retry/renew کنترل‌شده؛ backpressure و Retry-After | هر PHP request یک PDO غیرpersistent؛ queryهای هر endpoint متغیر | `readRequestDeduper.js`, `api.js`; تست‌های dedupe و conditional GET؛ UIهای اپ |
| نوشتن آفلاین/تردد | `/my/checkin`, `/my/checkout`, `/my/...` | UUID پایدار، `client_time` و رسید idempotency؛ FIFO و وابستگی ورود/خروج حفظ می‌شود | trigger شبکه/فعال‌شدن اپ یا flush دستی؛ batch حداکثر ۱۰ طبق policy | backoff نمایی، سقف ۶ تلاش خودکار؛ 4xx غیرقابل‌تلاش مجدد کنار گذاشته/نیازمند رسیدگی می‌شود | هر آیتم درخواست مجزا؛ اجرای صف سریال‌شده در runtime | `offline.js`, `offlineBootstrap.js`; `attendance_replay_receipts_test.php`, تست‌های صف و رسید؛ اپ و endpointهای تردد |
| صف عکس راننده | `/driver-photos/{id}` | صف مستقل از داده؛ مالک نشست، UUID و hash دارایی؛ حداکثر ۲ شروع در یک flush | trigger flush عکس یا شبکه | همان سیاست retry با سقف مجزا؛ در خطای outage ادامهٔ batch قطع می‌شود | uploadهای مجزا؛ ارتباط شبکه زمان‌برتر از query است | `offline.js`; `test-photo-upload.cjs`, `test-image-transport.cjs`; پروفایل پرسنل |
| Radio foreground دریافت | `/radio-api-v2.php?op=poll` یا `poll-all` | شناسهٔ کانال/cursor؛ درخواست wait حداکثر ۳۵۰۰ms؛ audio جدا fetch می‌شود | هر ۳ ثانیه هنگام فعال بودن صفحه و کانال؛ presence هر ۲۰ ثانیه؛ policy هر ۳۰ ثانیه | timeout لایهٔ API؛ backoff افزایشی با jitter برای خطای Radio | poll شامل احراز هویت/دسترسی و واکشی پیام‌ها؛ long-poll سرور اختیاری و حداکثر ۶ slot، پیش‌فرض خاموش | `RadioContext.js`, `radio-api-v2.php`, `docs/radio-live-sessions.md`; تست‌های query-budget و transport؛ صفحهٔ Radio |
| Radio background/native | سرویس native Radio | polling مستقل از JS با single executor، cursor و نگهبان session؛ payload صوت محدود | تا وقتی سرویس و policy روشن باشند؛ cadence از تنظیمات native، کندتر در Doze | timeoutهای اتصال/خواندن مجزا؛ retry/backoff و ابطال نسل نشست | درخواست‌های API مستقل از PHP workerهای foreground | `KhatyarRadioService.java`; تست `radio-shift-native`, `radio-live`; کاربر شنونده/گوینده |
| Telemetry روزانه | `/api/activity/telemetry` → `DailyTelemetry::ingest` | خلاصهٔ تجمیعی روزانه، categoryهای مجاز، سقف payload پیش‌فرض ۲۵۶KiB، حداکثر ۱MiB، بازه‌ها حداکثر ۲۵۶ | زمان‌بندی پس‌زمینهٔ دوره‌ای/foreground؛ فقط پنجره‌های مجاز؛ حداکثر خلاصهٔ هر upload از config | retry محدود، backoff/jitter؛ revision و کلید user/device/date برای idempotency | یک insert upsert و یک read رسید پس از اعتبارسنجی | `telemetryAggregation.js`, `DailyTelemetry.php`; `telemetry_expiry_test.php`, `test-device-off-telemetry.cjs`; گزارش روزانه |
| صف ارسال server-side | cPanel → `cron_background.php delivery-queue` → `/api/cron/delivery-queue/process` | حداکثر ۵۰ مورد در هر فراخوانی از adapter؛ dead-letter sweep حداکثر ۱۰۰ | هر دقیقه | retry داخلی `DeliveryQueue`; lock جلوگیری از دو اجرای هم‌زمان | queryهای claim/update به ازای batch؛ handler اجازهٔ اجرای هم‌زمان همان cron را نمی‌دهد | `cron_background.php`, `DeliveryQueue.php`, `routes.php`; داشبورد health و گیرندهٔ پیام |
| هشدار حضور | cPanel → `cron_background.php presence-alert` → `/api/cron/presence-alert` | فقط slotهای ثابت؛ اعلان تکراری با پنجرهٔ اخیر مهار می‌شود | هر دقیقه؛ trigger فقط وقتی زمان slot رسیده | بدون retry همگام transport در loop | خواندن تنظیمات، کاربران واجدشرط و duplicate check؛ تعداد query به تعداد کاربر هدف وابسته است | `routes.php`, `cron_background.php`; تست زمان‌بندی حضور؛ Push |
| سلامت سامانه | cPanel → `cron_background.php system-health` → `/api/cron/system-health-probe` | شمارش وضعیت صف، offline logs، mobile errors، Radio/پیام‌رسان، دیسک و PHP | هر ۱۵ دقیقه در cPanel فعلی | اجرای تکراری هنگام lock فعال skip می‌شود | چندین `COUNT`/group query و insertهای health؛ query plan و هزینهٔ واقعی روی Production در این ممیزی در دسترس نبود | `_phase7p13_collect_health`, `cron_background.php`; داشبورد مدیر |
| نگهداری Bale | `cron_bale.php --maintenance-only` | نشست ۷ روز، رویداد ۹۰ روز، cache گزارش ۱۸۰ روز | روزانه ۰۲:۱۵ در cPanel فعلی | هر cleanup جدا catch می‌شود؛ job retry صف انجام نمی‌دهد | چند DELETE تاریخ‌دار و ensure schema؛ indexهای تاریخ در کد برای event/cache وجود دارند | `cron_bale.php`, `Bale.php`, `BaleReportTools.php`; جدول‌های داخلی Bale |
| نگهداری لاگ‌های خام | `cron.php database-log-retention apply-raw` | دسته‌های سیاست retention؛ سقف batch طبق `docs/database-log-retention.md` | روزانه ۰۲:۰۰ در cPanel فعلی | batch محدود؛ receipts و offline sync مستثنا هستند | بار حذف دسته‌ای محدود؛ اجرای واقعی و audit row در این ممیزی بررسی نشد | `docs/database-log-retention.md`; جدول‌های مجاز retention |
| انتخاب جایگزین مرخصی | `RequestsScreen` → `/my/app-config`, `/my/substitutes`, `/my/requests` | دادهٔ سیاست، نام/نقش/دسترس‌پذیری؛ فقط مرخصی روزانهٔ سالانه مشمول الزام جایگزین | ورود فرم/تغییر بازه/ثبت درخواست | واکشی force-network؛ درخواست ثبت دوباره در سرور اعتبارسنجی می‌شود | queryهای فهرست و availability؛ در ثبت، قفل هم‌زمانی و بررسی conflict | `RequestsScreen.js`, `LeaveSubstituteCoverage.php`, `routes.php`; تست‌های leave/substitute؛ فرم درخواست |
| تقویم شیفت و پوشش | صفحهٔ شیفت → `/my/shift-schedule` سپس `/my/shift-cover-status` | برنامهٔ ماه و پوشش/رزروها؛ جزئیات ساعت و مکان هر بخش | ورود صفحه یا refresh دستی | دو درخواست ترتیبی؛ خطای coverage جدا از برنامه گزارش می‌شود | واکشی batch برای روزها، شیفت‌ها و snapshotهای مکان؛ query count در تست‌های coverage محدود | `CheckInScreen.js`, `LeaveSubstituteCoverage.php`, `routes.php`; تست‌های calendar/API؛ تقویم کاربر |

## cPanel و ظرفیت

وضعیت خوانده‌شده از Resource Usage برای بازهٔ ۲۰۲۶-۱۲-۲۶ ۰۳:۳۰ تا ۲۰۲۶-۱۲-۲۷ ۰۱:۳۰ به وقت تهران:

- CPU: `0 / 600%`، I/O: `819 B/s / 10 MB/s`، IOPS: `0 / 1024`
- NPROC: `11 / 150`، Entry Processes: `1 / 7`، RAM: `82.39 MB / 3.91 GB`
- faultها: فقط ۴ رخداد I/O؛ CPU، حافظه، IOPS، EP و process fault صفر

این ارقام مصرف حساب هاست را نشان می‌دهند، نه اتصال MySQL. cPanel در صفحات بررسی‌شده `Threads_connected`, سقف اتصال کاربر، max connection یا query plan دیتابیس را نشان نداد. بنابراین خطای قبلی `Too many connections` را نمی‌توان با این snapshot به یک job نسبت داد. برای تعیین علت، snapshot هم‌زمان MySQL هنگام رخداد و اطلاعات سقف اتصال لازم است.

## تصمیم دربارهٔ تناوب Bale و health

اجرای maintenance Bale هر ۵ دقیقه لازم نیست: حذف دوره‌ای داده‌های قدیمی روزانه انجام می‌شود و ارسال پیام از صف مستقل با cadence یک دقیقه مدیریت می‌شود. سلامت سیستم نیز اکنون هر ۱۵ دقیقه بررسی می‌شود؛ افزایش آن به هر ۵ دقیقه سه برابر queryهای health را بدون شواهدی از تأخیر کشف یا نیاز عملیاتی اضافه می‌کند. cPanel در بازهٔ مشاهده‌شده نشانهٔ اشباع حساب نشان نداد. زمان‌بندی تغییر داده نشد.

## تست‌های اجراشده

تمام تست‌های زیر local/mock هستند و هیچ‌کدام Production DB را لمس نمی‌کنند:

- `node scripts/test-changed.cjs --list` → `Selected 0 existing tests`؛ چون diff کد tracked در شروع ممیزی وجود نداشت.
- PHP: `leave_substitute_pending_guard_test.php`, `substitute_shift_schedule_api_test.php`, `substitute_traffic_windows_test.php`, `substitute_service_snapshot_integrity_test.php`, `substitute_composite_test.php`, `substitute_interval_test.php`, `substitute_jalali_date_validation_test.php`, `substitute_lock_test.php`, `request_substitute_scope_test.php`, `work_shift_regression_test.php`, `attendance_shift_gate_test.php`, `shift_handover_test.php`, `official_holiday_1405_test.php`, `radio_poll_connection_pressure_test.php`, `radio_auth_query_budget_test.php`, `radio_admin_load_budget_test.php`, `radio_transport_test.php`, `db_release_idle_test.php`, `telemetry_expiry_test.php` → همه PASS.
- PHP افزوده: `api_periodic_audit_filter_test.php` → PASS؛ `api_traffic_audit_test.php` → FAIL در assertion مجوز پوشهٔ خصوصی، چون PHP ویندوزی این اجرا modeهای POSIX `0700/0600` را مانند Linux ارائه نمی‌کند. این تست قبل از assertionهای بعدی متوقف شد و به‌عنوان تأیید کامل privacy ثبت نشده است.
- Mobile Node: `test-leave-substitute-calendar.cjs`, `test-request-substitute-scope.cjs`, `test-radio-live.cjs`, `test-radio-connection-recovery.cjs`, `test-background-queue.cjs`, `test-device-off-telemetry.cjs`, `test-api-read-dedupe.cjs`, `test-api-conditional-get.cjs`, `test-attendance-receipts-and-session.cjs`, `test-photo-upload.cjs`, `test-image-transport.cjs` → همه PASS.
- Mobile Node افزوده: `test-radio-shift-native.cjs`, `test-radio-v2-config.cjs`, `test-mobile-traffic-budget.cjs`, `test-mobile-reliability.cjs`, `test-mobile-bootstrap-pressure.cjs` → همه PASS.

## موارد تأییدنشده و خارج از دسترس این ممیزی

- سقف/وضعیت لحظه‌ای اتصال MySQL و query plan جدول‌های بزرگ: از cPanel مشاهده‌شده قابل استخراج نبود.
- تست POSIX مجوز پوشهٔ API audit روی Linux: تأیید نشده؛ محیط فعلی PHP 8.4 ویندوز است و تست به modeهای `0700/0600` وابسته است.
- اجرای واقعی cron، زمان آخرین موفقیت هر task، audit حذف‌ها و کیفیت دادهٔ Production: فقط تنظیمات schedule دیده شد؛ query یا migration اجرا نشد.
- درخواست‌های API از IP خارجی، رسیدگی زندهٔ صف، push Bale واقعی، اتصال VPN و رفتار شبکه روی گوشی: در این نوبت اجرا نشد.
- build، upload، HTTP live و device install: انجام نشد؛ تغییری در سورس اپ لازم تشخیص داده نشد.

## فایل‌های راهنمای کد

- `mobile/src/api.js`, `mobile/src/offline.js`, `mobile/src/offlineBootstrap.js`, `mobile/src/telemetryAggregation.js`
- `mobile/src/radio/RadioContext.js`, `mobile/android/app/src/main/java/ir/mashhad/taxicontrol/radio/KhatyarRadioService.java`
- `mobile/src/screens/RequestsScreen.js`, `mobile/src/screens/CheckInScreen.js`
- `php/lib/Db.php`, `php/lib/LeaveSubstituteCoverage.php`, `php/lib/DailyTelemetry.php`, `php/lib/DeliveryQueue.php`, `php/lib/routes.php`
- `php/app/cron_background.php`, `php/app/cron_bale.php`, `docs/database-log-retention.md`, `docs/radio-live-sessions.md`
