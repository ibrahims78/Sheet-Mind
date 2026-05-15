import { db, auditLogsTable } from "@workspace/db";
import type { Request } from "express";

export async function logAudit(
  req: Request,
  action: string,
  sessionId?: string,
  details?: Record<string, unknown>
): Promise<void> {
  try {
    const user = req.user;
    await db.insert(auditLogsTable).values({
      userId:    user?.id    ?? null,
      username:  user?.username ?? "system",
      action,
      sessionId: sessionId ?? null,
      details:   details ? JSON.stringify(details) : null,
      ipAddress: (req.headers["x-forwarded-for"] as string)?.split(",")[0].trim()
                 ?? req.socket.remoteAddress ?? null,
    });
  } catch {
    // Audit failures are silent — system continues
  }
}
