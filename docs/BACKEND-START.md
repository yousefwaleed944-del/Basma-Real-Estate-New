# Basma Real Estate Backend — Phase 1

This is the first database-backed foundation for the existing React + TypeScript + Vite project. It keeps the current frontend in place and adds a separate Express API service under `server/`.

## Stack
- Node.js + Express API
- PostgreSQL database
- Prisma ORM and versioned schema/migration
- JWT-protected, single configured admin account
- Project records with multiple unit records
- Pagination and indexed search fields
- Audit log records for admin changes

## 1. Requirements
- Node.js 20.19+ recommended
- PostgreSQL 15+ (local or hosted)

## 2. Install packages
From the project root:

```bash
npm install
```

## 3. Configure environment
Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to your PostgreSQL database. Replace the admin username, password hash, and JWT secret.

Generate the SHA-256 password hash (replace the example password with a strong password):

```bash
node -e "console.log(require('crypto').createHash('sha256').update('YOUR_LONG_UNIQUE_PASSWORD').digest('hex'))"
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never upload `server/.env` or commit it to Git.

## 4. Create the database and apply the schema
Create an empty PostgreSQL database named `basma_real_estate`, then run:

```bash
npm run db:generate
npm run db:deploy
```

For active local schema development, `npm run db:migrate` creates a migration interactively.

## 5. Run

```bash
npm run dev:all
```

Frontend: `http://localhost:5173`
API health: `http://localhost:4000/api/health`

Health returns `database: connected` only when PostgreSQL is configured and reachable.

## API (phase 1)
- `POST /api/admin/login` — admin login, returns a JWT valid for 8 hours.
- `GET /api/admin/session` — verify current admin token.
- `GET /api/projects?page=1&limit=12&q=...` — public paginated search; published projects only.
- `GET /api/projects/:idOrSlug` — published project and available units.
- `GET /api/admin/projects` — protected paginated project list.
- `POST /api/admin/projects` — protected create project.
- `PATCH /api/admin/projects/:id` — protected edit project.
- `DELETE /api/admin/projects/:id` — protected delete project and its units.
- `POST /api/admin/projects/:projectId/units` — protected add a unit.
- `PATCH /api/admin/units/:id` — protected edit a unit.
- `DELETE /api/admin/units/:id` — protected delete a unit.
- `POST /api/social/publish` — admin-only; publishing adapters remain a later phase and do not falsely report success.

Admin endpoints require `Authorization: Bearer <token>`.

## Important boundaries
- This is the backend foundation, not yet the finished admin UI integration.
- PDF import is the next phase: upload validation, extraction/OCR, a review screen, and transactional import. Do not auto-publish unreviewed extracted data.
- Configure TLS, backups, production secrets, monitoring, and rate limits before production launch.
