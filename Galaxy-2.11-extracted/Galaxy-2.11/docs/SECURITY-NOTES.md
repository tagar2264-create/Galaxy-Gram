# Security and release gates

- GitGram's README documents an `ALLOWED_PHONES` allowlist and login codes printed to the server console when no Telegram bot is configured. This is not a public self-service registration flow; replace it before launch.
- GitGram persists application state to a JSON file and contains a large server/client coupling. Do not expose it as a second public production server.
- Foundation is a development baseline. Set a unique random `JWT_SECRET` of at least 32 characters, strict `WEB_ORIGIN`, HTTPS, rate limits, secure headers, request validation, and managed secrets before deployment.
- Review authorization for every chat, attachment, group, channel, gift, call and story operation; enforce membership on the server.
- Add database migrations, backups, restore drills, audit logging, abuse controls and account recovery.
- Signal Protocol must be integrated using a maintained implementation and reviewed key lifecycle; do not invent cryptography or claim E2E protection until verified.
- WebRTC calling needs STUN/TURN configuration, abuse controls and HTTPS. The source's presence of signaling code alone does not prove reliable calling.
- No license file was present in the supplied GitGram archive. Verify upstream ownership/license and get permission before publishing or redistributing a derivative.

### Profile images
Profile image uploads are accepted only as PNG/JPEG/WebP data URLs, with a 1.5 MB encoded-input limit. The Express JSON parser is capped at 3 MB. This is a practical starter implementation; for larger-scale deployment, move image bytes to object storage and keep only a storage key in PostgreSQL.
