# Galaxy 2.5 — interface and media integration

## Changes in this build

- Added a reusable accessible modal/dialog module in `server/node-foundation/client/web/ui/modal.js`.
- Replaced browser `prompt()` flows for starting a direct chat and creating a group with Galaxy dialogs.
- Added a settings dialog with local-device preferences for effects, compact chat list and sound preference. These settings are local UI preferences; sound notifications are not yet wired to a notification engine.
- Added an in-client search dialog that filters messages currently loaded in the open view. It is not a server-wide search index.
- Added a sticker picker and five RocketGram sticker images. Stickers are transported as a small text marker in the existing message body and rendered as images by the web client.
- Replaced several text glyphs with consistent inline SVG icons.
- Added responsive modal styling and mobile bottom-sheet behavior.
- Added RocketGram avatar-frame PNG assets as source assets for a later profile-decoration feature. Profile frame selection is not connected to account storage in this build.

## Source integration notes

- GitGram's existing modal flow was reviewed and used as a reference for the need for reusable, navigable dialogs. Galaxy now has its own modular dialog implementation rather than copying the legacy one wholesale.
- Telegram Web K was reviewed for componentized popup organization and accessibility/interaction patterns. Its repository declares `GPL-3.0-only`; no Telegram Web K source code or bundled assets were copied into Galaxy. Copying its implementation would require a compatible licensing decision for Galaxy.
- RocketGram's sticker and avatar-frame PNGs were copied from the user-provided archive. That archive did not include a separate license file; the asset source notice is in `server/node-foundation/public/assets/ASSET-SOURCES.md`. Confirm redistribution rights before public distribution.

## Verification

- `node --check` passed for the changed client modules and the existing server entry points.
- A production Vite build and browser end-to-end tests were not run in this workspace because dependencies are not installed here.
- Existing backend endpoints and message transport were not changed by this UI pass.

## Known limitations retained

- Stickers are currently a small bundled catalog; sticker management/upload is not implemented.
- Search only filters messages already loaded in the current view.
- Appearance preferences are device-local and do not sync across devices.
- Avatar frames are included as assets but not yet selectable/persisted in user profiles.
- Calls, Signal Protocol end-to-end encryption, full media delivery and native mobile apps remain separate unfinished work.

## Galaxy 2.6 — Profile persistence
- Added idempotent PostgreSQL migrations for profile bio, avatar image data, and avatar frame.
- Added authenticated `PATCH /api/me/profile` with display-name, bio, frame, MIME type, and image-size validation.
- Added profile editor with image picker and three RocketGram avatar frames.
- Avatar image and frame are rendered in profile and message avatars; profile settings persist across devices.
- Increased JSON request limit to 3 MB to support validated profile image uploads (maximum 1.5 MB).
- Kept the user directory response lightweight; it does not include full base64 avatar payloads.
