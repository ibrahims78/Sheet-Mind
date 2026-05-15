import {
  pgTable, text, serial, timestamp, boolean, integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const adminUsersTable = pgTable("admin_users", {
  id:                 serial("id").primaryKey(),
  username:           text("username").notNull().unique(),
  email:              text("email"),
  passwordHash:       text("password_hash").notNull(),
  role:               text("role").notNull().default("employee"),
  permissions:        text("permissions"),
  maxSessions:        integer("max_sessions"),
  isActive:           boolean("is_active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt:          timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:          timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
                       .$onUpdate(() => new Date()),
});

export const insertAdminUserSchema = createInsertSchema(adminUsersTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;
export type AdminUser       = typeof adminUsersTable.$inferSelect;
