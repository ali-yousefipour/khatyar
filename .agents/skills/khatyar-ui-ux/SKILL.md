---
name: khatyar-ui-ux
description: Implement Khatyar Persian RTL UI, Jalali dates, Vazirmatn and accessible screen states.
---

# khatyar-ui-ux

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Inspect mobile/src/theme.js/themeContext.js and the active screen, or php/tools/panel_source.jsx and its consumers. Reuse actual fonts/tokens rather than introducing a second theme. Preserve Persian digits, Jalali dates, Tehran time, units and role-dependent menus. Read guide section 12.
Cover safe area, keyboard/scroll, loading/empty/error/retry/no-access, focus, long labels and stale async responses. Appearance-only tasks must keep calculations, HTTP contracts and PHP/MySQL behavior unchanged. For panel changes run bash ./tools/build_panel_bundle.sh from php and node --check app/assets/panel.bundle.js, and review source/bundle diff together. Report device/browser visual checks separately from source assertions.
