# SMS workspace redesign — design and compatibility

## Scope
Existing seven methods and the independent history page remain. The taxi route selects recipients, never the SMS sender. Sender selection, stored groups/tags, provider-exact billed cost, provider patterns and arbitrary scheduling are not implemented because no matching contract exists.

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
Previously opened tabs retain separate local draft states, not a shared recipient list across incompatible methods. Searchable native inputs and buttons preserve keyboard behavior. Disabled actions prevent invalid or stale previews. Exact sender account/line and actual SMS cost cannot be confirmed from the sending contract. Driver and custom-list web submissions use a separate authenticated API, `/api/sms/web/send`, which accepts the entire recipient set. The legacy `/api/sms/send` contract remains available to installed mobile clients. The current user's SMS permission and line membership are verified server-side; arbitrary manual numbers retain the prior SMS permission policy. Iranian mobile formats are normalized and deduplicated. New durable operation/recipient tables are created automatically and the existing delivery queue cron dispatches at most one batch of 50 per invocation. The queue progress modal shows authoritative recipient states.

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

The send workspace has a shared credit card above the method tabs. It uses the authenticated, web-session-only `GET /api/sms/web/capacity` guarded by the same SMS permission as web sending; admin settings keep `/api/admin/sms/capacity`. Both return `credit` (rial), `cost_fa`, `cost_en`, `count_fa`, `count_en`, `checked_at` (Unix seconds) and `status` (`ok`, `disabled`, `unavailable`). Responses are private and not cached. The actual SOAP balance field is required for this view: missing balance, invalid data or provider failure are not displayed as zero. Each count is floor(balance / saved per-part tariff), separately for Persian and English; an unset tariff yields null, not a guessed value. These are estimates of single SMS parts, not a promise of recipients or provider billing. Queued messages, multipart texts and other consumers share the account balance. The card reads when opened, on manual refresh and once after sending (with a short delay); it does not add a recurring provider poll. The legacy Android send contract remains unchanged. Manual web sends use the same authoritative credit field for admission and dispatch.

## Web bulk dispatch operations
- `GET /api/sms/web/operations/{id}` returns the authenticated sender's queued, sent, failed, unknown and invalid counts. Registration is not proof of delivery. Per-recipient acceptance/failure is recorded in sms_log; the durable recipient table also distinguishes unknown provider outcomes from explicit failures.
- The same request key is retained for retries; equivalent normalized recipient sets and text are deduplicated while pending and for ten minutes after initial registration. Explicit provider rate rejection is retried with bounded delay; ambiguous transport outcomes and stale claimed work are marked unknown and are never automatically resent.
- The existing delivery-queue cron should run every minute. A 1,000-recipient campaign needs at least 20 batch invocations; the web registration handler checks credit once before enqueuing, and does not send any bulk provider messages synchronously. Provider credit and configured estimated segment costs are checked again before dispatch.
- Isolated tests: `php php/tests/sms_web_provider_test.php`, `php php/tests/sms_web_bulk_test.php` (disposable MySQL DB only), and the SMS workspace regression workflow.

## Mandatory pre-send credit check
- Admission uses the real provider balance (not the cached credit card), effective unique recipients and the complete rendered text. A missing applicable positive tariff, invalid balance, provider failure or insufficient credit rejects the whole request before operation, request-key, recipient, queue or SMS history creation. The rejection is HTTP 402 (insufficient), 422 (missing/unusable tariff) or 424 (provider balance unavailable); 409 means the shared dispatch lock is busy. Retrying an already accepted idempotent operation does not reserve again.
- The existing shared MySQL dispatch lock serializes credit checks, admission, pending edits, direct workspace sends and the web worker. Available balance deducts the estimated obligations of all active web operations across users and manual legacy fallback queue entries. An edit replaces its prior obligation rather than counting it twice; cancellation and final outcomes release the obligation. No schema or application version change is required.
- Persian/non-ASCII text and ASCII text requiring Unicode use the Persian tariff; GSM ASCII extension characters and supplementary Unicode characters count as two units, with multipart limits of 153/67 units and no split escape/surrogate pairs. The applicable per-part tariff must be saved in rial; no guessed/default price authorizes sending.
- Bill, expiry and test/sample manual routes precompute the actual individualized texts (including extra bill recipients) before the first send. An explicit provider rejection for insufficient balance stops the remaining direct messages and does not create a retry for the rejected message. Manual fallback queue retries are guarded as well. The operation worker checks the current balance for the complete outstanding campaign before each provider batch; a credit rejection aborts the remainder.
- This is an estimated-cost guard against oversubscribing the account within the manual web workspace, not an atomic provider reservation. External consumers, automatic system notifications and the installed Android client retain their existing contracts and can independently change the balance; actual provider tariffs and billing remain authoritative. If a previously affordable campaign becomes unaffordable during sending, accepted messages cannot be recalled, and the unsent remainder is stopped.

- Negin SOAP credit exhaustion (code 14, including per-recipient error entries in `pMessageIds`) is a terminal provider refusal even when the latest balance check passed. Confirmed accepted IDs are retained; unmapped or ambiguous recipients are not automatically retried. Direct and legacy queue sends expose the credit rejection; the worker stops further SMS attempts for that invocation while other delivery channels continue. SOAP code 2 is an invalid line, not the REST status 2. Tariffs remain manually configured.

## Low-balance warning (no new cron)
- Settings → SMS → Low-credit warning: disabled until an admin selects active users with valid mobiles and enables it. Default threshold is 1,000,000 toman (= 10,000,000 rial). Up to 20 recipients; duplicate normalized phones receive one SMS. Message supports `{threshold}` and `{balance}` in toman. Dedicated admin-only GET/PUT; general settings cannot read/write the alert state/config.
- Authoritative credit reads in existing flows observe the current balance but never send inside a credit preflight. Existing DeliveryQueue::process checks when idle as well; extra balance polls are throttled to 10 minutes and failures do not reset the alert latch. A fresh low snapshot triggers one alert in that low episode. Recovery at or above threshold re-arms it; observations must be valid, and account changes reset the account-specific latch. Concurrent workers use existing dispatch lock and a separate named alert lock. No new cron, database schema, or Android build is needed.
- Actual rendered SMS cost is checked with existing Persian/English tariffs; if funds/tariff are unavailable or provider explicitly refuses, the existing in-app notification plus Push/messenger pathway is attempted for affected active users. Persist the alert claim before external delivery (no automatic retry of a possibly accepted SMS); record per-phone acceptance/failure and aggregate outcomes. Accepted by provider is not confirmed handset delivery. A crash after claim can leave the warning marked unknown; no repeated SMS until an observed recovery. No continuous detection is possible while the existing cron and all real balance reads are inactive.
