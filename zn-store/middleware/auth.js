const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Reads "Authorization: Bearer <token>" and attaches req.user
async function readUser(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  try {
    const { sub, iat } = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(sub);
    // tokens issued before a password reset are no longer valid
    if (user?.passwordChangedAt && (iat + 1) * 1000 < user.passwordChangedAt.getTime()) return null;
    return user;
  } catch { return null; }
}

// Route requires a logged-in user
async function protect(req, res, next) {
  const user = await readUser(req);
  if (!user) return res.status(401).json({ error: "Please log in to continue." });
  req.user = user; next();
}
// Route works for guests too, but attaches user if logged in
async function optionalAuth(req, res, next) { req.user = await readUser(req); next(); }
// Admin only (use after protect)
function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin access only." });
  next();
}
const signToken = (user) => jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "7d" });

module.exports = { protect, optionalAuth, adminOnly, signToken };
