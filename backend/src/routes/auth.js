const express = require("express");
const { z } = require("zod");
const env = require("../config/env");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { signToken, cookieOptions } = require("../utils/jwt");
const { validate } = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimit");
const User = require("../models/User");
const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(120),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(120),
});
const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
});
const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(120),
  newPassword: z.string().min(1).max(120),
});

function issueSession(req, res) {
  // expects `user` in scope when called
  const token = signToken({
    sub: req.user?._id?.toString() || req.user?.id?.toString(),
  });
  res.cookie(
    env.COOKIE_NAME || env.cookieName || "token",
    token,
    cookieOptions,
  );
}

// Register
router.post("/register", async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const exists = await User.findOne({ email: body.email });
    if (exists) return next(ApiError.conflict("Email already registered"));
    const passwordHash = await User.hashPassword(body.password);
    const user = await User.create({
      name: body.name,
      email: body.email,
      passwordHash,
    });
    req.user = user;
    issueSession(req, res);
    res.status(201).json({ user: user.toJSON ? user.toJSON() : user });
  } catch (err) {
    next(err);
  }
});

// Login
router.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await User.findOne({ email: body.email }).select(
      "+passwordHash",
    );
    if (!user) return next(ApiError.unauthorized("Invalid credentials"));
    const ok = await user.comparePassword(body.password);
    if (!ok) return next(ApiError.unauthorized("Invalid credentials"));
    req.user = user;
    issueSession(req, res);
    res.json({ user: user.toJSON ? user.toJSON() : user });
  } catch (err) {
    next(err);
  }
});

// Me
router.get("/me", requireAuth, (req, res) => {
  res.json({
    user: req.user && req.user.toJSON ? req.user.toJSON() : req.user,
  });
});

module.exports = router;

// Logout
router.post("/logout", (req, res) => {
  const cookieName = env.COOKIE_NAME || env.cookieName || "token";
  res.clearCookie(cookieName, { path: "/" });
  res.json({ ok: true });
});

// Update profile
router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const body = profileSchema.parse(req.body);
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name: body.name },
      { new: true, runValidators: true },
    ).lean();
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Change password
router.patch("/password", requireAuth, async (req, res, next) => {
  try {
    const body = passwordSchema.parse(req.body);
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) return next(ApiError.notFound("User not found"));
    const ok = await user.comparePassword(body.currentPassword);
    if (!ok)
      return next(ApiError.unauthorized("Current password is incorrect"));
    user.passwordHash = await User.hashPassword(body.newPassword);
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
