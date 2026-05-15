import { Router }                           from "express";
import { db, filesTable, chunksTable }      from "@workspace/db";
import { eq }                               from "drizzle-orm";
import { requireAuth, requireRole }         from "../lib/auth.js";
import { logAudit }                         from "../lib/audit.js";

const router = Router();

// GET /api/files
router.get("/files", requireAuth, async (req, res, next) => {
  try {
    const files = await db.select().from(filesTable)
      .where(eq(filesTable.status, "active"))
      .orderBy(filesTable.createdAt);
    res.json(files);
  } catch (e) { next(e); }
});

// POST /api/files
router.post("/files", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const { googleFileId, fileName } = req.body as { googleFileId?: string; fileName?: string };
    if (!googleFileId?.trim() || !fileName?.trim()) {
      res.status(400).json({ error: "googleFileId and fileName are required" });
      return;
    }
    const [file] = await db.insert(filesTable).values({
      googleFileId: googleFileId.trim(),
      fileName:     fileName.trim(),
    }).returning();
    await logAudit(req, "add_file", undefined, { fileId: file.id, fileName });
    res.status(201).json(file);
  } catch (e) { next(e); }
});

// DELETE /api/files/:id — soft delete + mark chunks deleted
router.delete("/files/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    await db.update(filesTable).set({ status: "deleted" }).where(eq(filesTable.id, id));
    await db.update(chunksTable).set({ isDeleted: true }).where(eq(chunksTable.fileId, id));
    await logAudit(req, "delete_file", undefined, { fileId: id });
    res.sendStatus(204);
  } catch (e) { next(e); }
});

export default router;
