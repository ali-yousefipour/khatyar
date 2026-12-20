# تعداد صحت‌سنجی در شیفت به تفکیک سمت

در تنظیمات سایت، بخش صحت‌سنجی حضور، تعداد پیش‌فرض و تعداد اختصاصی هر سمت از صفر تا ۲۴ قابل تنظیم است. صفر معتبر است و نوبت خودکار آینده ایجاد نمی‌کند. درخواست فوری مدیر مستقل از این سهمیه است. کاربر همچنان باید مشمول صحت‌سنجی باشد.

این تعداد برای حالت تصادفی داخل شیفت است. حالت ساعت‌های ثابت همچنان از فهرست ساعت‌های روزانه استفاده می‌کند. کنترل نوع درخواست در ارسال چندبخشی برای هر سه نوع ثابت، تصادفی و فوری، `false` متنی را نادرست فعال نمی‌کند.

مسیر فعال:

- `PresenceSettings` در `php/tools/panel_source.jsx`، ذخیره از `PUT /api/admin/settings` در کلید `presence_check`.
- `default_count` تعداد پیش‌فرض و `role_counts` نگاشت شناسه سمت به تعداد است؛ نبود تنظیم جدید پیش‌فرض شش را حفظ می‌کند.
- `GET /api/my/presence-config` مقدار مؤثر حساب احرازشده را در `checks_per_shift` می‌دهد.
- `mobile/src/presenceLocalSchedule.js` این مقدار را با سیاست حساب کش می‌کند؛ `PresenceGate` و ثبت ورود هر دو از آن استفاده می‌کنند.
- زمان‌بندی در بازه‌های واقعی شیفت، با حذف فاصله‌های شیفت تکه‌ای و رعایت مهلت عکس انجام می‌شود. در صورت کمبود زمان، تعداد قابل اجرا ساخته می‌شود؛ شیفت فرضی ایجاد نمی‌شود.
- تغییر تعداد در شیفت جاری فقط هشدارهای آینده را جایگزین می‌کند؛ نوبت‌های گذشته و شناسه‌های آن‌ها حفظ می‌شوند. کاهش تعداد به کمتر از نوبت‌های گذشته، نوبت جدید ایجاد نمی‌کند. تغییرات سیاست در اتصال برقرار، طبق چرخه فعلی حدود یک دقیقه بازیابی می‌شوند؛ در قطع شبکه آخرین سیاست کش‌شده استفاده می‌شود.
- پس از ذخیره تنظیم تعداد، سقف ثبت تصادفی سمت روی سرور به تفکیک جلسه حضور و زیر قفل همان کاربر/جلسه کنترل می‌شود؛ سقف روزانه قدیمی برای تنظیمات فاقد کلیدهای جدید حفظ شده است. درخواست تکراری دارای رسید، سهمیه را دوباره مصرف نمی‌کند.

بررسی‌های رگرسیون: `php/tests/presence_photo_storage_test.php`، `php/tests/presence_challenge_guard_test.php`، `mobile/scripts/test-presence-local-scheduling.cjs` و `mobile/scripts/test-local-presence-schedule.cjs`.

برای اجرای تعداد جدید روی گوشی، APK شامل این تغییر لازم است. پشتیبانی سرور از پرچم‌های چندبخشی روی نسخه‌های قبلی برنامه نیز مؤثر است. تصاویر و صف با تغییر تنظیمات حذف نمی‌شوند؛ ثبت نهایی فقط با رسید معتبر سرور تأیید می‌شود.

## Smart presence (Android)

- An optional, mutually exclusive smart mode uses the existing per-role shift quota. It advances an outstanding local random fallback when a qualifying incident occurs, rather than adding extra checks. The native ledger counts issued and missed checks, prevents repeated prompts for one incident, and survives process restart. No check is created after checkout.
- Monitoring starts with locally persisted check-in and stops with check-out or account removal, including offline operations. Native Android GPS-provider state, acceptable-accuracy location samples and an app-interaction clock detect continuous GPS-off or outside authorized line (10 minutes), or inactivity (default 30 minutes, configurable 10–180). Unknown or inaccurate coordinates do not count as outside evidence. Locations and risk processing stay on the phone; existing captured evidence uses the existing offline upload queue.
- The last synchronized settings, role and authorized-line geometry are used offline. If shift data is missing, no fabricated fallback duty is created; risk detection remains available. Older app versions receive random fallback. Android must allow the foreground location service and notifications; force-stop, revoked permissions and device shutdown can interrupt monitoring. Boot recovery resumes an eligible persisted session if Android permits foreground location startup; a reboot resets elapsed incident timers conservatively. No missing or inaccurate location alone should establish misconduct.
