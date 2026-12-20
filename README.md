# Focus Lock 2.0 (real Android app)

The screens are the web app from Google AI Studio (React). They run inside a real Android app
(Capacitor), and a native Kotlin layer does the things a web page can't:

- lists the apps installed on the phone, with their real icons
- turns on the three Android permissions (accessibility, notification access, device admin)
- blocks the apps you tick (a full-screen cover appears over them)
- silences all notifications except calls and alarms
- stops Focus Lock from being uninstalled during a lock
- runs daily schedules (Premium) on its own, even if the app is closed
- Google Play subscription: Rs 50/month or Rs 200/year

## Build the APK (no Android Studio needed)
1. Put this whole project in a GitHub repository (upload the files inside this folder).
   The hidden folder `.github` may not upload: if so, create `.github/workflows/build.yml`
   with "Add file > Create new file" and paste the contents of that file.
2. GitHub > Actions > "Build APK" > Run workflow. Wait for the green tick (5-10 minutes the first time).
3. Open the run, download the artifact "FocusLock-apk", unzip, and install `app-debug.apk`.

## First-time setup on the phone
Open Focus Lock and tap Enable on the three permission rows. Each opens an Android screen:
- App blocker: Settings > Accessibility > Focus Lock app blocker > On
- Notification blocker: switch Focus Lock on
- Uninstall protection: tap Activate
If Android says "Restricted setting": Settings > Apps > Focus Lock > three-dot menu > Allow restricted settings, then try again.
Also set Settings > Apps > Focus Lock > Battery to Unrestricted so the phone never stops the blocker.

## Notes
- Strict mode: a running lock can't be stopped from the app. Test with 2 minutes first.
- A running lock can be extended but never shortened; the native layer ignores attempts to shorten it.
- The test APK can't buy subscriptions (Google only allows that in the Play Store copy).
  Premium features (schedules, sessions over 60 minutes) need Premium.
- Not compiled by the author: the first GitHub build is the first real build. If it fails, copy the error.

## Putting the subscription on Google Play
1. Google Play developer account (one-time $25).
2. Actions > "Make signing key (run once)" > Run. Download "FocusLock-signing-key-KEEP-PRIVATE".
3. Repo > Settings > Secrets and variables > Actions > add: KEYSTORE_BASE64 (keystore.b64.txt contents),
   KEYSTORE_PASSWORD, KEY_PASSWORD, KEY_ALIAS (from passwords.txt).
4. Actions > "Build release for Google Play" > Run. Download app-release.aab.
5. Play Console > Create app > upload the .aab to Internal testing.
6. Monetize > Subscriptions > Create subscription, product ID exactly `focus_premium`, with two base plans:
   `monthly` (1 month, Rs 50) and `yearly` (1 year, Rs 200). Activate both.
7. Add yourself as a License tester to try buying free.
8. Complete the Accessibility and Device admin declaration forms before going public.

## Folder map
- src/            the web screens (React)
- src/lib/native.ts          bridge to the native code
- android/app/src/main/java/com/focuslock/app/   native Kotlin (blocker, plugin, billing)
