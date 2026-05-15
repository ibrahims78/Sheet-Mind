import {
  pgTable, text, serial, timestamp, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const filesTable = pgTable("files", {
  id:           serial("id").primaryKey(),
  googleFileId: text("google_file_id").notNull().unique(),
  fileName:     text("file_name").notNull(),
  mimeType:     text("mime_type").default("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
  checksum:     text("checksum"),
  status:       text("status").notNull().default("active"),
  chunkCount:   integer("chunk_count").notNull().default(0),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                 .$onUpdate(() => new Date()),
});

export const insertFileSchema = createInsertSchema(filesTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertFile = z.infer<typeof insertFileSchema>;
export type SheetFile  = typeof filesTable.$inferSelect;
