# Galaxy 2.11 — merged source baseline

This repository combines the three supplied source archives as a **careful integration baseline**:

- `server/node-foundation/` — Galaxy Foundation 0.2 retained as the currently runnable Node.js/Express + Socket.IO + SQLite baseline.
- `legacy/gitgram/` — complete GitGram source retained for feature migration and compatibility review. Its old server is **not mounted or executed** by Galaxy.
- `legacy/galaxy-project/` — Galaxy Project 1.0 retained as a UI/reference snapshot.
- `clients/web/` — working Foundation web client copy (dark-purple theme).
- `services/`, `clients/android`, `clients/ios`, `db/postgres/` — GALAXY CORE architecture scaffolds and contracts.

## Important status

This is not a finished production messenger. The integration does not yet make GitGram's entire feature set work through Galaxy's API. GitGram has a tightly coupled Socket.IO protocol and JSON-file persistence; directly starting both servers would create two incompatible accounts/data stores. Its source is preserved separately so features can be migrated deliberately. GitGram has no license file in the supplied archive; obtain/verify permission before redistributing its code or publishing a derivative.

The current runnable baseline still uses SQLite. PostgreSQL schema, Go/Python/C++ service scaffolds, Android Java and iOS Swift scaffolds are included but are not yet production integrations. Signal Protocol, FCM/APNs, TURN infrastructure, native mobile builds, media storage and cloud deployment are not complete.

## Run the existing baseline (desktop/server required)

```bash
cd server/node-foundation
cp .env.example .env
npm install
npm run dev
```

In another terminal, if needed:

```bash
cd server/node-foundation
npm run web
```

The web client defaults to `http://localhost:3000`. To test remotely, configure a deployed HTTPS API and `VITE_API_URL`; never expose the development server directly to the public internet.

## Architecture

See `docs/GALAXY-CORE-ARCHITECTURE.md`, `docs/INTEGRATION-STATUS.md`, and `docs/SECURITY-NOTES.md`.


## Galaxy 2.1 first GitGram migration slice

Authenticated conversation APIs have been added to the existing Node/SQLite baseline. They cover direct/group/channel records, membership, paginated messages, replies, own-message editing/deletion, reactions and saved messages. See `docs/GITGRAM-FEATURE-PORT.md` for routes and limits. This does not yet connect the legacy GitGram browser client, implement media/calls/stories/gifts, or switch runtime storage to PostgreSQL.


## Galaxy 2.3 integration update

This build wires the conversation API to the web interface, adds authenticated Socket.IO conversation rooms, optional Firebase push delivery, a standalone Python media upload worker, a Go/PostgreSQL readiness service, a C++ utility module, PWA shell files and Android/iOS WebView shells. See `docs/INTEGRATION-STATUS.md` for exact completion boundaries.

**Runtime truth:** the active Node API still uses SQLite. PostgreSQL, Signal Protocol, native mobile capabilities and production cloud hosting are not fully activated by this source bundle. No cloud account, Firebase secret, APNs key, domain or database credentials are included.

## Galaxy 2.5 UI integration

See `docs/GALAXY-2.5-CHANGELOG.md` for the latest UI changes, imported RocketGram assets, source-license notes and verification limits.


## Galaxy 2.9 — GitGram screen controls

Added GitGram-inspired display formats (standard, 16:9, 4:3, 5:4), viewport stretch behavior, compact layout preference and configurable accent color in Galaxy Settings. The GitGram server and JSON account store remain isolated; see `docs/GALAXY-2.9-GITGRAM-SCREEN-MODES.md`.


## Galaxy 2.10 — GitGram/RocketGram visual migration

Settings now include selectable snow/hearts/off effects and independent custom RGB color pickers for accent, interface borders/frames, and primary text. Existing screen formats, sticker images, and avatar frame assets remain in the Galaxy client. See `docs/GALAXY-2.10-VISUAL-CUSTOMIZATION.md` and `docs/GITGRAM-ROCKETGRAM-PORT-MATRIX.md` for exact migration status; stories, WebRTC, voice messages, gifts/Stars, and device management are not yet ported.


## Galaxy 2.11 — monochrome icon update

- Added a consistent monochrome SVG outline icon set; settings, menu, close, logout and send controls no longer use emoji/text glyphs.
- Preserved the 2.10 snow/hearts selector, RGB colors and screen-ratio controls.
- Preserved the supplied RocketGram project under `legacy/rocketgram/` for auditing and future Galaxy-native migration; its server is not started.
- See `docs/GALAXY-2.11-ICON-MIGRATION.md` and `docs/GITGRAM-ROCKETGRAM-PORT-MATRIX.md` for exact integration status.
