# Galaxy 2.11 — monochrome interface icons

- Replaced text-glyph menu, close, logout and send controls with SVG outline icons.
- Expanded the shared icon library for settings, calls, stories, gifts, media, microphone, editing, deletion, reply, security, display and visual settings.
- Icons use `currentColor`, no colored fills, a consistent 1.8px stroke, accessible labels and visible keyboard focus.
- Kept the selected snow/hearts visual effect, RGB accent/frame/font colors and screen-ratio settings from 2.10.

## Source preservation

The supplied RocketGram source is preserved under `legacy/rocketgram/` for auditing and feature-by-feature adaptation. Its server is not started by Galaxy. GitGram remains preserved under `legacy/gitgram/`.

## Important migration status

Preserving source is not the same as integrating its behavior. Galaxy's current runtime still does not provide full parity for every GitGram/RocketGram feature. In particular, stories, complete voice-message recording, production WebRTC signaling, gifts/Stars ledger and shop, GitPlus, device/session center and login alerts still require Galaxy-native server/API work. The original source servers use different persistence and authentication contracts and must not be run as Galaxy services.
