# SMS workspace redesign — design and compatibility

## Scope
Existing seven methods and the independent history page remain. The taxi route selects recipients, never the SMS sender. Sender selection, stored groups/tags, exact cost per personalized message, provider patterns and arbitrary scheduling are not implemented because no matching contract exists.

## Information architecture
Desktop: workspace heading → sender information → seven method controls → method-specific form → recipient count and message preview → primary action. Mobile: responsive method grid → stacked native controls → review → full-width action. Review uses the existing green theme, Vazirmatn and RTL. The preview is a sample for personalized flows; it is not a guarantee of billed segments.

| Method | Form sequence | Contract retained |
| --- | --- | --- |
| Drivers | Template/text → searchable taxi route → search/select drivers → manual number chips → review | driver_ids, mobiles, message |
| Custom | Paste/import spreadsheet → same message → review and chunk progress | 50-recipient batches |
| Bill bulk | Date → routes → preview → extra recipients/saved contacts → review | per-bill personalized server messages |
| Four expiry types | Status/days → routes → preview → optional test → review | existing type/mode/days/lines |
| History | Existing independent route and CSV/delivery checks | existing history APIs |

## UI decisions
Previously opened tabs retain separate local draft states, not a shared recipient list across incompatible methods. Searchable native inputs and buttons preserve keyboard behavior. Disabled actions prevent invalid or stale previews. Exact sender account/line and actual SMS cost cannot be confirmed from the sending contract. Driver selection over 50 is blocked rather than silently truncated by the existing API; the custom list continues to batch.
No PHP, schema, sender, scheduled reminder or message delivery service changes are required.

## Flows
Single: drivers → manual number or one driver → text → review → existing confirmation.
Group: custom list → paste or XLSX → review → existing confirmation → progress and result.
Bill/expiry: set filters → preview → review → confirm. Changing filters requires a new preview.

## States and copy
Normal: «ارسال پیامک»، «جستجوی خط»، «پیش‌نمایش پیامک».
Loading: «در حال دریافت رانندگان…»، «در حال ارسال…».
Empty: «راننده‌ای با موبایل مطابق فیلتر یافت نشد».
Error: «دریافت رانندگان ناموفق بود»، «فیلتر تغییر کرده است؛ پیش‌نمایش را دوباره دریافت کنید».
Disabled: no text/recipient, pending fetch, invalid/stale preview or driver count over server cap.
Focus: scoped focus-visible outline. Native controls provide hover and disabled states; visual WCAG audit remains required.

## Validation
Run bash php/tools/build_panel_bundle.sh, node --check php/app/assets/panel.bundle.js and node php/tests/sms_workspace_ui_test.cjs. Verify each method with mocked SMS service before production. Existing workflow builds on main; branch changes need a separate build gate. No production SMS should be sent during testing.

## Backlog
Dedicated accessible contact drawer, provider-backed sender metadata, role-safe credit and exact estimates, cross-tab history integration, saved groups/tags, pattern and scheduling contracts, browser/mobile visual and interaction testing.
