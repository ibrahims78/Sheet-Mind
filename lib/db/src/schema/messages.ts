import {
  pgTable, text, serial, timestamp, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messagesTable = pgTable("messages", {
  id:          serial("id").primaryKey(),
  sessionId:   text("session_id").notNull(),
  from:        text("from").notNull(),
  to:          text("to").notNull(),
  body:        text("body"),
  messageType: text("message_type").notNull().default("text"),
  status:      text("status").notNull().default("received"),
  platform:    text("platform").notNull().default("whatsapp"),
  timestamp:   timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messagesTable).omit({
  id: true, timestamp: true,
});
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message       = typeof messagesTable.$inferSelect;
