import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d",
  });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    roiPercent: user.roiPercent,
    principal: user.principal,
    billingDay: user.billingDay,
  };
}

router.post("/login", async (req, res) => {
  const { phone, password } = req.body || {};
  if (!phone || !password) return res.status(400).json({ error: "Phone and password are required" });

  const user = await User.findOne({ phone: String(phone).trim() });
  if (!user || !user.isActive) return res.status(401).json({ error: "Invalid phone or password" });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid phone or password" });

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.post("/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current and new password are required" });
  }
  if (!/^\d{6}$/.test(newPassword)) {
    return res.status(400).json({ error: "New password must be exactly 6 digits" });
  }

  const ok = await bcrypt.compare(String(currentPassword), req.user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Current password is incorrect" });

  req.user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  await req.user.save();
  res.json({ ok: true });
});

export default router;
