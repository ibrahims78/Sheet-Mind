import { Router }               from "express";
import { db, adminUsersTable }  from "@workspace/db";
import { eq }                   from "drizzle-orm";
import bcrypt                   from "bcryptjs";
import { requireAuth, requireRole } from "../lib/auth.js";
import { logAudit }             from "../lib/audit.js";

const router = Router();

// GET /api/admin-users
router.get("/admin-users", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const users = await db.select({
      id:                 adminUsersTable.id,
      username:           adminUsersTable.username,
      email:              adminUsersTable.email,
      role:               adminUsersTable.role,
      isActive:           adminUsersTable.isActive,
      mustChangePassword: adminUsersTable.mustChangePassword,
      maxSessions:        adminUsersTable.maxSessions,
      createdAt:          adminUsersTable.createdAt,
    }).from(adminUsersTable).orderBy(adminUsersTable.createdAt);
    res.json(users);
  } catch (e) { next(e); }
});

// POST /api/admin-users
router.post("/admin-users", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const { username, email, password, role = "employee", maxSessions } = req.body as {
      username?: string; email?: string; password?: string; role?: string; maxSessions?: number;
    };
    if (!username?.trim() || !password) {
      res.status(400).json({ error: "username and password are required" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db.insert(adminUsersTable).values({
      username:           username.trim(),
      email:              email?.trim() ?? null,
      passwordHash,
      role,
      maxSessions:        maxSessions ?? null,
      mustChangePassword: true,
    }).returning({
      id:       adminUsersTable.id,
      username: adminUsersTable.username,
      role:     adminUsersTable.role,
    });
    await logAudit(req, "create_admin_user", undefined, { newUserId: user.id });
    res.status(201).json(user);
  } catch (e) { next(e); }
});

// PATCH /api/admin-users/:id
router.patch("/admin-users/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const id = parseInt(String(req.params["id"]), 10);
    const { isActive, role, maxSessions, email } = req.body as {
      isActive?: boolean; role?: string; maxSessions?: number | null; email?: string;
    };
    const updates: Record<string, unknown> = {};
    if (isActive    !== undefined) updates.isActive    = isActive;
    if (role        !== undefined) updates.role        = role;
    if (maxSessions !== undefined) updates.maxSessions = maxSessions;
    if (email       !== undefined) updates.email       = email;

    const [user] = await db.update(adminUsersTable).set(updates)
      .where(eq(adminUsersTable.id, id))
      .returning({ id: adminUsersTable.id, username: adminUsersTable.username, role: adminUsersTable.role, isActive: adminUsersTable.isActive });
    if (!user) { res.status(404).json({ error: "Not found" }); return; }
    await logAudit(req, "update_admin_user", undefined, { targetUserId: id });
    res.json(user);
  } catch (e) { next(e); }
});

export default router;
