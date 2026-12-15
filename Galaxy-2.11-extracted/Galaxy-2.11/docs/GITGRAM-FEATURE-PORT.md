# GitGram feature migration map

The supplied GitGram README describes these capabilities. They are preserved as migration targets, not represented as working Galaxy features yet:

- Direct messages, groups, channels, saved messages/favorites.
- Replies, edits/deletes, reactions, stickers and media attachments.
- Voice messages and WebRTC voice calls.
- 24-hour stories.
- Gifts/Stars, profile frames, tags and cosmetic customization.
- Device list and new-device login alerts.

Migration rule: each feature must be implemented against Galaxy's canonical PostgreSQL domain model and authenticated Go API/WebSocket contract. Do not reuse GitGram's JSON database as the system of record. Replace the fixed phone allowlist/console OTP flow with a secure, configurable identity verification provider before public release. Keep payment-like Stars/gifts disabled until ledger, fraud and legal requirements are designed.


## Implemented first migration slice (Galaxy 2.1 update)

The Node/SQLite baseline now has a canonical conversation model and authenticated REST endpoints:

- `GET /api/conversations`
- `POST /api/conversations` (`direct`, `group`, `channel`)
- `GET /api/conversations/:id/members`
- `GET /api/conversations/:id/messages`
- `POST /api/conversations/:id/messages` (supports `replyToId`)
- `PUT /api/messages/:id` and `DELETE /api/messages/:id` (own messages only)
- `POST /api/messages/:id/reactions` and `DELETE /api/messages/:id/reactions/:emoji`
- `POST /api/messages/:id/save`, `DELETE /api/messages/:id/save`, `GET /api/saved`

All endpoints require the existing Galaxy JWT and verify conversation membership. This is a first server-side migration slice, not yet a full GitGram client/event adapter. Voice, WebRTC, stories, sticker/media upload, gifts/Stars, device management and push notifications are not implemented by this change.
