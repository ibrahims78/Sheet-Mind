import { Router }                from "express";
import { db, formWorkflowsTable } from "@workspace/db";
import { eq, sql }               from "drizzle-orm";
import { requireAuth }           from "../lib/auth.js";
import { logAudit }              from "../lib/audit.js";

const router = Router();

// GET /api/form-workflows
router.get("/form-workflows", requireAuth, async (req, res, next) => {
  try {
    const userId    = req.user!.id;
    const workflows = await db.select().from(formWorkflowsTable)
      .where(eq(formWorkflowsTable.adminUserId, userId))
      .orderBy(formWorkflowsTable.createdAt);
    res.json(workflows);
  } catch (e) { next(e); }
});

// GET /api/form-workflows/:id
router.get("/form-workflows/:id", requireAuth, async (req, res, next) => {
  try {
    const id      = parseInt(String(req.params["id"]), 10);
    const userId  = req.user!.id;
    const [wf]    = await db.select().from(formWorkflowsTable)
      .where(eq(formWorkflowsTable.id, id));
    if (!wf || wf.adminUserId !== userId) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(wf);
  } catch (e) { next(e); }
});

// POST /api/form-workflows
router.post("/form-workflows", requireAuth, async (req, res, next) => {
  try {
    const userId  = req.user!.id;
    const { name, orgName, config, webhookPath } = req.body as {
      name?: string; orgName?: string; config?: unknown; webhookPath?: string;
    };
    if (!name?.trim() || !config) {
      res.status(400).json({ error: "name and config are required" });
      return;
    }
    const [wf] = await db.insert(formWorkflowsTable).values({
      adminUserId: userId,
      name:        name.trim(),
      orgName:     (orgName || name).trim(),
      config:      typeof config === "string" ? config : JSON.stringify(config),
      webhookPath: webhookPath ?? null,
    }).returning();
    await logAudit(req, "create_form_workflow", undefined, { workflowId: wf.id });
    res.status(201).json(wf);
  } catch (e) { next(e); }
});

// PUT /api/form-workflows/:id
router.put("/form-workflows/:id", requireAuth, async (req, res, next) => {
  try {
    const id      = parseInt(String(req.params["id"]), 10);
    const userId  = req.user!.id;
    const { name, orgName, config, webhookPath } = req.body as {
      name?: string; orgName?: string; config?: unknown; webhookPath?: string;
    };

    const [existing] = await db.select().from(formWorkflowsTable)
      .where(eq(formWorkflowsTable.id, id));
    if (!existing || existing.adminUserId !== userId) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [wf] = await db.update(formWorkflowsTable).set({
      name:        name        ? name.trim()    : existing.name,
      orgName:     orgName     ? orgName.trim() : existing.orgName,
      config:      config      ? (typeof config === "string" ? config : JSON.stringify(config)) : existing.config,
      webhookPath: webhookPath ?? existing.webhookPath,
    }).where(eq(formWorkflowsTable.id, id)).returning();

    res.json(wf);
  } catch (e) { next(e); }
});

// POST /api/form-workflows/:id/download
router.post("/form-workflows/:id/download", requireAuth, async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    const [wf] = await db.update(formWorkflowsTable)
      .set({ lastDownloadedAt: new Date() })
      .where(eq(formWorkflowsTable.id, id))
      .returning();
    res.json(wf);
  } catch (e) { next(e); }
});

// POST /api/form-workflows/:id/submission — atomic increment, called from n8n
router.post("/form-workflows/:id/submission", async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    await db.update(formWorkflowsTable)
      .set({ submissionsCount: sql`submissions_count + 1` })
      .where(eq(formWorkflowsTable.id, id));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// DELETE /api/form-workflows/:id
router.delete("/form-workflows/:id", requireAuth, async (req, res, next) => {
  try {
    const id     = parseInt(String(req.params["id"]), 10);
    const userId = req.user!.id;
    const [existing] = await db.select().from(formWorkflowsTable)
      .where(eq(formWorkflowsTable.id, id));
    if (!existing || existing.adminUserId !== userId) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    await db.delete(formWorkflowsTable).where(eq(formWorkflowsTable.id, id));
    res.sendStatus(204);
  } catch (e) { next(e); }
});

export default router;
