# Galaxy 2.3 — integration status

This is an expanded integration build, not a production-ready public messenger.

## Connected in this source tree

- Node/Express API remains the active account and chat backend, using SQLite.
- Authenticated conversation REST API: direct chats, groups, channels, membership checks, message history, replies, edit/delete, reactions and saved messages.
- Socket.IO conversation rooms: authenticated users can join only conversations where they are members; room messages are broadcast to that room.
- Responsive web client now lists conversations, creates direct chats and groups, opens conversation history, sends room messages and displays saved messages.
- Optional Firebase Admin push delivery. Device tokens can be registered for Android/iOS/web; push sends generic text-free notifications. Android FCM and iOS APNs delivery require correct Firebase project credentials and APNs key configuration.
- Python media worker has a size-limited, content-type allowlisted upload endpoint and optional internal-key protection. Storage is local disk only; the worker is not yet called by the web client.
- Go service has health and PostgreSQL readiness endpoints. It checks PostgreSQL connectivity but does not yet own the canonical chat API.
- C++ library contains a small message-size validation utility; it is not yet bound into Node, Android or iOS.
- Android and iOS contain WebView shells for the hosted web app. They are not full native chat implementations.
- Web app has a minimal PWA manifest and shell service worker. API/socket traffic is not cached for offline messaging.

## Not yet connected / requires further work

- PostgreSQL is a target schema and Go readiness dependency only. The active Node API still uses SQLite; no live data migration or dual-write exists.
- Signal Protocol is not implemented. The schema includes preliminary prekey tables only. Do not describe chats as end-to-end encrypted until a vetted Signal client library, key lifecycle, multi-device sessions, safety-number verification and interoperability tests are complete.
- FCM/APNs are inactive until credentials, native app identifiers, entitlements and device tokens are configured.
- Media upload worker is not yet connected to the client or message attachments; local worker disk is not durable production object storage.
- No production cloud deployment, domain, TLS certificate, backups, monitoring, abuse controls or uptime guarantee is configured.
- GitGram legacy features such as stories, gifts, stickers, voice/video calls, channels moderation and rich media have not all been ported into the active Galaxy client/API.

## Important security notes

- Set a unique JWT_SECRET of at least 32 characters and keep service credentials out of source control.
- Use HTTPS/WSS in hosted deployments. Restrict CORS to the real app origin.
- Keep Firebase service-account JSON secret. Push notifications intentionally contain no message plaintext.
- Set GALAXY_INTERNAL_KEY if the Python media worker is reachable beyond a private network.
- Before public launch add rate limits, email/phone verification, account recovery, reporting/blocking, upload malware scanning, object storage, audit logging and independent security review.

## Galaxy 2.6 update (2026-12-15)
- PostgreSQL remains the runtime database in `server/node-foundation/server/src/db.js`; the profile work extends this existing PostgreSQL path.
- Added persisted profile bio, avatar image (data URL), and avatar frame selection.
- Added server-side validation: 160-character bio, 32-character display name, allowlisted frame IDs, PNG/JPEG/WebP only, 1.5 MB image cap.
- Added profile editor in the web client and frame rendering from `/assets/frames/`.
- Verification: `node --check` passed for the changed server and client JavaScript modules. Full Vite build/runtime integration test was not run because npm dependencies are not installed and the package registry/cache was unavailable in the build environment.
- Render deployment and live PostgreSQL migration were not run; they require an actual Render database/service and account authorization.
