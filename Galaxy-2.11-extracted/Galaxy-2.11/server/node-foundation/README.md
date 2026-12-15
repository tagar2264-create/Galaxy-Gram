# Galaxy Messenger — independent foundation

A clean-room project, not a fork or a code merge of Telegram Web K, GitGram, or RocketGram. This first milestone contains working nickname/password accounts, a persistent SQLite database, authenticated real-time global chat, a responsive web client, and an Electron Windows shell.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Setup
1. Copy `.env.example` to `.env`.
2. Set `JWT_SECRET` to a random secret with at least 32 characters.
3. Install dependencies: `npm install`
4. Start API and web client together: `npm run dev`
5. Open `http://localhost:5173`.

The API listens on `http://localhost:3000`. SQLite data is stored in `data/galaxy.sqlite`.

## Windows desktop shell
With the API and Vite dev server running, use another terminal and run `npm run desktop`.

## Current milestone
- Registration/login by nickname and password; passwords are bcrypt-hashed.
- JWT-backed REST and Socket.IO authentication.
- SQLite persistence for accounts and messages.
- Live global room and message history.
- Responsive dark/purple web interface.
- Electron shell with context isolation and Node integration disabled.

## Not implemented yet
Private chats, groups, channels, uploads, voice/video calls, phone linking, push notifications, gifts, stars, stickers, custom wallpapers/themes, and mobile builds. The UI labels upcoming sections rather than pretending these functions work.

## Security and deployment notes
This is an early development milestone, not a production-ready public service. Before public deployment add rate limiting, email/phone verification, password reset, abuse reporting/moderation, backups, observability, upload scanning, TLS, secure deployment secrets, and a production client build served from the same trusted origin. No code can guarantee availability without VPN in every country/network; that depends on hosting, DNS, ISP and local restrictions.

## Licensing
The project is authored independently. No third-party project source has been merged. Before reusing code or assets from GitGram or RocketGram, inspect their exact license and notices. Telegram Web K is GPL-3.0 according to the prior project discussion; this project uses no Telegram Web K source code.

## Galaxy 2.3 optional integrations

- Copy `.env.example` to `.env`; set a random `JWT_SECRET` (32+ characters).
- Node API remains SQLite-backed. `FIREBASE_SERVICE_ACCOUNT_JSON` enables Firebase Admin push delivery after Android FCM and iOS APNs are configured in the Firebase project.
- Python media worker: `pip install -r ../services/python-media/requirements.txt` from its folder, then `uvicorn main:app --host 0.0.0.0 --port 8090`. Set the same `GALAXY_INTERNAL_KEY` in any trusted caller and worker environment.
- Go core: `cd ../../services/go-core && go mod download && go run .`; set `DATABASE_URL` to enable `/ready` PostgreSQL checks.
- The mobile projects are shells for a hosted web URL, not complete native apps. Do not publish them as finished mobile clients.

## Galaxy 2.4 — PostgreSQL + Render
Active API now uses PostgreSQL (`DATABASE_URL`) instead of SQLite. Tables are created automatically on start. After `npm run build` the API also serves the web client (`dist`) from the same URL, so one Render web service is enough. See `render.yaml` in the repository root (Blueprint). Existing SQLite data is not migrated.
