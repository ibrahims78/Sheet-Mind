import {
  pgTable, text, serial, timestamp, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const auditLogsTable = pgTable("audit_logs", {
  id:        serial("id").primaryKey(),
  userId:    integer("user_id"),
  username:  text("username").notNull().default("system"),
  action:    text("action").notNull(),
  sessionId: text("session_id"),
  details:   text("details"),
  ipAddress: text("ip_address"),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogsTable).omit({
  id: true, timestamp: true,
});
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog       = typeof auditLogsTable.$inferSelect;
