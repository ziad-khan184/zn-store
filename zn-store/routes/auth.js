const router = require("express").Router();
const User = require("../models/User");
const { protect, signToken } = require("../middleware/auth");

const isEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

const { rateLimit, hit, clear } = require("../middleware/rateLimit");
const loginKey = (req) => `login:${req.ip}`;

router.post("/register", rateLimit("register", 10, 60 * 60e3), async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ error: "Name is required." });
    if (!isEmail(email)) return res.status(400).json({ error: "Please enter a valid email." });
    if (!password || String(password).length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
    if (await User.exists({ email: email.trim().toLowerCase() })) return res.status(409).json({ error: "An account with this email already exists." });
    const isAdmin = (process.env.ADMIN_EMAIL || "").trim().toLowerCase() === email.trim().toLowerCase();
    const user = await User.create({ name: String(name).trim().slice(0, 100), email, password: String(password), role: isAdmin ? "admin" : "customer" });
    res.status(201).json({ token: signToken(user), user: user.toSafe() });
  } catch (e) { next(e); }
});

router.post("/login", async (req, res, next) => {
  try {
    if (hit(loginKey(req), 10, 15 * 60e3)) return res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
    const { email, password } = req.body || {};
    if (!isEmail(email) || !password) return res.status(400).json({ error: "Email and password are required." });
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !(await user.comparePassword(String(password))))
      return res.status(401).json({ error: "Incorrect email or password." });
    clear(loginKey(req));
    res.json({ token: signToken(user), user: user.toSafe() });
  } catch (e) { next(e); }
});

router.get("/me", protect, (req, res) => res.json({ user: req.user.toSafe() }));

// Save wishlist to the account
router.put("/wishlist", protect, async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.wishlist) ? req.body.wishlist.map(Number).filter(Number.isInteger).slice(0, 200) : [];
    req.user.wishlist = [...new Set(ids)];
    await req.user.save();
    res.json({ wishlist: req.user.wishlist });
  } catch (e) { next(e); }
});

// ---------- Password reset ----------
const crypto = require("crypto");
const { sendMail, resetEmail } = require("../utils/mailer");
const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");


// Step 1: request a reset link. Always answers the same, so emails can't be discovered.
router.post("/forgot", async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ error: "Please enter a valid email." });
    if (hit(`forgot:${req.ip}`, 5, 60 * 60e3)) return res.status(429).json({ error: "Too many requests. Try again later." });
    const generic = { message: "If an account exists for that email, a reset link is on its way. Check your inbox (and spam)." };
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.json(generic);
    const token = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(Date.now() + 30 * 60e3);
    await user.save({ validateBeforeSave: false });
    const base = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    const link = `${base}/?reset=${token}`;
    try {
      await sendMail({ to: user.email, ...resetEmail(user.name, link) });
    } catch (mailErr) {
      console.error("Email send failed:", mailErr.message);
      user.resetTokenHash = undefined; user.resetTokenExpires = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(500).json({ error: "We couldn't send the email right now. Please try again later." });
    }
    res.json(generic);
  } catch (e) { next(e); }
});

// Step 2: check a token is valid (used when the reset page opens)
router.get("/reset/:token", rateLimit("reset-check", 30, 15 * 60e3), async (req, res, next) => {
  try {
    const ok = await User.exists({ resetTokenHash: hashToken(String(req.params.token)), resetTokenExpires: { $gt: new Date() } });
    if (!ok) return res.status(400).json({ error: "This reset link is invalid or has expired. Please request a new one." });
    res.json({ valid: true });
  } catch (e) { next(e); }
});

// Step 3: set the new password and log the user in
router.post("/reset/:token", rateLimit("reset", 10, 15 * 60e3), async (req, res, next) => {
  try {
    const newPw = String((req.body || {}).password || "");
    if (newPw.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
    const user = await User.findOne({ resetTokenHash: hashToken(String(req.params.token)), resetTokenExpires: { $gt: new Date() } }).select("+resetTokenHash +resetTokenExpires");
    if (!user) return res.status(400).json({ error: "This reset link is invalid or has expired. Please request a new one." });
    user.password = newPw;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();
    clear(loginKey(req));
    res.json({ message: "Your password has been updated.", token: signToken(user), user: user.toSafe() });
  } catch (e) { next(e); }
});

module.exports = router;
