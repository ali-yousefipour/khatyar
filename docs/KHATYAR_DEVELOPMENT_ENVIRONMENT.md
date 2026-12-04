# محیط توسعهٔ تخصصی خطیار

## محدوده و منابع

این محیط فقط ابزار توسعه را تغییر می‌دهد؛ نسخهٔ محصول، منطق موبایل/سرور، schema و دادهٔ عملیاتی ثابت‌اند. ابتدا AGENTS.md و بخش مرتبط docs/AI_DEVELOPMENT_GUIDE.md خوانده شود. مبنای بررسی ۲۰۲۶/۱۲/۰۴: main و origin/main روی `607a2c733ad0d94cfb3e10120c0dea92fbd253d2` همسان بودند؛ فایل‌های untracked قبلی حفظ شدند.

مقادیر مشاهده‌شده: mobile/package.json نسخهٔ برنامه 2.0.39، Expo ~57.0.29، React Native 0.86.3، React 19.2.3؛ Node محلی 22.23.1 و npm 12.0.2. این ثبت وضعیت است، نه مجوز ارتقای runtime. PHP تست با شاخهٔ 8.2 در workflow موجود سازگار است؛ نسخهٔ واقعی PHP هاست تأیید نشده.

منابع فعال: mobile/App.js و mobile/src برای اپ؛ mobile/plugins برای native canonical؛ php/app/index.php و php/lib برای PHP/MySQL؛ php/tools/panel_source.jsx → php/app/assets/panel.bundle.js برای پنل. backend/package.json سرویس مستقل Express/PostgreSQL را تعریف می‌کند و اتصال تولیدی آن در این کار اثبات نشده است. schema زنده با snapshot یکسان فرض نمی‌شود.

## اسکیل‌ها

۹ پوشهٔ `.agents/skills/khatyar-*` اسکیل‌های versioned پروژه‌اند: codebase-navigation، rn-expo، php-api، offline-sync، image-pipeline، attendance-engine، ui-ux، regression و release-audit. فقط اسکیل مرتبط با وظیفه خوانده شود. هر کدام از مسیرهای واقعی و تست‌های موجود استفاده می‌کند و به راهنمای مشترک ارجاع می‌دهد؛ قواعد عمومی کپی نشده‌اند.

این محل طبق [راهنمای رسمی مهارت‌ها](https://learn.chatgpt.com/docs/build-skills) برای اشتراک اسکیل مخزن استفاده می‌شود. در چت جدید پروژه کشف آن‌ها را بررسی کنید؛ اضافه‌شدن فایل‌ها به معنی تغییر فهرست اسکیلِ ازقبل‌بارگذاری‌شدهٔ همین چت نیست. نسخهٔ دوم سراسری ساخته نشده تا اسکیل تکراری یا stale ایجاد نشود.

## ابزارها و نصب تکرارپذیر

- ابزارهای موجود: Git، ripgrep، Python/PyYAML، Node/npm، adb و Android SDK محلی. Android SDK و cacheهای untracked وارد Git نمی‌شوند.
- tools/dev/package-lock.json ابزارهای مستقل ESLint 10.16.0 و Prettier 3.6.2 را تثبیت می‌کند؛ Node حداقل 22.13 لازم است. نصب: `npm ci --prefix tools/dev --ignore-scripts`.
- tools/dev/composer.lock تحلیلگر PHPStan 2.1.32 را تثبیت می‌کند؛ نصب: `composer install --working-dir=tools/dev --no-interaction --no-scripts --no-plugins`. PHP-CS-Fixer اضافه نشده؛ بازقالب‌بندی کل PHP برای این درخواست ضرورتی ندارد.
- PHP CLI 8.2.36 x64 NTS از php.net با SHA-256 رسمی و Composer 2.11.3 با کنترل امضای SHA-384 installer، خارج از مخزن در `%USERPROFILE%/.codex/tools/` نصب شدند. این فایل‌ها بخشی از deploy نیستند. متغیرهای `KHATYAR_PHP` و `KHATYAR_COMPOSER` مسیر قابل جایگزینی می‌دهند؛ در Linux از php/composer روی PATH استفاده می‌شود. extensionهای mbstring، openssl، pdo_mysql، fileinfo، zip و gd برای تست‌ها فعال‌اند.
- ESLint قواعد محدود correctness را بدون autofix اجرا می‌کند. PHPStan در سطح 0 با سقف حافظهٔ 512M برای PHP تغییرکرده اجرا می‌شود؛ scanDirectories نمادهای php/lib را می‌شناسد و Http::error مطابق پیاده‌سازی terminating شناخته شده است؛ baseline کل پروژه یا تضمین امنیت کامل نیست. Prettier فقط با انتخاب صریح فایل و config tools/dev/.prettierrc.json استفاده شود؛ روی کل پروژه اجرا نشود.

## فرمان‌ها

```powershell
node scripts/check-quality.cjs
node scripts/test-changed.cjs --list
node scripts/test-changed.cjs
node scripts/test-changed.cjs --all
node scripts/check-api-contracts.cjs
node scripts/test-dev-tools.cjs
node scripts/audit-dependencies.cjs
```

پیش‌فرض quality و test-changed: diff فایل‌های tracked نسبت به HEAD به‌علاوه staged. برای ارزیابی کامیت‌ها `KHATYAR_BASE` را روی SHA مبنا تنظیم کنید؛ تغییرات محلی tracked هم لحاظ می‌شوند. فایل جدیدِ درخواست باید پیش از این بررسی stage شود؛ فایل untracked خودسرانه بررسی/اجرا نمی‌شود. `check-quality --all` همهٔ فایل‌های tracked را بررسی می‌کند و می‌تواند بدهی قبلی را آشکار کند؛ معیار این مأموریت نیست.

test-changed یک مجموعهٔ منتخب ۱۹ تست موجود در پنج حوزه است، نه اجرای تمام تست‌های مخزن. تغییر router مشترک یا خود ابزارها همهٔ حوزه‌ها را انتخاب می‌کند؛ مسیر عملیاتی بدون mapping به‌جای موفقیت کاذب خطا می‌دهد. تست مرتبط را از مخزن پیدا و mapping را تکمیل کنید. `check-api-contracts` هفت fixture موجود را اجرا می‌کند. تست DB/HTTP نیازمند محیط جدا را خودکار اضافه نکنید. SQL فقط از نظر پارامترگذاری، scope، index/schema و transaction به صورت offline بررسی می‌شود؛ هیچ اتصال یا نوشتن پیش‌فرض به DB تولید وجود ندارد.

خروجی کامل هر check در `.dev-logs/` نادیده‌گرفته‌شده ذخیره می‌شود؛ فقط نتیجه و حداکثر ۱۲ خط/۶۰۰۰ نویسهٔ آخر شکست چاپ می‌شود. این پوشه ممکن است حاوی جزئیات تست باشد و نباید commit شود. audit گزارش کامل JSON را نگه می‌دارد، وابستگی را اصلاح نمی‌کند و برای lock مفقود یا سرویس audit در دسترس‌نبودن نتیجه را تأییدنشده/ناموفق می‌گذارد. lockهای runtime محلی می‌توانند با install قبلی تفاوت داشته باشند؛ audit آن‌ها اثبات build تکرارپذیر تولید نیست.

## CI، اتصال‌ها و حدود تأیید

workflow `.github/workflows/development-tools.yml` ابزارها را از lock نصب و self-test، کیفیت، ۱۹ رگرسیون و ۷ قرارداد را اجرا می‌کند؛ لاگ‌ها ۷ روز artifact می‌مانند. این workflow فقط contents:read می‌خواهد. تست‌های موجود/انتشار مستقل‌اند؛ workflow جدید deploy یا APK ندارد. در تغییر پنل build واقعی طبق راهنما همچنان الزامی است؛ برای tooling-only build پنل/موبایل اجرا نمی‌شود.

GitHub connector موجود برای خواندن Actions در دسترس بود و Git remote موجود برای fetch/push استفاده می‌شود؛ افزونهٔ دوم نصب نشده است. در config.toml محلی تنها MCP صریح node_repl مشاهده شد. افزونه‌های حاضر برای Canva، اسناد، Sites، Pages و غیره نیاز این مأموریت نیستند؛ تنظیمات سراسری کارهای دیگر غیرفعال نشده‌اند. برای جستجو rg، برای SQL بررسی offline و برای Android ابزار موجود کافی است؛ MCP جدید اضافه نشده است.

صرفه‌جویی واقعی توکن و فشرده‌سازی دستی این جلسه اندازه‌گیری/تأیید نشده‌اند؛ عدد تخمینی گزارش نمی‌شود. اعتبارسنجی CLI، CI، DB زنده، HTTP هاست و گوشی شواهد مستقل می‌خواهند.

## نتیجهٔ اعتبارسنجی محلی

- اعتبارسنج رسمی skill-creator: ۹ اسکیل معتبر؛ YAML اسکیل‌ها و workflow نیز parse شد.
- check-quality، self-test ابزارها، ۱۹ تست منتخب و ۷ قرارداد موجود موفق شدند. PHPStan روی Http.php و Db.php بدون خطا اجرا شد؛ تنظیم شناسایی نمادها و خروج قطعی Http::error پیش از این تأیید اصلاح شد. هیچ کد عملیاتی برای رضایت تحلیلگر تغییر نکرد.
- audit ابزارهای Node و lock محلی موبایل: صفر آسیب‌پذیری گزارش‌شده؛ Composer audit: بدون advisory. audit کامل به‌دلیل نبود backend/package-lock.json وضعیت ناموفق/تأییدنشده دارد؛ lock جدید برای سرویس عملیاتی ساخته نشد.
- build پنل/موبایل و آزمون گوشی/DB زنده/هاست اجرا نشدند چون منبع عملیاتی تغییر نکرده است. نتیجهٔ workflowهای GitHub و SHA کامیت جداگانه در گزارش تحویل ثبت می‌شوند.

تست انتخابی موبایل بی‌سیم در مجموعهٔ سبک `test-radio-connection-recovery.cjs` است؛ تست رفتاری عمیق `test-radio-live.cjs` به Babel/Expo نصب‌شدهٔ اپ نیاز دارد و در این CI سبک اجرا نمی‌شود. تست عمیق در محیط محلی موجود موفق بود؛ برای اجرای مجدد آن از محیط اپ و workflowهای تخصصی استفاده شود.
