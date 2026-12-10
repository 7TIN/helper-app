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
src/app/            Expo Router screens: index (Home), confirm-call, messages, caregiver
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

### Phase 1 - Launcher, big tiles, chat and YouTube  `[~]`

- Home: one tile per saved contact, YouTube tile, Messages tile (placeholder).
- Contacts managed in the Caregiver screen (name, number, optional photo).
- YouTube tile opens the app through an intent, falls back to the https link.
- "Open chat" through a `wa.me` link.
- Caregiver escape hatch, i18n scaffold, keep-awake, haptics, TTS confirmation.
- Can be set as the default Home app and returns correctly after WhatsApp / YouTube and
  Back.

Acceptance: builds with `npx expo run:android`, `npx tsc --noEmit` passes, works on the M10.

### Phase 2 - One-tap WhatsApp voice / video call (Kotlin)  `[ ]`

- Query `ContactsContract.Data` for
  `vnd.android.cursor.item/vnd.com.whatsapp.voip.call` (voice) or `...video.call` (video)
  matching the phone number, build `content://com.android.contacts/data/<id>` and start
  `ACTION_VIEW` with that mimetype, package `com.whatsapp`.
- Handle: contact not saved/synced, WhatsApp missing, permission denied. Big friendly error,
  spoken. Fallback: open the chat via `wa.me`.

### Phase 3 - Voice commands  `[ ]`

- expo-speech-recognition (hi-IN / mr-IN / en-IN), big mic button, "tap once, then speak".
- Fuzzy match on `spokenName`; always confirm before calling.
- Report latency and offline behaviour on the M10.

### Phase 4 - Read and reply to messages (Kotlin)  `[ ]`

- NotificationListenerService captures WhatsApp notifications (sender, text, RemoteInput
  reply action), persists the last N.
- Messages screen: large-font list, tap to read aloud with TTS; Reply = dictate, confirm,
  send through RemoteInput; fallback to `wa.me` prefill.
- Guide through Notification Access and battery-optimization exclusion.

### Phase 5 (only if still needed) - AccessibilityService  `[ ]`

- Only to press "Send" or similar gaps. Optional, fully isolated.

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

## Open questions / assumptions

- WhatsApp call intents are undocumented and may change with WhatsApp updates. Phase 2
  isolates them in one Kotlin function.
- TTS for Hindi / Marathi depends on the voices installed on the phone. English fallback is
  used if a voice is missing.
- Hindi / Marathi strings were written by the developer and should be reviewed by a native
  speaker before shipping.
- The app is a launcher, so it needs the HOME intent filter (see `plugins/withLauncher.js`).
- While the contact list is empty, Home additionally shows a visible "Add contacts" button
  so the app can be set up. It disappears as soon as one contact exists; the hidden 5
  second corner stays the caregiver entry point afterwards.
