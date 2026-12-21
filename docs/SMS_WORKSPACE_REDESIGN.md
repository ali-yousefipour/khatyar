# SMS workspace redesign — design and compatibility

## Scope
Existing seven methods and the independent history page remain. The taxi route selects recipients, never the SMS sender. Sender selection, stored groups/tags, exact cost per personalized message, provider patterns and arbitrary scheduling are not implemented because no matching contract exists.

## Information architecture
Desktop: workspace heading → sender information → seven method controls → method-specific form → recipient count and message preview → primary action. Mobile: responsive method grid → stacked native controls → review → full-width action. Review uses the existing green theme, Vazirmatn and RTL. The preview is a sample for personalized flows; it is not a guarantee of billed segments.

| Method | Form sequence | Contract retained |
| --- | --- | --- |
| Drivers | Template/text → searchable multi-select taxi routes → search/select drivers → manual number chips → review | Web queue: driver_ids, mobiles, message, idempotency_key |
| Custom | Paste/import spreadsheet → same message → review and queue acceptance | Web queue: server batches |
| Bill bulk | Date → routes → preview → extra recipients/saved contacts → review | per-bill personalized server messages |
| Four expiry types | Status/days → routes → preview → optional test → review | existing type/mode/days/lines |
| History | Existing independent route and CSV/delivery checks | existing history APIs |

## UI decisions
Previously opened tabs retain separate local draft states, not a shared recipient list across incompatible methods. Searchable native inputs and buttons preserve keyboard behavior. Disabled actions prevent invalid or stale previews. Exact sender account/line and actual SMS cost cannot be confirmed from the sending contract. Driver and custom-list web submissions use a separate authenticated API, `/api/sms/web/send`, which accepts the entire recipient set. The legacy `/api/sms/send` contract remains available to installed mobile clients. The current user's SMS permission and line membership are verified server-side; arbitrary manual numbers retain the prior SMS permission policy. Iranian mobile formats are normalized and deduplicated. New durable operation/recipient tables are created automatically and the existing delivery queue cron dispatches at most one batch of 50 per invocation. No new progress display is introduced.

## Flows
Single: drivers → manual number or one driver → text → review → existing confirmation.
Group: custom list → paste or XLSX → review → existing confirmation → queue acceptance and operation ID; terminal results are recorded in SMS history.
Bill/expiry: set filters → preview → review → confirm. Changing filters requires a new preview.

## States and copy
Normal: «ارسال پیامک»، «جستجوی خط»، «پیش‌نمایش پیامک».
Loading: «در حال دریافت رانندگان…»، «در حال ارسال…».
Empty: «راننده‌ای با موبایل مطابق فیلتر یافت نشد».
Error: «دریافت رانندگان ناموفق بود»، «فیلتر تغییر کرده است؛ پیش‌نمایش را دوباره دریافت کنید».
Disabled: no text/recipient, pending fetch, invalid/stale preview or an in-flight registration.
Focus: scoped focus-visible outline. Native controls provide hover and disabled states; visual WCAG audit remains required.

## Validation
Run bash php/tools/build_panel_bundle.sh, node --check php/app/assets/panel.bundle.js and node php/tests/sms_workspace_ui_test.cjs. Verify each method with mocked SMS service before production. Existing workflow builds on main; branch changes need a separate build gate. No production SMS should be sent during testing.

## Backlog
Dedicated accessible contact drawer, provider-backed sender metadata, exact provider-billed estimates, cross-tab history integration, saved groups/tags, pattern and scheduling contracts, browser/mobile visual and interaction testing.

## Panel credit and remaining capacity

The send workspace has a shared credit card above the method tabs. It uses the authenticated, web-session-only `GET /api/sms/web/capacity` guarded by the same SMS permission as web sending; admin settings keep `/api/admin/sms/capacity`. Both return `credit` (rial), `cost_fa`, `cost_en`, `count_fa`, `count_en`, `checked_at` (Unix seconds) and `status` (`ok`, `disabled`, `unavailable`). Responses are private and not cached. The actual SOAP balance field is required for this view: missing balance, invalid data or provider failure are not displayed as zero. Each count is floor(balance / saved per-part tariff), separately for Persian and English; an unset tariff yields null, not a guessed value. These are estimates of single SMS parts, not a promise of recipients or provider billing. Queued messages, multipart texts and other consumers share the account balance. The card reads when opened, on manual refresh and once after sending (with a short delay); it does not add a recurring provider poll. The existing Android and queue dispatch credit contracts are unchanged.

## Web bulk dispatch operations
- `GET /api/sms/web/operations/{id}` returns the authenticated sender's queued, sent, failed, unknown and invalid counts. Registration is not proof of delivery. Per-recipient acceptance/failure is recorded in sms_log; the durable recipient table also distinguishes unknown provider outcomes from explicit failures.
- The same request key is retained for retries; equivalent normalized recipient sets and text are deduplicated while pending and for ten minutes after initial registration. Explicit provider rate rejection is retried with bounded delay; ambiguous transport outcomes and stale claimed work are marked unknown and are never automatically resent.
- The existing delivery-queue cron should run every minute. A 1,000-recipient campaign needs at least 20 batch invocations; no synchronous bulk network requests are performed from the browser or web registration handler. Provider credit and configured estimated segment costs are checked before dispatch. The provider remains authoritative for actual billed cost; when no tariff is configured, only the positive credit balance and provider response can be checked.
- Isolated tests: `php php/tests/sms_web_provider_test.php`, `php php/tests/sms_web_bulk_test.php` (disposable MySQL DB only), and the SMS workspace regression workflow.
