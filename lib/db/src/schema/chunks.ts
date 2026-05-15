import {
  pgTable, text, serial, timestamp, integer, boolean, unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const chunksTable = pgTable("chunks", {
  id:          serial("id").primaryKey(),
  fileId:      integer("file_id").notNull(),
  sheetName:   text("sheet_name").notNull(),
  rowNumber:   integer("row_number").notNull(),
  contentText: text("content_text").notNull(),
  checksum:    text("checksum").notNull(),
  pineconeId:  text("pinecone_id"),
  version:     integer("version").notNull().default(1),
  isDeleted:   boolean("is_deleted").notNull().default(false),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                .$onUpdate(() => new Date()),
}, (t) => ({
  uniqueChunk: unique("chunks_file_sheet_row_unique").on(t.fileId, t.sheetName, t.rowNumber),
}));

export const insertChunkSchema = createInsertSchema(chunksTable).omit({
  id: true, updatedAt: true,
});
export type InsertChunk = z.infer<typeof insertChunkSchema>;
export type Chunk       = typeof chunksTable.$inferSelect;
