---
name: khatyar-rn-expo
description: Diagnose Khatyar Expo, React Native, Hermes and native Android build failures.
---

# khatyar-rn-expo

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Read mobile/package.json, mobile/app.config.js and the failing workflow before selecting versions. Run npm run validate:babel from mobile when Babel/config changes. Read only the first causal Gradle error from a saved log, not the whole build log.
Native canonical sources live in mobile/plugins, including khatyar-radio-native; generated mobile/android is not authoritative. Preserve native local changes; never run clean prebuild over them. Compare Gradle/Kotlin/JDK requirements with .github/workflows/build-android-myket.yml and mobile build scripts. Do not bump app/dependency versions or build/publish APKs for skill-only changes. Device validation is separate from VM/Node tests.
