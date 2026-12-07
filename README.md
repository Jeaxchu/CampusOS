# CampusOS

A student planner for university and college life: assignments and deadlines, subjects with study materials and notes, a timetable and calendar, exams with revision checklists, a Pomodoro study planner, and GPA tracking.

## Get the Android app

1. Open **Releases** on this repository and download `CampusOS.apk` from the latest build (on your phone, or send it to your phone).
2. Open the file. If Android asks, allow installing apps from your browser or file manager.
3. Open CampusOS, set up your semester, and allow notifications when asked.

Every change pushed to `main` builds a new APK automatically (see **Actions**). Installing a newer APK updates the app and keeps your data.

## Where data lives

- **Android app:** everything, including uploaded files, is saved on the phone only. Use **Settings → Back up → Export** now and then to keep a copy, and **Import** to restore it (for example on a new phone).
- **Web version (Claude artifact):** saved to the owner's Claude account and synced across devices. The two versions do not sync with each other; move data between them with Export and Import.

## Reminders

On Android, deadline, exam and study reminders are scheduled with the phone's own notification system, so they arrive even when the app is closed. On Android 12 and later, allow "Alarms & reminders" when asked so they arrive on time.

## Project layout

- `www/`: the app itself (plain HTML, CSS and JavaScript, no build step).
- `capacitor.config.json`, `package.json`: the Capacitor wrapper that turns `www/` into an Android app.
- `.github/workflows/android.yml`: builds the APK on GitHub.
- `assets/`: app icon source images.
- `android-config/debug.keystore`: the signing key for personal installs. It keeps every build signed the same way so updates install over the previous version. It uses the standard debug password and is only for personal sideloading, not for the Play Store.

## Build on your own computer (optional)

Needs Node 24, JDK 21 and the Android SDK.

```
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
