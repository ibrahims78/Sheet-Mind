import {
  pgTable, text, serial, timestamp, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const formWorkflowsTable = pgTable("form_workflows", {
  id:               serial("id").primaryKey(),
  adminUserId:      integer("admin_user_id").notNull(),
  name:             text("name").notNull(),
  orgName:          text("org_name").notNull(),
  config:           text("config").notNull(),
  webhookPath:      text("webhook_path"),
  submissionsCount: integer("submissions_count").notNull().default(0),
  lastDownloadedAt: timestamp("last_downloaded_at", { withTimezone: true }),
  createdAt:        timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:        timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                     .$onUpdate(() => new Date()),
});

export const insertFormWorkflowSchema = createInsertSchema(formWorkflowsTable).omit({
  id: true, createdAt: true, updatedAt: true, submissionsCount: true,
});
export type InsertFormWorkflow = z.infer<typeof insertFormWorkflowSchema>;
export type FormWorkflow       = typeof formWorkflowsTable.$inferSelect;
