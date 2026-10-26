# Basma Smart Share — backend and single-admin access

## Backend added
- Express API in `server/index.cjs` (default port 4000).
- `POST /api/admin/login` issues an 8-hour signed JWT for the one admin configured in `server/.env`.
- `GET /api/admin/session` and `POST /api/social/publish` require that JWT and reject requests without admin authorization.
- Login rate limiting, Helmet, CORS allowlist, input validation, HTTPS URL validation, and server-side-only credentials.
- Vite proxies `/api` to `http://localhost:4000` during development.

## Setup
1. Run `npm install`.
2. Copy `server/.env.example` to `server/.env`.
3. Generate a SHA-256 hash for a strong admin password:
   `node -e "console.log(require('crypto').createHash('sha256').update('YOUR_STRONG_PASSWORD').digest('hex'))"`
4. Generate a random JWT secret:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
5. Set `ADMIN_USERNAME`, `ADMIN_PASSWORD_SHA256`, and `ADMIN_JWT_SECRET` in `server/.env`. Never commit this file.
6. Start both apps with `npm run dev:all` (or use `npm run dev` and `npm run dev:server` in separate terminals).
7. Open `/admin/social-publishing` and sign in with the configured admin credentials.

## Important publishing status
The backend now enforces single-admin access, but actual social publishing is not yet enabled. The API deliberately returns an error instead of pretending a post was published. Each platform needs official API credentials and a tested server-side adapter:
- Facebook Page and Instagram Professional: Meta Graph API setup, permissions, Page ID/access token and Instagram account ID.
- WhatsApp: WhatsApp Business Platform credentials and compliant message/template flow; this does not post to a social feed.
- Telegram: bot token and destination channel/group ID, with the bot granted posting rights.

The server currently validates configuration and denies unauthorized requests, but its publish handler intentionally returns HTTP 501 until those adapters are implemented and verified. Never put platform tokens in React/Vite variables.

## Production hardening
Use HTTPS, set `FRONTEND_ORIGINS` to the real frontend origin, store `.env` as host secrets, use a persistent admin/session strategy, and protect the rest of the admin dashboard with the same authorization system. The route's publishing API is protected; other admin pages are outside this feature's scope.
