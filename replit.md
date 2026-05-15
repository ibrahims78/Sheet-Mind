# SheetMind

AI-powered data intelligence platform: a RAG assistant that answers questions from Excel files via WhatsApp/Telegram, plus a smart Form Generator that turns Excel files into n8n-connected request forms.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port from $PORT env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes to PostgreSQL (dev only)
- `pnpm --filter @workspace/scripts run seed-admin` — create the first admin user

## Stack

- pnpm workspaces, Node.js 20+, TypeScript 5.9
- API: Express 5 (ESM strict)
- DB: PostgreSQL 16 + Drizzle ORM + drizzle-zod
- Auth: JWT (jsonwebtoken + bcryptjs) — `admin_users` table only
- Cache: Redis 7 (for rate-limiting and session cache)
- Realtime: Socket.IO (planned)
- WhatsApp: @wppconnect-team/wppconnect (planned)
- Automation: n8n (self-hosted via Docker)
- Vector DB: Pinecone (serverless 2024+)
- AI: Gemini 2.5 Pro (primary) + GPT-4o (fallback) + Whisper (voice)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — 11-table PostgreSQL schema (source of truth)
- `lib/api-spec/openapi.yaml` — API contract (source of truth for codegen)
- `lib/api-client-react/src/generated/` — generated React Query hooks + Zod schemas
- `artifacts/api-server/src/` — Express API server
- `artifacts/api-server/src/lib/auth.ts` — JWT auth middleware
- `artifacts/api-server/src/lib/audit.ts` — audit log helper
- `artifacts/api-server/src/routes/` — all route handlers
- `scripts/src/seed-admin.ts` — seeds the first admin user

## Database Schema (11 tables)

| Table | Purpose |
|---|---|
| `admin_users` | Dashboard admin logins (NEVER mix with ai_users) |
| `ai_users` | End-users who chat via WhatsApp/Telegram |
| `ai_sessions` | AI conversation sessions per user |
| `files` | Excel files registered from Google Drive |
| `chunks` | Processed Excel row chunks for RAG |
| `query_logs` | AI query history + performance metrics |
| `form_workflows` | Form Generator projects |
| `whatsapp_sessions` | WPPConnect session state |
| `messages` | WhatsApp/Telegram message log |
| `api_keys` | API keys for admin users |
| `audit_logs` | System action audit trail |

## Architecture decisions

- `admin_users` and `ai_users` are intentionally separate tables — never merged
- All numeric counters use `sql\`column + 1\`` for atomic updates (no read-increment-save)
- Soft deletes everywhere (`status: "deleted"`) — hard deletes only via Pinecone cleanup in n8n
- JWT auth guards all routes except `/api/healthz`, `/api/auth/login`, and `/api/form-workflows/:id/submission`
- `lastDownloadedAt` tracks Form Generator downloads — NOT `lastDeployedAt`

## API Endpoints (Phase 0+1 — Auth + CRUD)

```
GET  /api/healthz
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/change-password

GET    /api/admin-users
POST   /api/admin-users
PATCH  /api/admin-users/:id

GET    /api/ai-users
POST   /api/ai-users
PATCH  /api/ai-users/:id
DELETE /api/ai-users/:id
POST   /api/ai-users/:id/regenerate-keys

GET    /api/files
POST   /api/files
DELETE /api/files/:id

GET    /api/form-workflows
GET    /api/form-workflows/:id
POST   /api/form-workflows
PUT    /api/form-workflows/:id
DELETE /api/form-workflows/:id
POST   /api/form-workflows/:id/download
POST   /api/form-workflows/:id/submission  (public, called by n8n)

GET    /api/whatsapp/sessions
POST   /api/whatsapp/sessions
PATCH  /api/whatsapp/sessions/:sessionId/status
DELETE /api/whatsapp/sessions/:sessionId
GET    /api/whatsapp/messages
```

## Environment Variables

Copy `.env.example` to `.env` and fill in values. Required:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — generate with: `openssl rand -hex 48`
- `PORT` — assigned by workflow
- Optional: `REDIS_URL`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `PINECONE_API_KEY`

## Gotchas

- Always run `pnpm run typecheck` before committing — catches Express 5 type issues early
- `zod/v4` — all schema files must import from `"zod/v4"` not `"zod"` (drizzle-zod compatibility)
- Use `String(req.params["id"])` — Express 5 types params as `string | string[]`
- `$crypto` does NOT work in n8n Code nodes — use `require('crypto')` inside the code block
- Pinecone filter uses `metadata.file_id` — never namespace as metadata
- Docker is for production; in Replit dev the DB is provisioned via the Database integration

## User preferences

- Arabic comments in spec are for context only — code must be in English
- Phase-by-phase development — do not move to next phase until current phase tests pass
