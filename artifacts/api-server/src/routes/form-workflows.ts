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

// GET /api/form-workflows/:id/generate-workflow — returns n8n JSON with Notify SheetMind node
router.get("/form-workflows/:id/generate-workflow", requireAuth, async (req, res, next) => {
  try {
    const id     = parseInt(String(req.params["id"]), 10);
    const userId = req.user!.id;
    const [wf]   = await db.select().from(formWorkflowsTable)
      .where(eq(formWorkflowsTable.id, id));
    if (!wf || wf.adminUserId !== userId) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const apiServerUrl  = process.env.API_SERVER_URL ?? "http://api:5005";
    const webhookPathVal = wf.webhookPath ?? `form-${wf.id}`;

    const n8nWorkflow = {
      name: `${wf.name} — Form Submission`,
      nodes: [
        {
          id        : "node-webhook",
          name      : "Webhook Trigger",
          type      : "n8n-nodes-base.webhook",
          typeVersion: 2,
          position  : [0, 0],
          parameters: {
            httpMethod    : "POST",
            path          : webhookPathVal,
            responseMode  : "lastNode",
            options       : {},
          },
          webhookId: `sheetmind-${wf.id}`,
        },
        {
          id        : "node-enrich",
          name      : "Validate & Enrich",
          type      : "n8n-nodes-base.code",
          typeVersion: 2,
          position  : [220, 0],
          parameters: {
            jsCode: `
const data = $input.first().json.body ?? $input.first().json;
const requestNumber = 'REQ-' + Date.now().toString().slice(-6);
const submittedAt   = new Date().toISOString();
return [{ json: { ...data, requestNumber, submittedAt } }];
`.trim(),
          },
        },
        {
          id        : "node-sheets",
          name      : "Save to Google Sheets",
          type      : "n8n-nodes-base.googleSheets",
          typeVersion: 4,
          position  : [440, 0],
          parameters: {
            operation   : "appendOrUpdate",
            documentId  : "={{ $env.GOOGLE_SHEET_ID }}",
            sheetName   : "Sheet1",
            columns     : { mappingMode: "autoMapInputData", value: {} },
            options      : {},
          },
        },
        {
          id        : "node-notify-admin",
          name      : "Admin Notification",
          type      : "n8n-nodes-base.gmail",
          typeVersion: 2,
          position  : [660, 0],
          parameters: {
            sendTo   : "={{ $env.ADMIN_EMAIL }}",
            subject  : `={{ 'New Submission — ${wf.name} — ' + $json.requestNumber }}`,
            message  : "={{ JSON.stringify($json, null, 2) }}",
            options  : {},
          },
        },
        {
          id        : "node-has-email",
          name      : "Has User Email?",
          type      : "n8n-nodes-base.if",
          typeVersion: 2,
          position  : [880, -80],
          parameters: {
            conditions: {
              options : { caseSensitive: true, leftValue: "", typeValidation: "strict" },
              combinator: "and",
              conditions: [{ id: "cond-1", leftValue: "={{ $json.email }}", rightValue: "", operator: { type: "string", operation: "notEmpty" } }],
            },
          },
        },
        {
          id        : "node-user-confirm",
          name      : "User Confirmation",
          type      : "n8n-nodes-base.gmail",
          typeVersion: 2,
          position  : [1100, -160],
          parameters: {
            sendTo : "={{ $json.email }}",
            subject: `تم استلام طلبك — ${wf.orgName} ({{ $json.requestNumber }})`,
            message: `مرحباً {{ $json.name ?? '' }},\n\nتم استلام طلبك بنجاح.\nرقم الطلب: {{ $json.requestNumber }}\nالتاريخ: {{ $json.submittedAt }}\n\nشكراً,\nفريق ${wf.orgName}`,
            options: {},
          },
        },
        {
          id        : "node-notify-sheetmind",
          name      : "Notify SheetMind",
          type      : "n8n-nodes-base.httpRequest",
          typeVersion: 4,
          position  : [1100, 80],
          parameters: {
            method   : "POST",
            url      : `${apiServerUrl}/api/form-workflows/${wf.id}/submission`,
            sendBody : false,
            options  : { timeout: 5000, allowUnauthorizedCerts: false },
          },
        },
        {
          id        : "node-respond",
          name      : "Respond with Success",
          type      : "n8n-nodes-base.respondToWebhook",
          typeVersion: 1,
          position  : [1320, 0],
          parameters: {
            respondWith : "json",
            responseBody: "={{ JSON.stringify({ success: true, requestNumber: $('Validate & Enrich').first().json.requestNumber }) }}",
            options     : { responseCode: 200 },
          },
        },
      ],
      connections: {
        "Webhook Trigger"    : { main: [[{ node: "Validate & Enrich",   type: "main", index: 0 }]] },
        "Validate & Enrich"  : { main: [[{ node: "Save to Google Sheets", type: "main", index: 0 }]] },
        "Save to Google Sheets": { main: [[{ node: "Admin Notification",  type: "main", index: 0 }]] },
        "Admin Notification" : { main: [[
          { node: "Has User Email?",    type: "main", index: 0 },
          { node: "Notify SheetMind",   type: "main", index: 0 },
        ]] },
        "Has User Email?"    : { main: [[{ node: "User Confirmation", type: "main", index: 0 }], []] },
        "User Confirmation"  : { main: [[{ node: "Respond with Success", type: "main", index: 0 }]] },
        "Notify SheetMind"   : { main: [[{ node: "Respond with Success", type: "main", index: 0 }]] },
      },
      settings : { executionOrder: "v1" },
      staticData: null,
      meta      : { templateCredsSetupCompleted: true },
    };

    res.json(n8nWorkflow);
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
