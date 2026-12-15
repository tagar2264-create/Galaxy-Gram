# Galaxy 2.8 — Mobile Experience

- Replaced the Android placeholder WebView activity with a styled Galaxy mobile shell and four native navigation actions.
- Added Android system back behavior for the drawer and modal dialogs, secure WebView defaults, status/navigation bar colors, and launcher vector icon.
- Replaced the iOS bare WebView wrapper with a SwiftUI shell and native tab bar using SF Symbols.
- Added mobile touch target, keyboard/input, viewport and overscroll refinements to the shared client.
- Added setup and feature-boundary documentation.

This remains a hybrid client: chat screens are rendered by the shared web client. Native voice/video calls, push registration, background media tasks and offline sync remain future work.
