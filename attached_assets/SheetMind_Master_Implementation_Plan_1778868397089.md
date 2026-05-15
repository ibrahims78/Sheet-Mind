# SheetMind — خطة التنفيذ الرئيسية v1.0
**منصة ذكاء البيانات الموحدة**
**تاريخ الإعداد:** مايو 2026
**الحالة:** جاهزة للتنفيذ

---

## نظرة عامة على المشروع

SheetMind منصة متكاملة تجمع بين:
1. **SheetMind AI** — مساعد ذكاء اصطناعي يُجيب على الأسئلة من ملفات Excel عبر WhatsApp/Telegram
2. **Form Generator** — محرك توليد نماذج طلبات ذكية مرتبطة بسير عمل n8n

### المستودعات المرجعية
- `ibrahims78/WhatsApp-Bot` — backend كامل (API Server + Dashboard)
- `ibrahims78/Professional-Execution-Plan` — Form Generator (React)
- `attached_assets/SheetMind_Workflows_1778847729489.json` — n8n Workflow كامل
- `attached_assets/SheetMind_Replit_Prompt_1778846477025.md` — v1 prompt (Phases 1-8)
- `attached_assets/SheetMind_Replit_Prompt_v2_1778845288152.md` — v2 prompt (Phase 9)

### التقنيات الأساسية
```
Runtime     : Node.js 20 + TypeScript (ESM)
Package Mgr : pnpm workspaces
Frontend    : React 19 + Vite + Tailwind CSS v4
Backend     : Express 5 + Drizzle ORM + PostgreSQL
Realtime    : Socket.IO
WhatsApp    : @wppconnect-team/wppconnect
Automation  : n8n (self-hosted)
Cache       : Redis 7
Vector DB   : Pinecone
AI          : Gemini 2.5 Pro + GPT-4o (fallback) + Whisper
Containers  : Docker + Docker Compose
```

---

## هيكل المشروع النهائي

```
sheetmind/
├── artifacts/
│   ├── api-server/              ← Express API (WhatsApp + Auth + Routes)
│   │   ├── src/
│   │   │   ├── app.ts
│   │   │   ├── index.ts
│   │   │   ├── lib/
│   │   │   │   ├── whatsapp-manager.ts
│   │   │   │   ├── auth.ts
│   │   │   │   ├── rate-limit.ts
│   │   │   │   ├── audit.ts
│   │   │   │   └── logger.ts
│   │   │   └── routes/
│   │   │       ├── sessions.ts
│   │   │       ├── send.ts
│   │   │       ├── users.ts
│   │   │       ├── ai-users.ts    ← جديد
│   │   │       ├── files.ts       ← جديد
│   │   │       ├── api-keys.ts
│   │   │       ├── audit-logs.ts
│   │   │       ├── dashboard.ts
│   │   │       ├── form-workflows.ts ← جديد
│   │   │       └── n8n-workflow.ts
│   │   ├── Dockerfile.api
│   │   └── package.json
│   │
│   └── dashboard/               ← React Frontend
│       ├── src/
│       │   ├── features/
│       │   │   ├── sessions/
│       │   │   ├── users/
│       │   │   ├── ai-users/      ← جديد
│       │   │   ├── files/         ← جديد
│       │   │   ├── api-keys/
│       │   │   ├── audit-logs/
│       │   │   ├── analytics/
│       │   │   ├── query-logs/
│       │   │   └── form-generator/ ← من Professional-Execution-Plan
│       │   └── ...
│       ├── Dockerfile.dashboard
│       └── package.json
│
├── lib/
│   ├── db/
│   │   └── src/schema/
│   │       ├── index.ts
│   │       ├── admin_users.ts     ← إعادة تسمية من users.ts
│   │       ├── ai_users.ts        ← جديد
│   │       ├── sessions.ts        ← موجود (whatsapp sessions)
│   │       ├── ai_sessions.ts     ← جديد (جلسات AI المستخدمين)
│   │       ├── messages.ts
│   │       ├── api_keys.ts
│   │       ├── audit_logs.ts
│   │       ├── files.ts           ← جديد
│   │       ├── chunks.ts          ← جديد
│   │       ├── query_logs.ts      ← جديد
│   │       └── form_workflows.ts  ← جديد
│   └── ...
│
├── n8n-workflows/
│   ├── WF1_auth_session.json
│   ├── WF2_drive_sync.json
│   ├── WF3_rag_query.json
│   ├── WF4_voice.json
│   ├── WF5_excel_gen.json
│   ├── WF6_notifications.json
│   ├── WF7_session_monitor.json
│   ├── WF8_form_submission.json
│   └── WF9_notify_sheetmind.json
│
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.example
└── pnpm-workspace.yaml
```

---

## قواعد مطلقة (يجب احترامها في كل مرحلة)

1. **لا localStorage أبداً** — كل الحالة في PostgreSQL أو Redis أو ذاكرة React فقط
2. **TypeScript صارم** — `strict: true` في كل tsconfig، لا `any` إلا مع تعليق مبرر
3. **لا hardcoded secrets** — كل الأسرار في `.env` فقط
4. **كل endpoint محمي** — لا route بدون `requireAuth` ما لم يكن health check
5. **كل خطأ موثّق** — pino logger في كل catch block
6. **لا مسارات GitHub مباشرة في الكود** — الكود يُنسخ محلياً في Step 0
7. **atomic SQL للعدادات** — `sql\`count + 1\`` دائماً، لا get→increment→save
8. **Pinecone namespace = fileId** — لا filter خاطئ على namespace كـ metadata
9. **typeVersion إلزامي** في كل n8n node
10. **اختبار بعد كل Phase** قبل الانتقال للتالية

---

---

# PHASE 0 — التهيئة البيئية والاستيراد المسبق
**الهدف:** بيئة تطوير كاملة + نقل كل الكود المرجعي قبل بدء البناء
**الزمن المقدر:** 1-2 ساعة

---

## الخطوة 0.1 — نقل الكود المرجعي

```bash
# 1. استنساخ مستودع WhatsApp-Bot كنقطة بداية
git clone https://github.com/ibrahims78/WhatsApp-Bot.git sheetmind
cd sheetmind

# 2. استنساخ form-generator في مكان مؤقت
git clone https://github.com/ibrahims78/Professional-Execution-Plan.git /tmp/pep

# 3. نسخ form-generator إلى artifacts
cp -r /tmp/pep/artifacts/form-generator artifacts/dashboard/src/features/form-generator-source

# 4. نسخ n8n workflow المرجعي
mkdir -p n8n-workflows/reference
cp /tmp/workflow_reference.json n8n-workflows/reference/SheetMind_Complete.json
```

**ملاحظة:** ملف `SheetMind_Workflows_1778847729489.json` يُنسخ كمرجع فقط — سيُعالَج وتُصحَّح أخطاؤه في Phase 3-6.

---

## الخطوة 0.2 — إعداد البيئة

### ملف `.env.example` الكامل
```env
# ── Database ──────────────────────────────────────────────
DATABASE_URL=postgresql://sheetmind:password@localhost:5432/sheetmind_db
POSTGRES_USER=sheetmind
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_DB=sheetmind_db

# ── Redis ─────────────────────────────────────────────────
REDIS_URL=redis://localhost:6379

# ── Auth ──────────────────────────────────────────────────
JWT_SECRET=generate_with_openssl_rand_hex_48

# ── WhatsApp ──────────────────────────────────────────────
CHROME_PATH=/usr/bin/chromium
PUPPETEER_SKIP_DOWNLOAD=true
APP_PORT=5005

# ── n8n ───────────────────────────────────────────────────
N8N_HOST=localhost
N8N_PORT=5678
N8N_WEBHOOK_NOTIFY=http://n8n:5678/webhook/notify-internal
N8N_API_KEY=your_n8n_api_key

# ── AI APIs ───────────────────────────────────────────────
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=your_gemini_key

# ── Pinecone ──────────────────────────────────────────────
PINECONE_API_KEY=your_pinecone_key
PINECONE_INDEX_HOST=https://your-index.svc.region.pinecone.io

# ── CORS ──────────────────────────────────────────────────
ALLOWED_ORIGINS=https://yourdomain.com

# ── Notifications ─────────────────────────────────────────
ADMIN_TELEGRAM_CHAT_ID=your_admin_chat_id
```

---

## الخطوة 0.3 — Docker Compose

```yaml
# docker-compose.yml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --save 60 1 --loglevel warning
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 3

  api:
    build:
      context: .
      dockerfile: Dockerfile.api
    environment:
      DATABASE_URL: ${DATABASE_URL}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      CHROME_PATH: ${CHROME_PATH}
      PUPPETEER_SKIP_DOWNLOAD: "true"
      APP_PORT: 5005
    ports:
      - "5005:5005"
    volumes:
      - wa_tokens:/app/artifacts/api-server/tokens
      - uploaded_files:/app/artifacts/api-server/public
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped

  dashboard:
    build:
      context: .
      dockerfile: Dockerfile.dashboard
    ports:
      - "3000:3000"
    depends_on:
      - api
    restart: unless-stopped

  n8n:
    image: n8nio/n8n:latest
    environment:
      DB_TYPE: postgresdb
      DB_POSTGRESDB_HOST: postgres
      DB_POSTGRESDB_DATABASE: ${POSTGRES_DB}
      DB_POSTGRESDB_USER: ${POSTGRES_USER}
      DB_POSTGRESDB_PASSWORD: ${POSTGRES_PASSWORD}
      N8N_HOST: ${N8N_HOST}
      N8N_PORT: 5678
      N8N_PROTOCOL: http
      EXECUTIONS_DATA_SAVE_ON_SUCCESS: none
      EXECUTIONS_DATA_SAVE_ON_ERROR: all
    ports:
      - "5678:5678"
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      postgres:
        condition: service_healthy
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
  wa_tokens:
  uploaded_files:
  n8n_data:
```

---

## الخطوة 0.4 — إعداد pnpm workspace

```yaml
# pnpm-workspace.yaml
packages:
  - artifacts/*
  - lib/*
  - scripts
```

```json
// package.json (root)
{
  "name": "sheetmind",
  "private": true,
  "scripts": {
    "dev": "docker-compose -f docker-compose.dev.yml up",
    "build": "pnpm --filter @workspace/db run push && pnpm -r run build",
    "db:push": "pnpm --filter @workspace/db run push",
    "db:push-force": "pnpm --filter @workspace/db run push-force"
  }
}
```

---

## 🧪 اختبار Phase 0

```bash
# يجب أن تنجح جميع هذه الأوامر:

# 1. Docker Compose يرفع بدون أخطاء
docker-compose up -d postgres redis
docker-compose ps  # الحالة: healthy

# 2. pnpm install يعمل
pnpm install

# 3. TypeScript يُجمَّع
pnpm -r run typecheck

# 4. البيئة كاملة
test -f .env && echo "✅ .env موجود"
```

**✅ معيار النجاح:** كل الخدمات تعمل، pnpm install نظيف، لا أخطاء TypeScript.

---

## 📝 توثيق Phase 0

```markdown
## Phase 0 — تم ✅
- تاريخ التنفيذ: ___________
- البيئة: Replit / Docker / Local
- إصدار Node.js: ___________ (يجب ≥ 20)
- إصدار pnpm: ___________ (يجب ≥ 9)
- ملاحظات: ___________
```

---

---

# PHASE 1 — قاعدة البيانات والمخطط الكامل
**الهدف:** Schema PostgreSQL كامل لكل جداول المشروع
**الزمن المقدر:** 2-3 ساعات

---

## الخطوة 1.1 — فصل جداول المستخدمين (قرار معماري حرج)

> **السبب:** المشروع يحتوي على نوعين من المستخدمين لا يجب خلطهما:
> - **Admin Users** — يدخلون Dashboard بـ username/password ويديرون النظام
> - **AI Users** — يتفاعلون مع المساعد عبر WhatsApp/Telegram باستخدام ON Key

```typescript
// lib/db/src/schema/admin_users.ts
// (إعادة تسمية users.ts الموجود — لا تعديل على البنية)
import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const adminUsersTable = pgTable("admin_users", {
  id                : serial("id").primaryKey(),
  username          : text("username").notNull().unique(),
  email             : text("email"),
  passwordHash      : text("password_hash").notNull(),
  role              : text("role").notNull().default("employee"), // admin | employee
  permissions       : text("permissions"),          // JSON granular permissions
  maxSessions       : integer("max_sessions"),       // null = unlimited
  isActive          : boolean("is_active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt         : timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt         : timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                       .$onUpdate(() => new Date()),
});

export const insertAdminUserSchema = createInsertSchema(adminUsersTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;
export type AdminUser = typeof adminUsersTable.$inferSelect;
```

```typescript
// lib/db/src/schema/ai_users.ts  ← جديد كلياً
import { pgTable, text, serial, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiUsersTable = pgTable("ai_users", {
  id          : serial("id").primaryKey(),
  fullName    : text("full_name").notNull(),
  phone       : text("phone").notNull().unique(),    // رقم الهاتف (E.164)
  onKey       : text("on_key").notNull().unique(),   // مفتاح التفعيل (ON + 4 chars)
  offKey      : text("off_key").notNull(),            // مفتاح الإيقاف (OFF + 3 chars)
  language    : text("language").notNull().default("ar"), // ar | en | mixed
  status      : text("status").notNull().default("active"), // active | suspended | deleted
  allowedFiles: text("allowed_files"),               // JSON array of file IDs
  createdAt   : timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt   : timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                 .$onUpdate(() => new Date()),
});

export const insertAiUserSchema = createInsertSchema(aiUsersTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertAiUser = z.infer<typeof insertAiUserSchema>;
export type AiUser = typeof aiUsersTable.$inferSelect;
```

---

## الخطوة 1.2 — جداول جلسات AI

```typescript
// lib/db/src/schema/ai_sessions.ts  ← جديد
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiSessionsTable = pgTable("ai_sessions", {
  id          : serial("id").primaryKey(),
  aiUserId    : integer("ai_user_id").notNull(),  // FK → ai_users.id
  platform    : text("platform").notNull(),        // telegram | whatsapp
  chatId      : text("chat_id").notNull(),
  status      : text("status").notNull().default("active"), // active | expired | terminated
  startedAt   : timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  lastActivity: timestamp("last_activity", { withTimezone: true }).notNull().defaultNow(),
  endedAt     : timestamp("ended_at", { withTimezone: true }),
  messageCount: integer("message_count").notNull().default(0),
});

export const insertAiSessionSchema = createInsertSchema(aiSessionsTable).omit({
  id: true, startedAt: true, lastActivity: true,
});
export type InsertAiSession = z.infer<typeof insertAiSessionSchema>;
export type AiSession = typeof aiSessionsTable.$inferSelect;
```

---

## الخطوة 1.3 — جداول الملفات والـ Chunks

```typescript
// lib/db/src/schema/files.ts  ← جديد
import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const filesTable = pgTable("files", {
  id           : serial("id").primaryKey(),
  googleFileId : text("google_file_id").notNull().unique(),
  fileName     : text("file_name").notNull(),
  checksum     : text("checksum"),          // MD5 of last synced content
  status       : text("status").notNull().default("active"), // active | deleted
  chunkCount   : integer("chunk_count").notNull().default(0),
  lastSyncedAt : timestamp("last_synced_at", { withTimezone: true }),
  createdAt    : timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt    : timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                  .$onUpdate(() => new Date()),
});

export const insertFileSchema = createInsertSchema(filesTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertFile = z.infer<typeof insertFileSchema>;
export type File = typeof filesTable.$inferSelect;
```

```typescript
// lib/db/src/schema/chunks.ts  ← جديد
import { pgTable, text, serial, timestamp, integer, boolean, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const chunksTable = pgTable("chunks", {
  id          : serial("id").primaryKey(),
  fileId      : integer("file_id").notNull(),    // FK → files.id
  sheetName   : text("sheet_name").notNull(),
  rowNumber   : integer("row_number").notNull(),
  contentText : text("content_text").notNull(),
  checksum    : text("checksum").notNull(),
  pineconeId  : text("pinecone_id"),
  version     : integer("version").notNull().default(1),
  isDeleted   : boolean("is_deleted").notNull().default(false),
  updatedAt   : timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                 .$onUpdate(() => new Date()),
}, (table) => ({
  // منع التكرار: file + sheet + row فريد
  uniqueChunk: unique().on(table.fileId, table.sheetName, table.rowNumber),
}));

export const insertChunkSchema = createInsertSchema(chunksTable).omit({
  id: true, updatedAt: true,
});
export type InsertChunk = z.infer<typeof insertChunkSchema>;
export type Chunk = typeof chunksTable.$inferSelect;
```

---

## الخطوة 1.4 — جدول سجل الاستعلامات

```typescript
// lib/db/src/schema/query_logs.ts  ← جديد
import { pgTable, text, serial, timestamp, integer, real, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const queryLogsTable = pgTable("query_logs", {
  id             : serial("id").primaryKey(),
  aiUserId       : integer("ai_user_id").notNull(),
  aiSessionId    : integer("ai_session_id"),
  question       : text("question").notNull(),
  answer         : text("answer"),
  confidenceScore: real("confidence_score"),  // 0.0 - 1.0
  modelUsed      : text("model_used"),         // gemini-2.5-pro | gpt-4o
  responseTimeMs : integer("response_time_ms"),
  wasFallback    : boolean("was_fallback").notNull().default(false),
  language       : text("language").default("ar"),
  cacheHit       : boolean("cache_hit").notNull().default(false),
  timestamp      : timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQueryLogSchema = createInsertSchema(queryLogsTable).omit({
  id: true, timestamp: true,
});
export type InsertQueryLog = z.infer<typeof insertQueryLogSchema>;
export type QueryLog = typeof queryLogsTable.$inferSelect;
```

---

## الخطوة 1.5 — جدول Form Workflows

```typescript
// lib/db/src/schema/form_workflows.ts  ← جديد
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const formWorkflowsTable = pgTable("form_workflows", {
  id               : serial("id").primaryKey(),
  adminUserId      : integer("admin_user_id").notNull(),  // FK → admin_users.id
  name             : text("name").notNull(),
  orgName          : text("org_name").notNull(),
  config           : text("config").notNull(),   // JSON كامل لـ ProjectConfig (form-generator)
  webhookPath      : text("webhook_path"),        // مسار الـ webhook في n8n
  submissionsCount : integer("submissions_count").notNull().default(0),
  // lastDownloadedAt (لا lastDeployedAt) — التنزيل يدوي وليس deploy تلقائي
  lastDownloadedAt : timestamp("last_downloaded_at", { withTimezone: true }),
  createdAt        : timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt        : timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                      .$onUpdate(() => new Date()),
});

export const insertFormWorkflowSchema = createInsertSchema(formWorkflowsTable).omit({
  id: true, createdAt: true, updatedAt: true, submissionsCount: true,
});
export type InsertFormWorkflow = z.infer<typeof insertFormWorkflowSchema>;
export type FormWorkflow = typeof formWorkflowsTable.$inferSelect;
```

---

## الخطوة 1.6 — تحديث `schema/index.ts`

```typescript
// lib/db/src/schema/index.ts
export * from "./admin_users";
export * from "./ai_users";
export * from "./ai_sessions";
export * from "./sessions";       // whatsapp_sessions (موجود من WhatsApp-Bot)
export * from "./messages";       // whatsapp messages (موجود)
export * from "./api_keys";       // موجود
export * from "./audit_logs";     // موجود
export * from "./files";          // جديد
export * from "./chunks";         // جديد
export * from "./query_logs";     // جديد
export * from "./form_workflows"; // جديد
```

---

## الخطوة 1.7 — إنشاء أول Admin User (Seed)

```typescript
// scripts/seed-admin.ts
import { db, adminUsersTable } from "@workspace/db";
import { hashPassword } from "../artifacts/api-server/src/lib/auth";

async function seed() {
  const existing = await db.select().from(adminUsersTable).limit(1);
  if (existing.length > 0) {
    console.log("Admin already exists — skipping seed");
    return;
  }

  await db.insert(adminUsersTable).values({
    username          : "admin",
    passwordHash      : hashPassword("Admin@123"),
    role              : "admin",
    mustChangePassword: true,   // يُجبر على تغيير كلمة المرور عند أول دخول
  });

  console.log("✅ Admin user created: admin / Admin@123");
  console.log("⚠️  يجب تغيير كلمة المرور فوراً عند تسجيل الدخول");
}

seed().catch(console.error).finally(() => process.exit());
```

---

## 🧪 اختبار Phase 1

```bash
# 1. Push schema إلى PostgreSQL
pnpm --filter @workspace/db run push

# 2. التحقق من إنشاء الجداول (11 جدول متوقع)
psql $DATABASE_URL -c "\dt" | grep -E "admin_users|ai_users|ai_sessions|whatsapp_sessions|messages|api_keys|audit_logs|files|chunks|query_logs|form_workflows"
# يجب أن يظهر 11 جدول

# 3. TypeScript بدون أخطاء
pnpm --filter @workspace/db run typecheck

# 4. Seed الـ admin
pnpm --filter scripts run seed-admin

# 5. التحقق من الـ admin
psql $DATABASE_URL -c "SELECT username, role, must_change_password FROM admin_users;"
```

**اختبارات يدوية:**
- [ ] الجداول الـ 11 موجودة في PostgreSQL
- [ ] لا أخطاء TypeScript في lib/db
- [ ] admin user موجود مع mustChangePassword = true
- [ ] unique constraints تعمل (on_key، phone)

**✅ معيار النجاح:** 11 جدول، لا أخطاء TypeScript، admin user موجود.

---

## 📝 توثيق Phase 1

```markdown
## Phase 1 — تم ✅
- تاريخ التنفيذ: ___________
- عدد الجداول المُنشأة: 11
- الجداول الجديدة: ai_users, ai_sessions, files, chunks, query_logs, form_workflows
- admin user أُنشئ: نعم / لا
- ملاحظات: ___________
```

---

---

# PHASE 2 — API Server — المصادقة وإدارة الجلسات
**الهدف:** Express API كامل مع Auth + WhatsApp sessions
**المرجع:** `artifacts/api-server/` من WhatsApp-Bot
**الزمن المقدر:** 3-4 ساعات

---

## الخطوة 2.1 — تحديث App.ts لـ adminUsersTable

**المشكلة:** `app.ts` يشير إلى `usersTable` — نُحدّثه ليشير إلى `adminUsersTable`.

```typescript
// في artifacts/api-server/src/app.ts
// تغيير السطر:
import { db, usersTable } from "@workspace/db";
// إلى:
import { db, adminUsersTable } from "@workspace/db";

// وتغيير كل الاستخدامات:
// usersTable → adminUsersTable
```

---

## الخطوة 2.2 — إضافة Routes لـ AI Users

```typescript
// artifacts/api-server/src/routes/ai-users.ts  ← جديد
import { Router } from "express";
import { db, aiUsersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { v4 as uuidv4 } from "uuid";

const router = Router();

// GET /ai-users — قائمة المستخدمين
router.get("/ai-users", requireAuth, requireAdmin, async (req, res) => {
  const users = await db.select().from(aiUsersTable).orderBy(aiUsersTable.createdAt);
  res.json(users);
});

// POST /ai-users — إنشاء مستخدم AI جديد
router.post("/ai-users", requireAuth, requireAdmin, async (req, res) => {
  const { fullName, phone, language = "ar", allowedFiles = [] } = req.body;
  if (!fullName || !phone) {
    res.status(400).json({ error: "fullName and phone are required" });
    return;
  }

  // توليد مفاتيح فريدة
  const onKey  = "ON"  + uuidv4().replace(/-/g, "").substring(0, 4).toUpperCase();
  const offKey = "OFF" + uuidv4().replace(/-/g, "").substring(0, 3).toUpperCase();

  const [user] = await db.insert(aiUsersTable).values({
    fullName,
    phone: phone.replace(/\D/g, ""), // تنظيف الرقم
    onKey,
    offKey,
    language,
    allowedFiles: JSON.stringify(allowedFiles),
  }).returning();

  res.status(201).json(user);
});

// PATCH /ai-users/:id — تعديل (ملفات مسموحة، status، لغة)
router.patch("/ai-users/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { allowedFiles, status, language, fullName } = req.body;
  const updates: any = {};

  if (allowedFiles !== undefined) updates.allowedFiles = JSON.stringify(allowedFiles);
  if (status      !== undefined) updates.status       = status;
  if (language    !== undefined) updates.language      = language;
  if (fullName    !== undefined) updates.fullName      = fullName;

  const [user] = await db.update(aiUsersTable).set(updates)
    .where(eq(aiUsersTable.id, id)).returning();

  if (!user) { res.status(404).json({ error: "AI user not found" }); return; }
  res.json(user);
});

// DELETE /ai-users/:id — soft delete
router.delete("/ai-users/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.update(aiUsersTable)
    .set({ status: "deleted" })
    .where(eq(aiUsersTable.id, id));
  res.sendStatus(204);
});

export default router;
```

---

## الخطوة 2.3 — إضافة Routes لـ Files

```typescript
// artifacts/api-server/src/routes/files.ts  ← جديد
import { Router } from "express";
import { db, filesTable, chunksTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router = Router();

// GET /files — قائمة الملفات
router.get("/files", requireAuth, async (req, res) => {
  const files = await db.select().from(filesTable)
    .where(eq(filesTable.status, "active"))
    .orderBy(filesTable.createdAt);
  res.json(files);
});

// POST /files — تسجيل ملف Google Drive جديد
router.post("/files", requireAuth, requireAdmin, async (req, res) => {
  const { googleFileId, fileName } = req.body;
  if (!googleFileId || !fileName) {
    res.status(400).json({ error: "googleFileId and fileName are required" });
    return;
  }
  const [file] = await db.insert(filesTable).values({ googleFileId, fileName }).returning();
  res.status(201).json(file);
});

// DELETE /files/:id — soft delete + إشارة Pinecone
router.delete("/files/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.update(filesTable).set({ status: "deleted" }).where(eq(filesTable.id, id));
  // تمييل الـ chunks كـ deleted
  await db.update(chunksTable).set({ isDeleted: true }).where(eq(chunksTable.fileId, id));
  res.sendStatus(204);
});

export default router;
```

---

## الخطوة 2.4 — إضافة Routes لـ Form Workflows

```typescript
// artifacts/api-server/src/routes/form-workflows.ts  ← جديد
import { Router } from "express";
import { db, formWorkflowsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

// GET /form-workflows
router.get("/form-workflows", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const workflows = await db.select().from(formWorkflowsTable)
    .where(eq(formWorkflowsTable.adminUserId, user.id))
    .orderBy(formWorkflowsTable.createdAt);
  res.json(workflows);
});

// POST /form-workflows — حفظ workflow جديد
router.post("/form-workflows", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const { name, orgName, config, webhookPath } = req.body;
  if (!name || !config) {
    res.status(400).json({ error: "name and config are required" });
    return;
  }
  const [wf] = await db.insert(formWorkflowsTable).values({
    adminUserId: user.id,
    name,
    orgName: orgName || name,
    config: typeof config === "string" ? config : JSON.stringify(config),
    webhookPath,
  }).returning();
  res.status(201).json(wf);
});

// PUT /form-workflows/:id — تحديث
router.put("/form-workflows/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = (req as any).user;
  const { name, config, webhookPath } = req.body;

  const [existing] = await db.select().from(formWorkflowsTable)
    .where(eq(formWorkflowsTable.id, id));
  if (!existing || existing.adminUserId !== user.id) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [wf] = await db.update(formWorkflowsTable).set({
    name: name || existing.name,
    config: config ? JSON.stringify(config) : existing.config,
    webhookPath: webhookPath || existing.webhookPath,
  }).where(eq(formWorkflowsTable.id, id)).returning();
  res.json(wf);
});

// POST /form-workflows/:id/download — تسجيل التنزيل
// الاسم: lastDownloadedAt (وليس lastDeployedAt)
router.post("/form-workflows/:id/download", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [wf] = await db.update(formWorkflowsTable)
    .set({ lastDownloadedAt: new Date() })
    .where(eq(formWorkflowsTable.id, id))
    .returning();
  res.json(wf);
});

// POST /form-workflows/:id/submission — يُستدعى من n8n عند ورود طلب
router.post("/form-workflows/:id/submission", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  // atomic increment — آمن تماماً بدون race condition
  await db.update(formWorkflowsTable)
    .set({ submissionsCount: sql`submissions_count + 1` })
    .where(eq(formWorkflowsTable.id, id));
  res.json({ ok: true });
});

// DELETE /form-workflows/:id
router.delete("/form-workflows/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(formWorkflowsTable).where(eq(formWorkflowsTable.id, id));
  res.sendStatus(204);
});

export default router;
```

---

## الخطوة 2.5 — تسجيل Routes الجديدة في `routes/index.ts`

```typescript
// artifacts/api-server/src/routes/index.ts — أضف:
import aiUsersRouter      from "./ai-users";
import filesRouter        from "./files";
import formWorkflowsRouter from "./form-workflows";

// داخل router.use():
router.use(aiUsersRouter);
router.use(filesRouter);
router.use(formWorkflowsRouter);
```

---

## الخطوة 2.6 — التحقق من whatsapp-manager.ts

**لا تعديل مطلوب** — الكود المُستنسَخ من WhatsApp-Bot يعمل بالكامل ويحتوي على:
- `resolveChromePath()` ✅
- Auto-reconnect ✅
- Keepalive ✅
- HMAC webhook ✅
- SSRF protection ✅
- Retry (3 محاولات) ✅

**تعديل واحد فقط:** استيراد `adminUsersTable` بدلاً من `usersTable` في routes التي تشير للمستخدمين.

---

## 🧪 اختبار Phase 2

```bash
# 1. بناء API Server
pnpm --filter @workspace/api-server run build

# 2. تشغيل Server
docker-compose up api -d

# 3. Health check
curl http://localhost:5005/
# المتوقع: { "status": "ok", "service": "whatsapp-api" }

# 4. تسجيل الدخول
curl -X POST http://localhost:5005/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'
# المتوقع: { "token": "...", "user": {...} }

# 5. اختبار AI Users endpoint
TOKEN="<token_from_above>"
curl http://localhost:5005/api/ai-users \
  -H "Authorization: Bearer $TOKEN"
# المتوقع: []

# 6. إنشاء AI User
curl -X POST http://localhost:5005/api/ai-users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fullName":"محمد أحمد","phone":"+966501234567","language":"ar"}'
# المتوقع: { "id": 1, "onKey": "ONXXXX", "offKey": "OFFXXX", ... }

# 7. اختبار Form Workflows
curl -X POST http://localhost:5005/api/form-workflows \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"نموذج الإجازات","orgName":"شركة التقنية","config":"{}"}'
# المتوقع: { "id": 1, "submissionsCount": 0, "lastDownloadedAt": null, ... }

# 8. اختبار atomic increment
curl -X POST http://localhost:5005/api/form-workflows/1/submission
curl -X POST http://localhost:5005/api/form-workflows/1/submission
curl http://localhost:5005/api/form-workflows \
  -H "Authorization: Bearer $TOKEN"
# يجب أن يكون submissionsCount = 2
```

**اختبارات يدوية:**
- [ ] تسجيل الدخول يعمل
- [ ] mustChangePassword يُعيد 403 على routes الأخرى
- [ ] AI Users CRUD يعمل
- [ ] ON Key وOFF Key يُولَّدان تلقائياً وفريدان
- [ ] submissionsCount يزداد بشكل atomic
- [ ] lastDownloadedAt يُحدَّث عند /download

**✅ معيار النجاح:** كل الـ endpoints تعمل، auth يحمي، atomic counter صحيح.

---

## 📝 توثيق Phase 2

```markdown
## Phase 2 — تم ✅
- تاريخ التنفيذ: ___________
- API Server يعمل على المنفذ: ___________
- Routes المُضافة: ai-users, files, form-workflows
- اختبار health check: ✅
- اختبار auth: ✅
- اختبار atomic counter: ✅
- ملاحظات: ___________
```

---

---

# PHASE 3 — n8n Workflows — المصادقة والجلسات (WF1 + WF7)
**الهدف:** بناء WF1 (استقبال الرسائل + ON/OFF Key + Rate Limiting) وWF7 (مراقبة الجلسات)
**المرجع:** `SheetMind_Workflows_1778847729489.json` (مع إصلاح الأخطاء)
**الزمن المقدر:** 3-4 ساعات

---

## الخطوة 3.1 — إصلاح $crypto (خطأ #1)

**المشكلة:** الـ workflow الأصلي يستخدم `$crypto.createHash` الذي لا يعمل في n8n Code nodes.

```javascript
// ❌ الكود الخاطئ (في Cache Check node):
"key": "=cache:{{ $crypto.createHash('md5').update($json.content + $json.user_id).digest('hex') }}"

// ✅ الكود الصحيح — نضع هذا في Code node مستقل قبل Cache Check:
const crypto = require('crypto');
const cacheKey = 'cache:' + crypto
  .createHash('md5')
  .update(($json.content || '') + ($json.user_id || ''))
  .digest('hex');
return [{ json: { ...$json, cacheKey } }];

// ثم في Cache Check:
"key": "={{ $json.cacheKey }}"
```

---

## الخطوة 3.2 — إصلاح Off-Key Handler (خطأ #2)

**المشكلة:** الـ switch يُرسل `off_key` إلى `Session Check (RAG)` وهذا خطأ منطقي.

```javascript
// ✅ off_key يجب أن يذهب مباشرةً إلى:
// 1. Session Check Redis → احذف الجلسة
// 2. Update PostgreSQL ai_sessions → status = 'terminated'
// 3. رسالة وداع للمستخدم

// المسار الصحيح:
"Message Type Router" → output[1] (off_key) → "Close Session Redis" → "Terminate Session DB" → "Send Goodbye"
```

---

## الخطوة 3.3 — بناء WF1 المُصحَّح

### ملف: `n8n-workflows/WF1_auth_session.json`

**الـ Nodes:**

| # | Node | النوع | الوصف |
|---|---|---|---|
| 1 | Telegram Webhook | webhook | يستقبل من Telegram |
| 2 | WhatsApp Webhook | webhook | يستقبل من WhatsApp-Bot |
| 3 | Normalize Message | code | توحيد البيانات من المنصتين |
| 4 | Cache Key Generator | code | توليد مفتاح MD5 (إصلاح $crypto) |
| 5 | Rate Limit Check | redis | incr + TTL 60s |
| 6 | Rate Limit OK? | if | ≤ 10 رسائل/دقيقة |
| 7 | Message Type Router | switch | on_key/off_key/text/voice/excel |
| 8 | Blacklist Check | redis | فحص حظر الرقم |
| 9 | Is Blacklisted? | if | |
| 10 | Validate ON Key | postgres | SELECT من ai_users (لا users) |
| 11 | Key Found? | if | |
| 12 | Phone Match? | if | |
| 13 | Increment Attempts | redis | |
| 14 | 5+ Attempts? | if | |
| 15 | Add to Blacklist | redis | TTL 86400 |
| 16 | Notify Suspicious | httpRequest | → N8N_WEBHOOK_NOTIFY |
| 17 | Close Old Session Redis | redis | delete session:{user_id} |
| 18 | Create Session Redis | redis | set + TTL 300s |
| 19 | Insert AI Session DB | postgres | INSERT ai_sessions |
| 20 | Send Welcome Telegram | telegram | |
| 21 | Send Welcome WhatsApp | httpRequest | → /api/sessions/:id/send/text |
| 22 | Notify Login | httpRequest | → N8N_WEBHOOK_NOTIFY |
| 23 | Close Session Redis | redis | DELETE (off_key flow) |
| 24 | Terminate Session DB | postgres | UPDATE ai_sessions status='terminated' |
| 25 | Send Goodbye Telegram | telegram | |
| 26 | Send Goodbye WhatsApp | httpRequest | → api-server |
| 27 | Session Expired Message Telegram | telegram | |
| 28 | Session Expired Message WhatsApp | httpRequest | |
| 29 | Rate Limit Exceeded Message | telegram | |

**ملاحظة مهمة — Node 21 (WhatsApp Sender):**
```json
{
  "name": "Send Welcome WhatsApp",
  "type": "n8n-nodes-base.httpRequest",
  "typeVersion": 4,
  "parameters": {
    "method": "POST",
    "url": "={{ $env.API_SERVER_URL }}/api/sessions/{{ $env.DEFAULT_WA_SESSION_ID }}/send/text",
    "authentication": "genericCredentialType",
    "genericAuthType": "httpHeaderAuth",
    "sendBody": true,
    "contentType": "json",
    "body": "={{ JSON.stringify({ number: $('Normalize Message').first().json.phone, message: 'مرحباً ' + $('Validate ON Key').first().json.rows[0].full_name + '!' }) }}"
  },
  "credentials": {
    "httpHeaderAuth": { "id": "api-key-cred", "name": "SheetMind API Key" }
  }
}
```

**تحديث Validate ON Key — يستخدم ai_users:**
```sql
SELECT id, full_name, phone, off_key, language, status, allowed_files 
FROM ai_users 
WHERE on_key = $1 AND status = 'active' 
LIMIT 1
```

---

## الخطوة 3.4 — بناء WF7 (Session Monitor)

### ملف: `n8n-workflows/WF7_session_monitor.json`

```json
nodes:
- Session Monitor Cron (كل دقيقة)
- Get Expired AI Sessions (postgres → ai_sessions)
  Query: "SELECT s.*, u.full_name, u.phone, u.language 
          FROM ai_sessions s 
          JOIN ai_users u ON s.ai_user_id = u.id 
          WHERE s.status = 'active' 
          AND s.last_activity < NOW() - INTERVAL '5 minutes'"
- Close Expired Sessions DB (postgres UPDATE ai_sessions SET status='expired', ended_at=NOW())
- Delete Redis Session (redis DELETE session:{ai_user_id})
- Notify Expired Telegram (telegram)
- Notify Expired WhatsApp (httpRequest → api-server)
```

---

## 🧪 اختبار Phase 3

```bash
# 1. استيراد WF1 في n8n
# n8n UI → Import from file → WF1_auth_session.json

# 2. تفعيل الـ workflow

# 3. إرسال ON Key صحيح عبر Telegram
# رسالة: "ONXXXX"
# المتوقع: رسالة ترحيب

# 4. إرسال ON Key خاطئ 5 مرات
# المتوقع: إضافة للـ blacklist + إشعار admin

# 5. Rate Limit
# إرسال 11 رسالة في دقيقة واحدة
# المتوقع: الرسالة الـ 11 لا تُعالَج

# 6. OFF Key
# المتوقع: رسالة وداع + حذف session من Redis

# 7. انتهاء الجلسة تلقائياً (WF7)
# انتظر 6 دقائق بدون نشاط
# المتوقع: إشعار انتهاء الجلسة

# 8. التحقق من قاعدة البيانات
psql $DATABASE_URL -c "SELECT status, ended_at FROM ai_sessions ORDER BY id DESC LIMIT 5;"
```

**اختبارات يدوية:**
- [ ] ON Key صحيح → ترحيب
- [ ] ON Key خاطئ × 5 → blacklist
- [ ] Rate limit يعمل
- [ ] Off Key → إيقاف + وداع
- [ ] Session Monitor يُغلق الجلسات المنتهية
- [ ] WhatsApp sender يعمل عبر api-server

**✅ معيار النجاح:** دورة حياة الجلسة الكاملة تعمل من بداية إلى نهاية.

---

## 📝 توثيق Phase 3

```markdown
## Phase 3 — تم ✅
- تاريخ التنفيذ: ___________
- WF1 مُستورد في n8n: نعم / لا
- WF7 مُستورد في n8n: نعم / لا
- اختبار ON Key: ✅
- اختبار Blacklist: ✅
- اختبار Session Expire: ✅
- إصلاح $crypto: ✅
- إصلاح Off-Key Handler: ✅
- إصلاح WhatsApp Sender: ✅
- ملاحظات: ___________
```

---

---

# PHASE 4 — n8n Workflows — RAG Pipeline (WF2 + WF3)
**الهدف:** مزامنة Google Drive + بناء pipeline الاستعلام الذكي
**الزمن المقدر:** 4-5 ساعات

---

## الخطوة 4.1 — إصلاح Pinecone Filter (خطأ #3)

**المشكلة:** الـ workflow الأصلي يستخدم `namespace` كـ metadata filter وهذا خاطئ.

```javascript
// ❌ الكود الخاطئ:
filter: { namespace: { '$in': allowedFiles } }

// ✅ الكود الصحيح — يستخدم file_id كـ metadata:
filter: { file_id: { '$in': JSON.parse(allowedFiles) } }
```

**وفي Upsert Pinecone — نضيف file_id في metadata:**
```json
"metadata": {
  "file_id": "={{ $('Get Files List').first().json.id }}",
  "file_name": "={{ $('Get Files List').first().json.file_name }}",
  "sheet_name": "={{ $('Parse Excel').first().json.sheet }}",
  "row_number": "={{ $('Parse Excel').first().json.row_number }}",
  "content_text": "={{ $('Parse Excel').first().json.content }}"
}
```

---

## الخطوة 4.2 — إصلاح Pinecone URL (خطأ #4)

```javascript
// ❌ URL قديم (2023):
"url": "=https://{{ $env.PINECONE_INDEX }}-{{ $env.PINECONE_PROJECT }}.svc.{{ $env.PINECONE_ENV }}.pinecone.io/query"

// ✅ URL جديد (2024+):
"url": "={{ $env.PINECONE_INDEX_HOST }}/query"
// PINECONE_INDEX_HOST = https://your-index.svc.region.pinecone.io
```

---

## الخطوة 4.3 — بناء WF2 (Drive Sync) المُصحَّح

### ملف: `n8n-workflows/WF2_drive_sync.json`

**الـ Nodes (مُصحَّحة):**

| # | Node | التعديل |
|---|---|---|
| 1 | Drive Sync Cron | لا تعديل |
| 2 | Get Files List | جدول `files` بدلاً من `files` القديم |
| 3 | Download Drive File | لا تعديل |
| 4 | Parse Excel + Checksum | لا تعديل (require crypto صحيح هنا) |
| 5 | Checksum Compare | جدول `chunks` |
| 6 | Needs Update? | لا تعديل |
| 7 | Embed Chunk (OpenAI) | لا تعديل |
| 8 | Upsert Pinecone | ✅ URL مُصحَّح + metadata مع file_id |
| 9 | Update Chunk DB | UPSERT في `chunks` |
| 10 | Update File Sync Time | UPDATE files SET last_synced_at = NOW() |
| 11 | Sync Done Notify | لا تعديل |

---

## الخطوة 4.4 — بناء WF3 (RAG Query) المُصحَّح

### ملف: `n8n-workflows/WF3_rag_query.json`

**الـ Nodes (مُصحَّحة):**

| # | Node | التعديل |
|---|---|---|
| 1 | Cache Key Generator | ✅ Code node مستقل (إصلاح $crypto) |
| 2 | Cache Check Redis | يستخدم `$json.cacheKey` |
| 3 | Cache Hit? | لا تعديل |
| 4 | Get Allowed Files | من `ai_users.allowed_files` |
| 5 | Generate Embedding | لا تعديل |
| 6 | Pinecone Vector Search | ✅ URL مُصحَّح + filter بـ file_id |
| 7 | Confidence Score Check | لا تعديل |
| 8 | Route by Confidence | لا تعديل |
| 9 | Generate Answer (Gemini 2.5 Pro) | لا تعديل |
| 10 | Fallback GPT-4o | لا تعديل |
| 11 | Format Final Answer | لا تعديل |
| 12 | Send Answer Telegram | لا تعديل |
| 13 | Send Answer WhatsApp | ✅ جديد — httpRequest → api-server |
| 14 | Cache Save Redis | يستخدم `$json.cacheKey` |
| 15 | Log Query DB | INSERT في `query_logs` (جدول جديد) |

**Node 15 — Log Query (مُحدَّث):**
```sql
INSERT INTO query_logs 
  (ai_user_id, ai_session_id, question, answer, confidence_score, 
   model_used, response_time_ms, was_fallback, language, cache_hit)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false)
```

---

## 🧪 اختبار Phase 4

```bash
# 1. استيراد WF2 + WF3

# 2. اختبار Drive Sync
# - أضف ملف Excel لـ Google Drive
# - سجّله في files عبر API
# - شغّل WF2 يدوياً
# - تحقق: chunks في PostgreSQL + vectors في Pinecone
psql $DATABASE_URL -c "SELECT COUNT(*) FROM chunks WHERE is_deleted = false;"
# يجب أن يكون > 0

# 3. اختبار RAG Query
# - أرسل سؤالاً عبر Telegram وأنت داخل جلسة
# - المتوقع: إجابة من البيانات مع ذكر المصدر

# 4. اختبار Cache
# - أرسل نفس السؤال مرة ثانية
# - يجب أن يأتي الرد أسرع (من Redis)
# - query_logs.cache_hit = true للسجل الثاني

# 5. اختبار Confidence Routing
# سؤال خارج الموضوع → رسالة "لم أجد إجابة دقيقة"
# سؤال في الموضوع → إجابة مع المصدر

# 6. Pinecone Filter
# تحقق أن المستخدم يرى فقط ملفاته المسموحة
```

**اختبارات يدوية:**
- [ ] Drive Sync يعمل ويملأ chunks
- [ ] Pinecone vectors تُنشأ بـ file_id في metadata
- [ ] RAG Query يُجيب بشكل صحيح
- [ ] Cache يعمل (Redis hit)
- [ ] Low confidence يُعطي رسالة مناسبة
- [ ] WhatsApp sender يعمل في الـ RAG pipeline

**✅ معيار النجاح:** سؤال حقيقي عن بيانات في Excel يُعطي إجابة صحيحة مع مصدر.

---

## 📝 توثيق Phase 4

```markdown
## Phase 4 — تم ✅
- تاريخ التنفيذ: ___________
- WF2 يعمل: نعم / لا
- WF3 يعمل: نعم / لا
- عدد الـ chunks في Pinecone: ___________
- اختبار RAG query: ✅
- اختبار Cache: ✅
- إصلاح Pinecone filter: ✅
- إصلاح Pinecone URL: ✅
- ملاحظات: ___________
```

---

---

# PHASE 5 — n8n Workflows — Voice & Excel (WF4 + WF5)
**الهدف:** معالجة الرسائل الصوتية + توليد ملفات Excel من نتائج البحث
**المرجع:** v1 prompt Phase 6
**الزمن المقدر:** 3-4 ساعات

---

## الخطوة 5.1 — بناء WF4 (Voice Processing)

### ملف: `n8n-workflows/WF4_voice.json`

**المسار:** `Message Type Router` → output[3] (voice) → WF4

```
الـ Nodes:
1. [يأتي من WF1 عبر session check]
2. Download Voice File
   - Telegram: GET /file + download
   - WhatsApp: URL مباشر من API
3. Transcribe (Whisper API)
   POST https://api.openai.com/v1/audio/transcriptions
   model: whisper-1
   file: <binary>
   language: ar (أو حسب إعداد المستخدم)
4. Inject Text → يُضيف النص المُحوَّل كـ content
5. → ينتقل إلى WF3 (RAG Pipeline) مباشرةً
```

**Node 3 — Whisper:**
```json
{
  "name": "Transcribe Voice (Whisper)",
  "type": "n8n-nodes-base.httpRequest",
  "typeVersion": 4,
  "parameters": {
    "method": "POST",
    "url": "https://api.openai.com/v1/audio/transcriptions",
    "authentication": "genericCredentialType",
    "genericAuthType": "httpHeaderAuth",
    "sendBody": true,
    "contentType": "multipart-form-data",
    "bodyParameters": {
      "parameters": [
        { "name": "model",    "value": "whisper-1" },
        { "name": "language", "value": "={{ $json.language || 'ar' }}" },
        { "name": "file",     "value": "={{ $binary.data }}", "parameterType": "formBinaryData" }
      ]
    }
  },
  "credentials": {
    "httpHeaderAuth": { "id": "openai-cred", "name": "OpenAI API" }
  }
}
```

---

## الخطوة 5.2 — بناء WF5 (Excel Generation)

### ملف: `n8n-workflows/WF5_excel_gen.json`

**يُفعَّل عند:** طلب المستخدم تصدير النتائج كـ Excel (intent = "excel")

```
الـ Nodes:
1. Detect Excel Intent (من Intent Classifier)
2. Get All Relevant Chunks (postgres — أكثر من 10 نتائج)
3. Build Excel Data (code node)
   - يُنظّم البيانات في rows/columns
   - يُضيف header row
4. Generate Excel File (code node — باستخدام xlsx library)
   const XLSX = require('xlsx');
   const wb = XLSX.utils.book_new();
   const ws = XLSX.utils.json_to_sheet(data);
   XLSX.utils.book_append_sheet(wb, ws, 'نتائج البحث');
   const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
   return [{ json: {}, binary: { data: buffer.toString('base64'), mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName: 'نتائج.xlsx' } }];
5. Save to API Server (httpRequest → POST /api/files/temp)
6. Send Excel Telegram (telegram sendDocument)
7. Send Excel WhatsApp (httpRequest → /api/sessions/:id/send/file)
```

---

## 🧪 اختبار Phase 5

```bash
# اختبار Voice:
# أرسل رسالة صوتية تقول "ما هو مجموع المبيعات؟"
# المتوقع: Whisper يُحوّلها → RAG pipeline يُجيب

# اختبار Excel Export:
# أرسل: "صدّر نتائج البحث عن المبيعات إلى Excel"
# المتوقع: ملف Excel يصل في Telegram/WhatsApp
```

**اختبارات يدوية:**
- [ ] رسالة صوتية عربية → نص → إجابة صحيحة
- [ ] رسالة صوتية إنجليزية → نص → إجابة
- [ ] طلب Excel → ملف .xlsx يُرسل
- [ ] محتوى Excel صحيح ومنظّم

**✅ معيار النجاح:** Voice يعمل بدقة ≥ 85%، Excel يُنشأ ويُرسل.

---

## 📝 توثيق Phase 5

```markdown
## Phase 5 — تم ✅
- تاريخ التنفيذ: ___________
- WF4 Voice يعمل: نعم / لا
- WF5 Excel يعمل: نعم / لا
- دقة Whisper العربية: ___%
- ملاحظات: ___________
```

---

---

# PHASE 6 — n8n Workflows — الإشعارات (WF6)
**الهدف:** مركز الإشعارات الذكي مع ساعات الصمت
**الزمن المقدر:** 1-2 ساعات

---

## الخطوة 6.1 — بناء WF6 المُصحَّح

### ملف: `n8n-workflows/WF6_notifications.json`

**الكود المُصحَّح — Silence Hours Check:**
```javascript
// إصلاح: يدعم timezone محلي (لا UTC فقط)
const timezone = $env.TIMEZONE || 'Asia/Riyadh';
const now = new Date().toLocaleString('en-US', { timeZone: timezone });
const hour = new Date(now).getHours();
const isCritical = ['suspicious', 'error'].includes($json.type);
const isSilent = hour >= 23 || hour < 8;
if (isSilent && !isCritical) return [];
return [{ json: $json }];
```

**إضافة `TIMEZONE` لـ `.env`:**
```env
TIMEZONE=Asia/Riyadh
```

**قناة الإشعارات:** Telegram (Admin Chat ID من `.env`)
```json
"chatId": "={{ $env.ADMIN_TELEGRAM_CHAT_ID }}"
```

---

## 🧪 اختبار Phase 6

```bash
# اختبار login notification
# سجّل مستخدم AI → يجب وصول إشعار للـ admin

# اختبار suspicious notification
# أرسل ON Key خاطئ 5 مرات → إشعار مشبوه

# اختبار silence hours (اختبار يدوي)
# غيّر ساعة النظام مؤقتاً إلى 02:00
# أرسل login notification
# المتوقع: لا يصل إشعار (صامت)
# أرسل suspicious notification
# المتوقع: يصل (حرج = لا يُوقَف)
```

**✅ معيار النجاح:** الإشعارات الصحيحة تصل في الوقت الصحيح.

---

---

# PHASE 7 — Dashboard — واجهة المستخدم
**الهدف:** Dashboard React كامل بـ 9 صفحات
**المرجع:** v1 prompt Phase 7 (كامل)
**الزمن المقدر:** 6-8 ساعات

---

## الخطوة 7.1 — هيكل Dashboard

```
artifacts/dashboard/src/
├── main.tsx
├── App.tsx               ← Routes + Auth Guard
├── lib/
│   ├── api-client.ts     ← fetch wrapper مع auth headers
│   └── utils.ts
├── components/
│   ├── ui/               ← shadcn components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── Layout.tsx
│   └── shared/
│       ├── DataTable.tsx
│       ├── StatusBadge.tsx
│       └── QRCodeModal.tsx
├── features/
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   └── useAuth.ts
│   ├── sessions/         ← صفحة 1: جلسات WhatsApp
│   ├── ai-users/         ← صفحة 2: مستخدمو AI
│   ├── files/            ← صفحة 3: ملفات Excel
│   ├── api-keys/         ← صفحة 4: مفاتيح API
│   ├── audit-logs/       ← صفحة 5: سجل التدقيق
│   ├── analytics/        ← صفحة 6: الإحصائيات
│   ├── query-logs/       ← صفحة 7: سجل الاستعلامات
│   ├── admin-users/      ← صفحة 8: المستخدمون (admin only)
│   └── form-generator/   ← صفحة 9: مولّد النماذج
└── store/
    └── authStore.ts      ← Zustand (بدون persist)
```

---

## الخطوة 7.2 — الصفحات التسع

### صفحة 1: جلسات WhatsApp
- قائمة الجلسات مع Status (connected/disconnected/scanning)
- QR Code Modal (Socket.IO real-time)
- أزرار: Start / Stop / Delete
- Webhook URL + Secret لكل جلسة

### صفحة 2: مستخدمو AI
- جدول ai_users: الاسم، الهاتف، ON Key، OFF Key، الحالة
- إضافة مستخدم جديد (Full Name + Phone)
- ON Key وOFF Key يُولَّدان تلقائياً
- تعديل الملفات المسموحة (multi-select من قائمة الملفات)
- إيقاف/تفعيل المستخدم

### صفحة 3: ملفات Excel
- قائمة الملفات مع آخر مزامنة وعدد الـ chunks
- إضافة ملف Google Drive (Google File ID + اسم)
- حذف ملف (soft delete + إزالة من Pinecone في الـ background)
- زر "مزامنة الآن" (يُشغّل WF2 يدوياً عبر n8n API)

### صفحة 4: مفاتيح API
- قائمة المفاتيح مع المالك والجلسات المسموحة
- إنشاء مفتاح جديد (يُعرض مرة واحدة)
- تعديل allowed sessions
- حذف المفتاح

### صفحة 5: سجل التدقيق
- جدول audit_logs مع pagination
- فلتر: action / user / date range
- تصدير CSV

### صفحة 6: الإحصائيات (Analytics)
- إجمالي الرسائل المُرسَلة/المستقبَلة
- الاستعلامات اليوم / الأسبوع / الشهر
- معدل Cache Hit
- توزيع Confidence Score (Pie chart)
- أكثر المستخدمين نشاطاً

### صفحة 7: سجل الاستعلامات
- query_logs مع: السؤال، الإجابة، الثقة، النموذج، الوقت
- فلتر: user / date / model / cache hit
- عرض تفاصيل الاستعلام كاملاً

### صفحة 8: المستخدمون (Admin Only)
- جدول admin_users: username، role، isActive
- إنشاء مستخدم جديد (admin/employee)
- تعيين permissions
- إعادة تعيين كلمة المرور

### صفحة 9: مولّد النماذج
(تفاصيلها في Phase 8)

---

## الخطوة 7.3 — AuthStore (بدون persist)

```typescript
// artifacts/dashboard/src/store/authStore.ts
// ملاحظة: بدون persist — الحالة في الذاكرة فقط
import { create } from 'zustand';

interface AuthState {
  token  : string | null;
  user   : { id: number; username: string; role: string } | null;
  setAuth: (token: string, user: any) => void;
  logout : () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  token  : null,
  user   : null,
  setAuth: (token, user) => set({ token, user }),
  logout : () => set({ token: null, user: null }),
}));
// لا persist middleware — تُحفظ في cookies (httpOnly) من جهة الـ API
```

---

## 🧪 اختبار Phase 7

```bash
# 1. Build Dashboard
pnpm --filter @workspace/dashboard run build

# 2. تشغيل Dashboard
docker-compose up dashboard -d

# 3. فتح المتصفح: http://localhost:3000
# - تسجيل الدخول: admin / Admin@123
# - يجب أن يُعيد توجيه لتغيير كلمة المرور

# 4. اختبار QR Code (صفحة 1)
# - إنشاء جلسة جديدة
# - يجب أن يظهر QR Code (Socket.IO)
# - مسح QR بهاتف → حالة "connected"

# 5. اختبار AI Users (صفحة 2)
# - إضافة مستخدم جديد
# - يجب أن يظهر ON Key وOFF Key

# 6. اختبار كل الصفحات للتأكد من عرض البيانات

# 7. اختبار Responsive (Mobile)
# الـ Dashboard يجب أن يعمل على 375px+
```

**اختبارات يدوية:**
- [ ] Login يعمل
- [ ] mustChangePassword يُجبر على تغيير كلمة المرور
- [ ] QR Code يظهر (Socket.IO)
- [ ] كل الصفحات الـ 8 تعرض بيانات صحيحة
- [ ] Admin فقط يرى صفحة Users
- [ ] صفحة الإحصائيات تعرض charts حقيقية

**✅ معيار النجاح:** كل الصفحات تعمل، البيانات تُعرض، QR Code يعمل.

---

## 📝 توثيق Phase 7

```markdown
## Phase 7 — تم ✅
- تاريخ التنفيذ: ___________
- عدد الصفحات المُكتملة: ___/8
- QR Code (Socket.IO) يعمل: نعم / لا
- Responsive: نعم / لا
- ملاحظات: ___________
```

---

---

# PHASE 8 — Form Generator — الدمج الكامل (WF8 + WF9)
**الهدف:** دمج Form Generator في Dashboard + WF8/WF9 في n8n
**المرجع:** v2 prompt Phase 9 + Professional-Execution-Plan
**الزمن المقدر:** 4-5 ساعات

---

## الخطوة 8.1 — دمج Form Generator في Dashboard

**الأصول المُستورَدة من Professional-Execution-Plan:**
- جميع screens: ImporterScreen، EditorScreen، N8nSettingsScreen، WorkflowEditorScreen، PreviewScreen، ExporterScreen
- كل مولّدات n8n: webhookNode، codeNode، sheetsNode، gmailNode، ifNode، respondNode، extraChannels
- الـ types: ProjectConfig، FormField، N8nConfig

**التعديلات المطلوبة:**

```typescript
// 1. إزالة persist من projectStore
// ❌ حذف:
import { persist } from 'zustand/middleware';
// و:
persist((set) => ({...}), { name: 'project-store' })

// ✅ استبدال بـ:
create<ProjectStore>()((set) => ({...}))
// الحالة في الذاكرة فقط أثناء التعديل
```

```typescript
// 2. إضافة save/load من API في ExporterScreen
// عند التنزيل: نحفظ أولاً في DB ثم نُنزّل
async function handleDownloadZip() {
  // أولاً: حفظ في API
  const response = await fetch('/api/form-workflows', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ name: config.orgName, orgName: config.orgName, config }),
  });
  const saved = await response.json();

  // تحديث lastDownloadedAt
  await fetch(`/api/form-workflows/${saved.id}/download`, { method: 'POST', ... });

  // ثم التنزيل كما هو
  await buildAndDownloadZip(config);
}
```

```typescript
// 3. إضافة "Notify SheetMind" Node في generateN8nWorkflow
// هذا Node يُعلم الـ API عند ورود طلب جديد
// يُضاف دائماً كـ node ثابت في كل workflow مُولَّد

const notifySheetMindNode: N8nNode = {
  id         : uuid(),
  name       : "Notify SheetMind",
  type       : "n8n-nodes-base.httpRequest",
  typeVersion: 4,
  position   : [/* بعد Respond node */],
  parameters : {
    method      : "POST",
    url         : `={{ $env.API_SERVER_URL }}/api/form-workflows/{{ $env.FORM_WORKFLOW_ID }}/submission`,
    sendBody    : false,
    options     : { timeout: 5000, allowUnauthorizedCerts: false },
  },
};
```

---

## الخطوة 8.2 — بناء WF8 (Form Submission Handler)

### ملف: `n8n-workflows/WF8_form_submission.json`

هذا الـ workflow يُولَّد تلقائياً بواسطة Form Generator لكل نموذج. يحتوي دائماً على:

```
Webhook Trigger
    ↓
Validate & Enrich (code node — رقم الطلب + التاريخ)
    ↓
Save to Google Sheets
    ↓
Admin Notification (Gmail)
    ↓ (fan-out parallel)
    ├── Has User Email? → User Confirmation (Gmail)
    ├── Slack/Telegram/Discord/... (extra channels)
    └── Notify SheetMind (httpRequest → /api/form-workflows/:id/submission)
    ↓
Respond with Success (HTTP 200)
```

---

## الخطوة 8.3 — بناء WF9 (Notify SheetMind)

**هذا Node مُضمَّن في WF8 كـ Node ثابت — لا workflow منفصل.**

لكن يجب التأكد من وجوده في **كل** workflow مُولَّد:

```typescript
// في generateN8nWorkflow — إضافة إلزامية
const allNodes = [...coreNodes, ...extraNodes, notifySheetMindNode]; // ← دائماً
const connections = buildConnections(allNodes, extraNodes, n8n.enableUserEmail && hasEmail);

// buildConnections تربط Notify SheetMind من Admin Notification
conn[find('Admin Notification')] = {
  main: [[
    { node: find('Has User Email?'),   type: 'main', index: 0 },
    ...extraNodes.map(n => ({ node: n.name, type: 'main', index: 0 })),
    { node: 'Notify SheetMind',       type: 'main', index: 0 }, // ← دائماً
  ]],
};
```

---

## الخطوة 8.4 — صفحة Form Generator في Dashboard

```
صفحة 9: /form-generator

الـ Tabs:
├── المشاريع (قائمة form_workflows من API)
│   ├── اسم المشروع
│   ├── submissionsCount
│   ├── lastDownloadedAt
│   └── أزرار: فتح / حذف
│
└── إنشاء جديد (wizard متعدد الخطوات)
    ├── Step 1: WelcomeScreen (رفع Excel أو بداية من الصفر)
    ├── Step 2: ImporterScreen (قراءة Excel وتوليد الحقول)
    ├── Step 3: EditorScreen (تعديل الحقول)
    ├── Step 4: N8nSettingsScreen (إعدادات n8n)
    ├── Step 5: WorkflowEditorScreen (تخصيص nodes)
    ├── Step 6: PreviewScreen (معاينة النموذج)
    └── Step 7: ExporterScreen (تنزيل الحزمة)
```

---

## 🧪 اختبار Phase 8

```bash
# 1. اختبار Form Generator Wizard
# - ارفع ملف Excel
# - مرّ بكل الخطوات
# - نزّل الحزمة
# - تحقق من وجود: form.html, workflow.json, تعليمات.md

# 2. اختبار Notify SheetMind Node
# - استورد workflow.json في n8n
# - أرسل بيانات تجريبية للـ webhook
# - تحقق من API:
curl http://localhost:5005/api/form-workflows/1 -H "Authorization: Bearer $TOKEN"
# يجب أن يكون submissionsCount > 0

# 3. اختبار lastDownloadedAt
curl -X POST http://localhost:5005/api/form-workflows/1/download \
  -H "Authorization: Bearer $TOKEN"
# يجب أن يُحدَّث lastDownloadedAt

# 4. اختبار قائمة المشاريع المحفوظة
# - أنشئ 3 مشاريع مختلفة
# - ابحث في القائمة
# - احذف مشروع
# - تحقق من الحذف

# 5. اختبار Notify SheetMind في workflow
# - أرسل طلب للـ webhook
# - تحقق من submissionsCount يزداد
```

**اختبارات يدوية:**
- [ ] Wizard يعمل خطوة بخطوة
- [ ] persist مُزال من projectStore
- [ ] الحفظ في DB يعمل عند التنزيل
- [ ] Notify SheetMind node موجود في كل workflow مُولَّد
- [ ] submissionsCount يزداد atomic عند ورود طلبات
- [ ] lastDownloadedAt يُحدَّث (لا lastDeployedAt)

**✅ معيار النجاح:** دورة كاملة من رفع Excel → توليد form + workflow → إرسال طلب → إحصاء في Dashboard.

---

## 📝 توثيق Phase 8

```markdown
## Phase 8 — تم ✅
- تاريخ التنفيذ: ___________
- Form Generator Wizard يعمل: نعم / لا
- persist مُزال: نعم / لا
- Notify SheetMind في كل workflow: نعم / لا
- submissionsCount atomic: نعم / لا
- lastDownloadedAt (لا lastDeployedAt): ✅
- ملاحظات: ___________
```

---

---

# PHASE 9 — الأمان والتصليب (Security Hardening)
**الهدف:** SSL + Security Headers + Rate Limiting + Backup
**المرجع:** v1 prompt Phase 8
**الزمن المقدر:** 2-3 ساعات

---

## الخطوة 9.1 — Security Headers (موجودة في app.ts)

**التحقق من helmet configuration في app.ts:**
```typescript
app.use(helmet({
  contentSecurityPolicy    : false,  // API → لا HTML
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy  : false,
  crossOriginResourcePolicy: false,
  // تبقى: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, HSTS
}));
```

**إضافة: `X-Request-ID` header:**
```typescript
app.use((req, res, next) => {
  const requestId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  res.setHeader('X-Request-ID', requestId);
  (req as any).requestId = requestId;
  next();
});
```

---

## الخطوة 9.2 — Rate Limiting Layers

```typescript
// Layer 1: Global (موجود) — 100 req/15min
// Layer 2: Auth routes — أكثر صرامة
import rateLimit from 'express-rate-limit';

export const authRateLimiter = rateLimit({
  windowMs : 15 * 60 * 1000, // 15 دقيقة
  max      : 20,              // 20 محاولة فقط
  message  : { error: "Too many login attempts. Try again later." },
  standardHeaders: true,
  legacyHeaders  : false,
});

// في auth router:
router.post("/auth/login", authRateLimiter, loginHandler);
```

---

## الخطوة 9.3 — Nginx Reverse Proxy + SSL

```nginx
# nginx/nginx.conf
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options       "SAMEORIGIN"           always;
    add_header X-Content-Type-Options "nosniff"             always;
    add_header Referrer-Policy        "strict-origin"       always;
    add_header Permissions-Policy     "geolocation=(), microphone=()" always;

    # Dashboard
    location / {
        proxy_pass http://dashboard:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # API
    location /api/ {
        proxy_pass http://api:5005;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Socket.IO
    location /socket.io/ {
        proxy_pass http://api:5005;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

## الخطوة 9.4 — سكريبت النسخ الاحتياطي

```bash
#!/bin/bash
# scripts/backup.sh

set -euo pipefail

BACKUP_DIR="/backups/sheetmind"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/$DATE"

mkdir -p "$BACKUP_PATH"

# 1. PostgreSQL backup
echo "[$(date)] بدء نسخ PostgreSQL..."
docker exec sheetmind_postgres pg_dump \
  -U "$POSTGRES_USER" \
  -d "$POSTGRES_DB" \
  --format=custom \
  --compress=9 \
  > "$BACKUP_PATH/postgres_$DATE.dump"

# 2. WhatsApp tokens
echo "[$(date)] نسخ WhatsApp tokens..."
docker cp sheetmind_api:/app/artifacts/api-server/tokens \
  "$BACKUP_PATH/wa_tokens"

# 3. ضغط كل شيء
tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" -C "$BACKUP_PATH" .
rm -rf "$BACKUP_PATH"

# 4. حذف النسخ القديمة (+30 يوم)
find "$BACKUP_DIR" -name "backup_*.tar.gz" -mtime +30 -delete

echo "[$(date)] ✅ النسخ الاحتياطي مكتمل: backup_$DATE.tar.gz"

# 5. إشعار Telegram
curl -s -X POST "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/sendMessage" \
  -d "chat_id=$ADMIN_TELEGRAM_CHAT_ID" \
  -d "text=✅ Backup completed: backup_$DATE.tar.gz"
```

**Cron Job (يومياً الساعة 3 صباحاً):**
```bash
0 3 * * * /app/scripts/backup.sh >> /var/log/sheetmind/backup.log 2>&1
```

---

## 🧪 اختبار Phase 9

```bash
# 1. تحقق من Security Headers
curl -I https://yourdomain.com/api/healthz | grep -E "X-Frame|X-Content|Referrer"

# 2. اختبار Rate Limiting
for i in {1..25}; do
  curl -X POST http://localhost:5005/api/auth/login \
    -d '{"username":"wrong","password":"wrong"}' 2>/dev/null | grep -o '"error":"[^"]*"'
done
# يجب أن تظهر "Too many login attempts" بعد 20 محاولة

# 3. اختبار SSL
curl -v https://yourdomain.com 2>&1 | grep -E "SSL|TLS|certificate"

# 4. اختبار Backup
bash scripts/backup.sh
ls -la /backups/sheetmind/
# يجب أن يظهر ملف backup جديد

# 5. SSRF Protection (موجود في whatsapp-manager.ts)
curl -X POST http://localhost:5005/api/sessions/test/webhook \
  -d '{"url":"http://169.254.169.254/metadata"}'
# المتوقع: خطأ "private/loopback URL blocked"
```

**✅ معيار النجاح:** HTTPS يعمل، headers صحيحة، rate limiting يحجب، backup يُنشأ.

---

---

# PHASE 10 — التحقق الشامل من المشروع
**الهدف:** اختبار E2E كامل لجميع المسارات + توثيق نهائي
**الزمن المقدر:** 3-4 ساعات

---

## الخطوة 10.1 — اختبار E2E: دورة المستخدم الكاملة

### السيناريو 1: مستخدم AI جديد من الصفر
```
✓ Admin يسجّل دخوله إلى Dashboard
✓ Admin يضيف ملف Excel (Google Drive ID)
✓ WF2 يُزامن الملف (Pinecone + chunks)
✓ Admin يُنشئ مستخدم AI (اسم + هاتف)
✓ Admin يُسند الملف للمستخدم (allowed_files)
✓ Admin يُرسل ON Key للمستخدم عبر WhatsApp
✓ المستخدم يُرسل ON Key → رسالة ترحيب
✓ المستخدم يسأل سؤالاً → إجابة دقيقة من البيانات
✓ المستخدم يسأل سؤالاً صوتياً → Whisper → إجابة
✓ المستخدم يطلب Excel → ملف .xlsx يُرسَل
✓ المستخدم يُرسل OFF Key → انتهاء الجلسة
✓ Admin يرى الإحصائيات في Dashboard
```

### السيناريو 2: مولّد النماذج
```
✓ Admin يفتح صفحة Form Generator
✓ يرفع Excel نموذج الإجازات
✓ يُكمل الـ Wizard (الحقول + إعدادات n8n)
✓ ينزّل الحزمة (form.html + workflow.json)
✓ يستورد workflow.json في n8n
✓ يرفع form.html على Netlify
✓ موظف يُرسل طلباً عبر النموذج
✓ ورقة Google Sheets تُحدَّث
✓ Admin يستقبل إشعار Gmail
✓ Dashboard يعرض submissionsCount = 1
```

### السيناريو 3: الأمان
```
✓ محاولة ON Key خاطئ × 5 → blacklist + إشعار
✓ Rate limit يحجب بعد 10 رسائل/دقيقة
✓ JWT منتهي الصلاحية → 401
✓ موظف يحاول الوصول لصفحة Users → 403
✓ SSRF: URL خاص في webhook → مرفوض
```

---

## الخطوة 10.2 — اختبار الأداء (Load Test)

```bash
# استخدام Artillery أو k6

# اختبار 1: API endpoints
artillery quick --count 50 --num 10 http://localhost:5005/api/healthz

# اختبار 2: n8n workflow (100 رسالة متزامنة)
# يُرسل 100 webhook في نفس الوقت
# المتوقع: كل الردود خلال < 5 ثوانٍ

# اختبار 3: قاعدة البيانات
psql $DATABASE_URL -c "
EXPLAIN ANALYZE
SELECT s.*, u.full_name FROM ai_sessions s
JOIN ai_users u ON s.ai_user_id = u.id
WHERE s.status = 'active'
ORDER BY s.started_at DESC
LIMIT 20;
"
# يجب أن تكون Seq Scan على Index Scan
```

---

## الخطوة 10.3 — قائمة التحقق النهائية (Checklist)

### البنية التحتية
- [ ] Docker Compose يرفع كل الخدمات (postgres, redis, api, dashboard, n8n)
- [ ] Health checks كلها healthy
- [ ] Volumes تحفظ البيانات بعد restart
- [ ] Nginx + SSL يعمل
- [ ] Backup يعمل تلقائياً

### قاعدة البيانات
- [ ] 11 جدول موجود
- [ ] Schema يتطابق مع الكود
- [ ] Indexes على الحقول المُستخدَمة في البحث
- [ ] admin_users (لا users) مُستخدَم في كل الـ routes
- [ ] ai_users منفصل عن admin_users
- [ ] form_workflows.lastDownloadedAt (لا lastDeployedAt)

### API Server
- [ ] كل الـ routes تتطلب auth
- [ ] rate limiting على auth routes
- [ ] audit log لكل عملية مهمة
- [ ] Socket.IO يبثّ QR code
- [ ] whatsapp-manager يتعامل مع انقطاع الشبكة

### n8n Workflows
- [ ] WF1: دورة ON/OFF Key كاملة
- [ ] WF2: Drive Sync تدريجي
- [ ] WF3: RAG Query مع Fallback
- [ ] WF4: Voice → Whisper → RAG
- [ ] WF5: Excel Generation
- [ ] WF6: Notifications + Silence Hours
- [ ] WF7: Session Monitor
- [ ] WF8/WF9: Form Submission + Notify SheetMind
- [ ] $crypto مُصحَّح في Code nodes
- [ ] Pinecone URL مُحدَّث
- [ ] Pinecone filter بـ file_id (لا namespace)
- [ ] WhatsApp sender في كل workflow
- [ ] Off-Key handler صحيح
- [ ] typeVersion موجود في كل node

### Dashboard
- [ ] 9 صفحات تعمل
- [ ] Auth guard يحمي كل الصفحات
- [ ] QR Code Modal (Socket.IO)
- [ ] Form Generator Wizard كامل
- [ ] بدون localStorage (لا persist)
- [ ] Responsive على 375px+

### الأمان
- [ ] HTTPS مُفعَّل
- [ ] Security Headers (helmet)
- [ ] Rate Limiting (global + auth)
- [ ] SSRF Protection (webhook URLs)
- [ ] HMAC Signature (webhooks)
- [ ] JWT expiry
- [ ] mustChangePassword enforcement

### Form Generator
- [ ] persist مُزال من projectStore
- [ ] lastDownloadedAt يُحدَّث
- [ ] submissionsCount atomic (sql`count + 1`)
- [ ] Notify SheetMind node في كل workflow
- [ ] form_workflows محفوظة في DB

---

## الخطوة 10.4 — تقرير الإنجاز النهائي

```markdown
# SheetMind — تقرير الإنجاز النهائي

## التاريخ: ___________
## المنفّذ: ___________

## ملخص المراحل
| المرحلة | الحالة | تاريخ الإكمال | ملاحظات |
|---------|--------|--------------|---------|
| Phase 0 | ✅/❌ | | |
| Phase 1 | ✅/❌ | | |
| Phase 2 | ✅/❌ | | |
| Phase 3 | ✅/❌ | | |
| Phase 4 | ✅/❌ | | |
| Phase 5 | ✅/❌ | | |
| Phase 6 | ✅/❌ | | |
| Phase 7 | ✅/❌ | | |
| Phase 8 | ✅/❌ | | |
| Phase 9 | ✅/❌ | | |
| Phase 10| ✅/❌ | | |

## إحصائيات المشروع
- إجمالي الجداول في PostgreSQL: ___
- إجمالي n8n Workflows: ___
- إجمالي API Endpoints: ___
- إجمالي صفحات Dashboard: ___
- إجمالي الأخطاء المُصحَّحة: 8

## الأخطاء التي تم إصلاحها
1. ✅ $crypto → require('crypto') في Code nodes
2. ✅ Pinecone filter namespace → file_id
3. ✅ Pinecone URL format (2024+)
4. ✅ Off-Key handler المسار الخاطئ
5. ✅ WhatsApp sender مفقود → httpRequest → api-server
6. ✅ localStorage (persist) → بدون persist
7. ✅ lastDeployedAt → lastDownloadedAt
8. ✅ Dual User System → admin_users + ai_users منفصلان

## الأداء
- متوسط وقت استجابة API: ___ ms
- متوسط وقت RAG Query: ___ ثانية
- معدل Cache Hit: ___%
- uptime: ___%

## رابط المشروع المنشور: ___________
```

---

---

# ملحق A — جدول القرارات المعمارية

| القرار | الخيار المختار | السبب |
|--------|---------------|-------|
| Persistence Form Generator | API (PostgreSQL) | لا localStorage — متعدد الأجهزة |
| اسم حقل التنزيل | `lastDownloadedAt` | التنزيل يدوي — لا deploy تلقائي |
| عداد الطلبات | `sql\`count + 1\`` | Atomic في PostgreSQL — لا race condition |
| WhatsApp library | wppconnect | مُستخدَم في WhatsApp-Bot ومُختبَر |
| Vector DB namespace | `file_id` كـ metadata filter | Pinecone namespace = index level فقط |
| AI Model | Gemini 2.5 Pro + GPT-4o fallback | أداء + موثوقية |
| جداول المستخدمين | admin_users + ai_users | فصل واضح بين نوعين مختلفين |
| Chrome في Docker | System Chromium + `CHROME_PATH` | أسرع + لا تحميل عند كل restart |
| Auth | JWT في Cookie (httpOnly) | أكثر أماناً من localStorage |

---

# ملحق B — Redis Key Patterns

```
rate:{phone}              → INCR + TTL 60s     (rate limiting)
blacklist:{phone}         → SET + TTL 86400s   (24h block)
attempts:{phone}          → INCR + TTL 3600s   (1h attempts counter)
session:{user_id}         → SET + TTL 300s     (5min session)
cache:{md5_hash}          → SET + TTL 3600s    (1h query cache)
```

---

# ملحق C — Environment Variables الكاملة

```env
# Database
DATABASE_URL=postgresql://...
POSTGRES_USER=sheetmind
POSTGRES_PASSWORD=<secure>
POSTGRES_DB=sheetmind_db

# Redis
REDIS_URL=redis://redis:6379

# Auth
JWT_SECRET=<openssl rand -hex 48>

# WhatsApp
CHROME_PATH=/usr/bin/chromium
PUPPETEER_SKIP_DOWNLOAD=true
APP_PORT=5005
DEFAULT_WA_SESSION_ID=<session_id>

# n8n
N8N_HOST=localhost
N8N_PORT=5678
N8N_WEBHOOK_NOTIFY=http://n8n:5678/webhook/notify-internal
N8N_API_KEY=<n8n_api_key>
API_SERVER_URL=http://api:5005

# AI
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=<key>

# Pinecone
PINECONE_API_KEY=<key>
PINECONE_INDEX_HOST=https://your-index.svc.region.pinecone.io

# Notifications
ADMIN_TELEGRAM_CHAT_ID=<chat_id>
TELEGRAM_BOT_TOKEN=<token>

# Form Workflows
FORM_WORKFLOW_ID=<id>  ← يُحدَّد عند إنشاء كل workflow

# Security
ALLOWED_ORIGINS=https://yourdomain.com
TIMEZONE=Asia/Riyadh

# Backup
BACKUP_DIR=/backups/sheetmind
```

---

# ملحق D — ترتيب التنفيذ الموصى به

```
Week 1: Phase 0 + Phase 1 + Phase 2
         (البنية + Schema + API Server)

Week 2: Phase 3 + Phase 4
         (WF1/WF7 + WF2/WF3)

Week 3: Phase 5 + Phase 6 + Phase 7
         (WF4/WF5 + WF6 + Dashboard)

Week 4: Phase 8 + Phase 9 + Phase 10
         (Form Generator + Security + QA)
```

---

*آخر تحديث: مايو 2026 — إعداد خطة العمل المتكاملة بناءً على تحليل كامل للمستودعات والوثائق*
