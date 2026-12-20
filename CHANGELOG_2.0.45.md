# خطیار — 2.0.45 (2026-12-20)

- Show the four configured registration limits per scheduled interval in My Attendance → Work Shift, including overnight day offsets and substitute shifts. Preserve legacy overall and floating policies.
- Fix the daily performance cached-data error path referencing an out-of-scope schedule loader; retry the selected date and ignore obsolete async responses.
- Keep attendance delivery in chronological order across exhausted retries, filtered flushes and manual replays; retain pending assets on missing or negative acknowledgements. Verify the queue owner's active token before delivery.
- Preserve the previous official download fallback until the signed replacement APK is actually public.
