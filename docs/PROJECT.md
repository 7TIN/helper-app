# helperapp

A senior-friendly Android launcher for a 70+ first-time smartphone user. It replaces the
home screen with very large tiles, one tap per action, spoken feedback and optional voice
control. Built for one person: the author's grandmother.

## What it is for

- Call relatives on WhatsApp (voice / video).
- Read and reply to WhatsApp messages.
- Watch YouTube.
- Everything reachable with one big tap, no gestures, menus or tiny icons.

## Target device

| | |
|---|---|
| Phone | Samsung Galaxy M10 (SM-M105F/G) |
| OS | Android 8.1 (API 27) up to Android 10 (API 29) |
| RAM | 2-3 GB |
| CPU | Exynos 7870, armeabi-v7a and arm64-v8a |
| Distribution | Sideloaded APK, no Play Store |

Performance is judged on a **release build** (`npx expo run:android --variant release`).
Keep both ABIs, keep the dependency list small, avoid heavy animation libraries.

## Stack

- **React Native / Expo (dev build, not Expo Go)** - all UI, navigation, i18n, contact
  storage (AsyncStorage), voice intent parsing.
- **Kotlin local Expo module** (`modules/helperapp-native`) - ContactsContract lookup for
  WhatsApp call rows, NotificationListenerService, default-launcher check, opening system
  settings pages.
- **Config plugins** (`plugins/`) - every change to the generated AndroidManifest. The
  generated `android/` folder is gitignored and must never be edited by hand.

## Android constraints we design around

1. WhatsApp has no official API for personal accounts. We only use deep links
   (`https://wa.me/<number>?text=`), Android intents, ContactsContract data rows,
   NotificationListenerService and (last resort, Phase 5) AccessibilityService.
2. Android 10+ blocks starting activities from the background. WhatsApp / YouTube / a call
   are only launched directly from a tap or a voice command while helperapp is in the
   foreground. Never from a background service or a notification callback.
3. Samsung kills background services aggressively. The Caregiver screen therefore carries
   a battery-optimization checklist.

## UX rules (non-negotiable)

- Tiles at least 140dp tall, full width or max 2 columns; text at least 28sp, bold, high
  contrast, never light grey.
- One screen = one purpose. No gestures, swipes, hamburger menus, small icons or scrolling
  on the home screen.
- Every tile has a large icon/photo **and** a text label.
- Haptic feedback and spoken confirmation on tap ("Calling Mangesh").
- Calls go through a confirm screen with two huge buttons (Yes / No).
- All UI strings live in one i18n file: English, Hindi, Marathi; default language is
  configurable.
- Caregiver escape hatch: 5 second long-press on a corner opens the Caregiver screen.
- Keep the screen awake in the foreground; resume cleanly from Home without losing state.

## Repository layout

```
src/app/            Expo Router screens: index (Home), confirm-call, contacts,
                    caregiver (settings), messages, reply, voice
src/components/     BigTile, BigButton, ContactAvatar, CaregiverCorner
src/config/         tiles.ts (home tiles), theme.ts
src/i18n/           all UI strings + language provider (en / hi / mr)
src/services/       whatsapp.ts, youtube.ts, speech.ts, haptics.ts, native.ts
src/storage/        contacts.ts, settings.ts
modules/helperapp-native/   Kotlin Expo module (isDefaultLauncher, settings intents, ...)
plugins/withLauncher.js     HOME intent filter + singleTask
docs/               this file
```

## Phases

Status legend: `[x]` done, `[~]` in progress, `[ ]` not started.

### Phase 1 - Launcher, big tiles, chat and YouTube  `[x]`

- Home: one tile per saved contact, YouTube tile, Messages tile (placeholder).
- Contacts managed on the Contacts screen (name, number, optional photo).
- YouTube tile opens the app through an intent, falls back to the https link.
- "Open chat" through a `wa.me` link.
- Caregiver escape hatch, i18n scaffold, keep-awake, haptics, TTS confirmation.
- Can be set as the default Home app and returns correctly after WhatsApp / YouTube and
  Back.

Acceptance: builds with `npx expo run:android`, `npx tsc --noEmit` passes, works on the M10.

### Phase 2 - One-tap WhatsApp voice / video call (Kotlin)  `[x]`

- `startWhatsAppCall` in `HelperappNativeModule.kt` queries `ContactsContract.Data` for
  `vnd.android.cursor.item/vnd.com.whatsapp.voip.call` (voice) or `...video.call` (video),
  matches the number against the row's DATA columns, and starts `ACTION_VIEW` on
  `content://com.android.contacts/data/<id>` with package `com.whatsapp`.
- Handles contact not saved/synced, WhatsApp missing and permission denied with a big
  spoken error. Falls back to the chat.
- The number must exist in the phone's Contacts and be synced by WhatsApp.

### Phase 3 - Voice commands  `[x]`

- expo-speech-recognition (hi-IN / mr-IN / en-IN), big mic button, "tap once, then speak".
- Keyword intent parser (`src/services/voice.ts`), fuzzy match on `spokenName` and `name`.
- Always confirms on the call screen before calling.
- The recognition import is guarded so Expo Go keeps working.

### Phase 4 - Read and reply to messages (Kotlin)  `[x]`

- `HelperappNotificationListener` captures WhatsApp notifications (sender, text), stores
  the last 30 in SharedPreferences and exposes the RemoteInput reply action.
- Messages screen: large-font list, tap to read aloud with TTS; Reply = dictate, then send
  through RemoteInput; fallback to `wa.me` prefill.
- Caregiver guides through Notification Access and battery-optimization exclusion.

### Phase 5 (only if still needed) - AccessibilityService  `[ ]` deferred

- Phase 4 sends replies through `RemoteInput`, which is the documented Android mechanism.
  An AccessibilityService is only needed if a real device shows a gap (for example
  WhatsApp ignoring the RemoteInput reply). Fully optional and isolated if it becomes
  necessary.

## Build and run

Prerequisites: Android SDK + platform tools (`adb`), a phone with USB debugging, and
Node.js 22.13+ / bun.

```sh
bun install
bunx expo prebuild --platform android --clean    # regenerates android/ from app.json + plugins
bunx expo run:android                           # debug dev build on the phone
bunx expo start                                 # JS/UI reloads after the first native build
bunx expo run:android --variant release          # performance / launcher check
```

Kotlin, Gradle or manifest changes need a rebuild. JS/UI changes reload instantly.
The generated `android/` folder is gitignored - never edit it by hand.

### Build an installable APK

```sh
# Option A: build and install directly on the connected phone
bunx expo run:android --variant release

# Option B: build the APK only (no phone needed)
cd android
.\gradlew.bat assembleRelease        # Windows
./gradlew assembleRelease           # macOS / Linux
# -> android/app/build/outputs/apk/release/app-release.apk

# install it
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

The Expo template signs release builds with the debug keystore, which is fine for
sideloading. Without adb, copy the APK to the phone and tap it (allow "install unknown
apps" for the file manager).

EAS alternative: `bunx eas-cli build -p android --profile preview` (needs an Expo account;
`eas.json` is in the repo).

### Build in GitHub Actions (free)

`.github/workflows/android.yml` runs on every push to `main` (or manually from the Actions
tab). It installs dependencies, typechecks, lints, runs `expo prebuild`, builds
`assembleRelease` and uploads the APK as the `helperapp-release-apk` artifact.

1. Push the repository to GitHub (the project rule "never push" applies to agents - the
   owner pushes).
2. Open the repo's **Actions** tab -> **Android APK** -> **Run workflow** (or push to main).
3. When the run finishes, download the APK from the run's **Artifacts** section.
4. Install it on the phone.

Public repositories get unlimited standard-runner minutes; private repositories use the
free monthly quota of the GitHub plan.

### First run on the phone

1. Settings -> Apps -> Default apps -> Home app -> helperapp (or the Caregiver shortcut).
2. Allow Contacts (for calls) and Microphone (for voice) when asked.
3. Grant notification access (Caregiver -> Notification access).
4. Remove battery restrictions for helperapp and WhatsApp (Caregiver checklist).
5. Save the family numbers in the phone's Contacts app and let WhatsApp sync them.

## On-device test checklist - Phase 1

1. Install the build and open helperapp.
2. Home shows the YouTube and Messages tiles (and the "no contacts" card at first).
3. Long-press the bottom-right corner for 5 seconds: Caregiver opens.
4. Caregiver: add a contact (name, number, optional photo). Go back: the contact tile
   appears on Home with its photo or big initial.
5. Tap the contact tile: the confirm screen speaks "Call <name>?". Yes opens the WhatsApp
   chat for that number (Phase 1 stand-in for the call), No returns Home.
6. Tap YouTube: the YouTube app opens. Back returns to helperapp Home.
7. Tap Messages: the placeholder opens. Back returns Home.
8. Caregiver -> "Set helperapp as Home app": pick helperapp. Press the Home button:
   helperapp appears.
9. Open WhatsApp and YouTube, then press Home / Back: helperapp resumes instantly and
   keeps its state (singleTask).
10. Change language to Hindi and Marathi: every screen updates. TTS may stay English if
    the phone has no Hindi/Marathi voice installed.
11. Leave helperapp untouched for a minute: the screen stays awake.
12. Caregiver -> battery settings: allow helperapp (and WhatsApp) without restrictions.
13. Repeat 2, 4-7 and 9-10 on a release build and check scrolling/animation smoothness.

## On-device test checklist - Phase 2 (calls)

Prerequisite: the person is saved in the phone's Contacts app and visible in WhatsApp
contacts. Use the installed dev/release build, not Expo Go.

1. Tap a contact tile -> Yes: the WhatsApp call screen for that person opens.
2. Deny the contacts permission: a big spoken error appears.
3. Use a number that is not in Contacts: a big error appears and the chat opens.
4. Press Back during / after the call: helperapp Home is still there.
5. If the call screen does not open, capture what WhatsApp shows - the lookup lives in
   `startWhatsAppCall` / `findCallDataId` and is the only place to patch.

## On-device test checklist - Phase 3 (voice)

1. Tap Speak, allow the microphone, say "Call Mangesh": the confirm screen shows Mangesh.
2. Say "Open YouTube": YouTube opens.
3. Say "Messages": the Messages screen opens.
4. Say something unrelated: "I did not understand" is spoken.
5. Switch language to Hindi / Marathi and repeat (needs a hi-IN / mr-IN speech model).
6. Note the time between speaking and the confirm screen (latency), and whether it works
   offline.

## On-device test checklist - Phase 4 (messages)

Prerequisite: notification access granted, battery optimization off, WhatsApp
notifications enabled.

1. Receive a WhatsApp message while helperapp runs: it appears in Messages.
2. Tap the message: it is read aloud.
3. Tap Reply, dictate, Send: the message arrives in WhatsApp.
4. Clear the notification before replying: the app reports failure and offers WhatsApp.
5. Deny notification access: Messages explains how to turn it on.

## Open questions / assumptions

- WhatsApp call intents are undocumented and may change with WhatsApp updates. Phase 2
  isolates them in one Kotlin function.
- TTS for Hindi / Marathi depends on the voices installed on the phone. English fallback is
  used if a voice is missing.
- Hindi / Marathi strings were written by the developer and should be reviewed by a native
  speaker before shipping.
- The app is a launcher, so it needs the HOME intent filter (see `plugins/withLauncher.js`).
- While the contact list is empty, Home additionally shows a visible "Add contacts" button
  so the app can be set up. It stays visible once contacts exist and opens the Contacts
  screen; the hidden 5 second corner opens the Caregiver settings.
