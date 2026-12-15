# Galaxy 2.8 — Mobile Experience

## What changed

- Android client now has a dark Galaxy shell, native bottom navigation (Chats, Groups, Saved, Profile), status/navigation bar colors, WebView security defaults, system back handling for the drawer and modal windows, and a vector launcher icon.
- iOS client now has a SwiftUI shell with native iOS bottom navigation, safe-area-aware layout, dark appearance, inline media playback configuration, and interactive-back gesture support.
- Both clients reuse the same authenticated Galaxy web client and backend, so this is a hybrid app experience rather than two independent native chat implementations.

## Required configuration

- Android: set `galaxy_web_url` in `clients/android/app/src/main/res/values/strings.xml` to the public HTTPS URL of the deployed Galaxy web client.
- iOS: set the `GALAXY_WEB_URL` process environment/build setting to the public HTTPS URL. `GalaxyAppView` is a SwiftUI library view; the containing iOS app target must host it.
- Do not use localhost for a phone connecting over the internet. The Galaxy server and web client must first be deployed with HTTPS/WSS.

## Honest feature boundary

The native bottom bar routes to existing web-client actions: groups creation, saved messages, and profile editing. Calls, native push registration, native camera capture, background upload, offline message sync, and fully native chat screens are not implemented by this update. The clients still use WKWebView/Android WebView for the shared chat UI.

## Verification

- Android Java source and manifest were reviewed; a full Gradle build requires Android SDK/Gradle dependencies and was not executed in this environment.
- iOS Swift source was reviewed; an Xcode/iOS SDK build was not executed in this environment.
- This update does not deploy Galaxy or configure a production URL.

- Shared mobile CSS now improves touch targets, iOS input sizing (prevents automatic zoom), overscroll behavior, and small-screen layout sizing.
