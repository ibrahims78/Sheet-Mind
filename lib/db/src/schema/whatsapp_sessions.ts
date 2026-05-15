import {
  pgTable, text, serial, timestamp, boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const whatsappSessionsTable = pgTable("whatsapp_sessions", {
  id:          serial("id").primaryKey(),
  sessionId:   text("session_id").notNull().unique(),
  status:      text("status").notNull().default("disconnected"),
  phoneNumber: text("phone_number"),
  qrCode:      text("qr_code"),
  isActive:    boolean("is_active").notNull().default(false),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                .$onUpdate(() => new Date()),
});

export const insertWhatsappSessionSchema = createInsertSchema(whatsappSessionsTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertWhatsappSession = z.infer<typeof insertWhatsappSessionSchema>;
export type WhatsappSession       = typeof whatsappSessionsTable.$inferSelect;
