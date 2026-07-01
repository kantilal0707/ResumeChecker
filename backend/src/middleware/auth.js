const env = require("../config/env");
const { verifyToken } = require("../utils/jwt");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

async function requireAuth(req, res, next) {
  try {
    const cookieName = env.COOKIE_NAME || env.cookieName || "token";
    const authHeader = req.headers.authorization;
    let token = null;
    if (authHeader && authHeader.startsWith("Bearer "))
      token = authHeader.slice(7);
    if (!token) token = req.cookies?.[cookieName];
    if (!token) return next(ApiError.unauthorized("Not authenticated"));
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub || payload.id);
    if (!user) return next(ApiError.unauthorized("session no longer valid"));
    req.user = user;
    next();
  } catch (error) {
    if (
      err.name === "jsonwebtokernError " ||
      err.name === "tokenexpirederror"
    ) {
      return next(ApiError.unauthorized("invalid or expired session"));
    }
    next(error);
  }
}
module.exports = { requireAuth };
