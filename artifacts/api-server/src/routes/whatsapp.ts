import { Router }                                from "express";
import { db, whatsappSessionsTable, messagesTable } from "@workspace/db";
import { eq }                                   from "drizzle-orm";
import { requireAuth, requireRole }             from "../lib/auth.js";
import { logAudit }                             from "../lib/audit.js";

const router = Router();

// GET /api/whatsapp/sessions
router.get("/whatsapp/sessions", requireAuth, async (req, res, next) => {
  try {
    const sessions = await db.select().from(whatsappSessionsTable)
      .orderBy(whatsappSessionsTable.createdAt);
    res.json(sessions);
  } catch (e) { next(e); }
});

// POST /api/whatsapp/sessions
router.post("/whatsapp/sessions", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const { sessionId } = req.body as { sessionId?: string };
    if (!sessionId?.trim()) {
      res.status(400).json({ error: "sessionId is required" });
      return;
    }
    const [session] = await db.insert(whatsappSessionsTable).values({
      sessionId: sessionId.trim(),
    }).returning();
    await logAudit(req, "create_wa_session", session.sessionId);
    res.status(201).json(session);
  } catch (e) { next(e); }
});

// PATCH /api/whatsapp/sessions/:sessionId/status
router.patch("/whatsapp/sessions/:sessionId/status", async (req, res, next) => {
  try {
    const sessionId = String(req.params["sessionId"]);
    const { status, phoneNumber, qrCode, isActive } = req.body as {
      status?: string; phoneNumber?: string; qrCode?: string; isActive?: boolean;
    };
    const updates: Record<string, unknown> = {};
    if (status      !== undefined) updates.status      = status;
    if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber;
    if (qrCode      !== undefined) updates.qrCode      = qrCode;
    if (isActive    !== undefined) updates.isActive    = isActive;

    const [session] = await db.update(whatsappSessionsTable).set(updates)
      .where(eq(whatsappSessionsTable.sessionId, sessionId))
      .returning();
    if (!session) { res.status(404).json({ error: "Session not found" }); return; }
    res.json(session);
  } catch (e) { next(e); }
});

// DELETE /api/whatsapp/sessions/:sessionId
router.delete("/whatsapp/sessions/:sessionId", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const sessionId = String(req.params["sessionId"]);
    await db.update(whatsappSessionsTable)
      .set({ isActive: false, status: "disconnected" })
      .where(eq(whatsappSessionsTable.sessionId, sessionId));
    await logAudit(req, "delete_wa_session", sessionId);
    res.sendStatus(204);
  } catch (e) { next(e); }
});

// GET /api/whatsapp/messages
router.get("/whatsapp/messages", requireAuth, async (req, res, next) => {
  try {
    const messages = await db.select().from(messagesTable)
      .orderBy(messagesTable.timestamp)
      .limit(100);
    res.json(messages);
  } catch (e) { next(e); }
});

export default router;
