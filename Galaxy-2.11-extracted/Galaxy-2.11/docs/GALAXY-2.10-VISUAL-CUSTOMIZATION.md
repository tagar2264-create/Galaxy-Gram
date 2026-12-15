# Galaxy 2.10 — visual customization migration

## Added in the Galaxy client

- Ambient effect selector: snow, hearts, or off.
- Effects are drawn on a lightweight pointer-transparent canvas; they do not intercept taps or clicks.
- Independent color pickers for the main accent, UI borders/frames, and primary text. Browser color pickers provide custom RGB/hex color selection.
- Preferences are saved in `localStorage` on the current device and restored on the next launch.
- Existing GitGram-inspired screen formats (standard, 16:9, 4:3, 5:4) and compact chat-list setting remain available.
- The existing RocketGram/GitGram sticker and avatar-frame image assets are already present in Galaxy. Their SHA-256 hashes were checked against the supplied RocketGram archive; the files are byte-identical.

## Settings

Open Galaxy → Settings (gear icon). Choose the ambient effect and use the color controls to change the accent, borders/frames, and text color. Choose “Без эффекта” to disable snow/hearts. Turning off “Включить визуальные эффекты” disables the ambient canvas as well as the existing pulse effect.

## Important migration boundary

This update ports the visual customization slice, not the entire GitGram or RocketGram product. GitGram's original server uses a separate Socket.IO event protocol and JSON persistence. It must not be started beside Galaxy or connected to Galaxy's accounts as-is. The following features still require proper Galaxy API/database migration and end-to-end testing: 24-hour stories, WebRTC calls, voice-message recording/upload, gifts/Stars and balances, GitPlus/tags, device/session management and login alerts, push notifications, and full media handling. Existing Galaxy features must continue to use Galaxy's own account and message store.

## Verification

- `node --check` passed for the Galaxy web entry point and ambient-effects module.
- RocketGram's five sticker files and three avatar-frame files were verified byte-identical to the assets already shipped in Galaxy.
- Full Vite production build and browser/device testing were not run because project dependencies are not installed in this environment.
