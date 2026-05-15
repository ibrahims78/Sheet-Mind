import {
  pgTable, text, serial, timestamp, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiSessionsTable = pgTable("ai_sessions", {
  id:           serial("id").primaryKey(),
  aiUserId:     integer("ai_user_id").notNull(),
  platform:     text("platform").notNull(),
  chatId:       text("chat_id").notNull(),
  status:       text("status").notNull().default("active"),
  startedAt:    timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  lastActivity: timestamp("last_activity", { withTimezone: true }).notNull().defaultNow(),
  endedAt:      timestamp("ended_at", { withTimezone: true }),
  messageCount: integer("message_count").notNull().default(0),
});

export const insertAiSessionSchema = createInsertSchema(aiSessionsTable).omit({
  id: true, startedAt: true, lastActivity: true,
});
export type InsertAiSession = z.infer<typeof insertAiSessionSchema>;
export type AiSession       = typeof aiSessionsTable.$inferSelect;
