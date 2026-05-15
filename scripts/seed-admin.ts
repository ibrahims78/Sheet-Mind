import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { adminUsersTable } from "../lib/db/src/schema/admin_users.js";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const pool  = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db    = drizzle(pool);

async function seed() {
  const existing = await db.select().from(adminUsersTable).limit(1);
  if (existing.length > 0) {
    console.log("⚠️  Admin user already exists — skipping seed");
    await pool.end();
    return;
  }

  const passwordHash = await bcrypt.hash("Admin@SheetMind#2026", 12);

  await db.insert(adminUsersTable).values({
    username:           "admin",
    passwordHash,
    role:               "admin",
    isActive:           true,
    mustChangePassword: true,
  });

  console.log("✅ Admin user created successfully");
  console.log("   Username: admin");
  console.log("   Password: Admin@SheetMind#2026");
  console.log("⚠️  Change the password immediately on first login!");

  await pool.end();
}

seed().catch((e) => { console.error(e); process.exit(1); });
