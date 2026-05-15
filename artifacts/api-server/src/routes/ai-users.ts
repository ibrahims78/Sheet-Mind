import { Router }               from "express";
import { db, aiUsersTable }     from "@workspace/db";
import { eq }                   from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth.js";
import { logAudit }             from "../lib/audit.js";
import { randomBytes }          from "crypto";

const router = Router();

function generateOnKey():  string { return "ON"  + randomBytes(2).toString("hex").toUpperCase(); }
function generateOffKey(): string { return "OFF" + randomBytes(2).toString("hex").substring(0, 3).toUpperCase(); }

// GET /api/ai-users
router.get("/ai-users", requireAuth, async (req, res, next) => {
  try {
    const users = await db.select().from(aiUsersTable).orderBy(aiUsersTable.createdAt);
    res.json(users);
  } catch (e) { next(e); }
});

// POST /api/ai-users
router.post("/ai-users", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const { fullName, phone, language = "ar", allowedFiles = [] } = req.body as {
      fullName?: string; phone?: string; language?: string; allowedFiles?: number[];
    };
    if (!fullName?.trim() || !phone?.trim()) {
      res.status(400).json({ error: "fullName and phone are required" });
      return;
    }

    let onKey  = generateOnKey();
    const offKey = generateOffKey();

    let attempts = 0;
    while (attempts < 10) {
      const existing = await db.select({ id: aiUsersTable.id })
        .from(aiUsersTable).where(eq(aiUsersTable.onKey, onKey)).limit(1);
      if (!existing.length) break;
      onKey = generateOnKey();
      attempts++;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    const [user] = await db.insert(aiUsersTable).values({
      fullName:     fullName.trim(),
      phone:        cleanPhone,
      onKey,
      offKey,
      language,
      allowedFiles: JSON.stringify(allowedFiles),
    }).returning();

    await logAudit(req, "create_ai_user", undefined, { aiUserId: user.id, phone: cleanPhone });
    res.status(201).json(user);
  } catch (e) { next(e); }
});

// PATCH /api/ai-users/:id
router.patch("/ai-users/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    const { allowedFiles, status, language, fullName } = req.body as {
      allowedFiles?: number[]; status?: string; language?: string; fullName?: string;
    };
    const updates: Record<string, unknown> = {};

    if (allowedFiles !== undefined) updates.allowedFiles = JSON.stringify(allowedFiles);
    if (status       !== undefined) updates.status       = status;
    if (language     !== undefined) updates.language     = language;
    if (fullName     !== undefined) updates.fullName     = fullName.trim();

    if (!Object.keys(updates).length) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const [user] = await db.update(aiUsersTable).set(updates)
      .where(eq(aiUsersTable.id, id)).returning();

    if (!user) { res.status(404).json({ error: "AI user not found" }); return; }
    await logAudit(req, "update_ai_user", undefined, { aiUserId: id });
    res.json(user);
  } catch (e) { next(e); }
});

// DELETE /api/ai-users/:id — soft delete
router.delete("/ai-users/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    await db.update(aiUsersTable).set({ status: "deleted" }).where(eq(aiUsersTable.id, id));
    await logAudit(req, "delete_ai_user", undefined, { aiUserId: id });
    res.sendStatus(204);
  } catch (e) { next(e); }
});

// POST /api/ai-users/:id/regenerate-keys
router.post("/ai-users/:id/regenerate-keys", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const id     = parseInt(String(req.params["id"]), 10);
    const onKey  = generateOnKey();
    const offKey = generateOffKey();
    const [user] = await db.update(aiUsersTable)
      .set({ onKey, offKey }).where(eq(aiUsersTable.id, id)).returning();
    if (!user) { res.status(404).json({ error: "Not found" }); return; }
    await logAudit(req, "regenerate_keys", undefined, { aiUserId: id });
    res.json({ onKey: user.onKey, offKey: user.offKey });
  } catch (e) { next(e); }
});

export default router;
