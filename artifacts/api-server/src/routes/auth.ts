import { Router }           from "express";
import { db, adminUsersTable } from "@workspace/db";
import { eq }               from "drizzle-orm";
import bcrypt               from "bcryptjs";
import { signToken, requireAuth } from "../lib/auth.js";
import { logAudit }         from "../lib/audit.js";
import { authRateLimiter }  from "../lib/rate-limit.js";

const router = Router();

// POST /api/auth/login
router.post("/auth/login", authRateLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username?.trim() || !password) {
      res.status(400).json({ error: "username and password are required" });
      return;
    }

    const [user] = await db.select().from(adminUsersTable)
      .where(eq(adminUsersTable.username, username.trim()))
      .limit(1);

    if (!user || !user.isActive) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = signToken({ id: user.id, username: user.username, role: user.role });

    await logAudit(req, "login", undefined, { adminUserId: user.id });

    res.json({
      token,
      user: {
        id:                 user.id,
        username:           user.username,
        role:               user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (e) { next(e); }
});

// POST /api/auth/change-password
router.post("/auth/change-password", requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "currentPassword and newPassword are required" });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters" });
      return;
    }

    const [user] = await db.select().from(adminUsersTable)
      .where(eq(adminUsersTable.id, req.user!.id))
      .limit(1);

    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.update(adminUsersTable)
      .set({ passwordHash, mustChangePassword: false })
      .where(eq(adminUsersTable.id, user.id));

    await logAudit(req, "change_password", undefined, { adminUserId: user.id });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// GET /api/auth/me
router.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const [user] = await db.select({
      id:                 adminUsersTable.id,
      username:           adminUsersTable.username,
      email:              adminUsersTable.email,
      role:               adminUsersTable.role,
      mustChangePassword: adminUsersTable.mustChangePassword,
      createdAt:          adminUsersTable.createdAt,
    }).from(adminUsersTable)
      .where(eq(adminUsersTable.id, req.user!.id))
      .limit(1);

    if (!user) { res.status(404).json({ error: "Not found" }); return; }
    res.json(user);
  } catch (e) { next(e); }
});

export default router;
