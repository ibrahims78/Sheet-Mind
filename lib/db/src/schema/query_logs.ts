import {
  pgTable, text, serial, timestamp, integer, real, boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const queryLogsTable = pgTable("query_logs", {
  id:              serial("id").primaryKey(),
  aiUserId:        integer("ai_user_id").notNull(),
  aiSessionId:     integer("ai_session_id"),
  question:        text("question").notNull(),
  answer:          text("answer"),
  confidenceScore: real("confidence_score"),
  modelUsed:       text("model_used"),
  responseTimeMs:  integer("response_time_ms"),
  wasFallback:     boolean("was_fallback").notNull().default(false),
  language:        text("language").default("ar"),
  cacheHit:        boolean("cache_hit").notNull().default(false),
  timestamp:       timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQueryLogSchema = createInsertSchema(queryLogsTable).omit({
  id: true, timestamp: true,
});
export type InsertQueryLog = z.infer<typeof insertQueryLogSchema>;
export type QueryLog       = typeof queryLogsTable.$inferSelect;
