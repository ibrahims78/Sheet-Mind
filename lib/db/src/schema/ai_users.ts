import {
  pgTable, text, serial, timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiUsersTable = pgTable("ai_users", {
  id:           serial("id").primaryKey(),
  fullName:     text("full_name").notNull(),
  phone:        text("phone").notNull().unique(),
  onKey:        text("on_key").notNull().unique(),
  offKey:       text("off_key").notNull(),
  language:     text("language").notNull().default("ar"),
  status:       text("status").notNull().default("active"),
  allowedFiles: text("allowed_files").default("[]"),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                 .$onUpdate(() => new Date()),
});

export const insertAiUserSchema = createInsertSchema(aiUsersTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertAiUser = z.infer<typeof insertAiUserSchema>;
export type AiUser       = typeof aiUsersTable.$inferSelect;
