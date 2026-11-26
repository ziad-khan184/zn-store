// ZN STORE - Node.js + Express + MongoDB backend
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");
const seedProducts = require("./seed");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("✗ JWT_SECRET is missing or too short. Set it in .env (see .env.example).");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1); // correct client IPs behind Render's proxy (used by rate limits)
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(cors());
// Stripe webhook must read the raw body, so it goes BEFORE express.json()
app.use("/api/webhooks/stripe", require("./routes/webhook"));
app.use(express.json({ limit: "100kb" }));
const fs = require("fs");
const DIST = path.join(__dirname, "dist");
if (!fs.existsSync(path.join(DIST, "index.html"))) console.warn("⚠ Frontend not built yet. Run: npm run build");
// hashed asset files can be cached for a year; index.html is never cached
app.use("/assets", express.static(path.join(DIST, "assets"), { immutable: true, maxAge: "1y" }));
app.use(express.static(DIST, { index: false }));

app.get("/api/health", (req, res) => res.json({ ok: true, db: require("mongoose").connection.readyState === 1 }));
app.get("/api/config", (req, res) => res.json({
  payments: !!process.env.STRIPE_SECRET_KEY,
  uploads: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
}));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products/:id/reviews", require("./routes/reviews"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api", require("./routes/misc"));

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found" }));
app.get("*", (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(DIST, "index.html"), err => err && res.status(500).send("Frontend not built. Run: npm run build"));
});

// central error handler
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body." });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request is too large." });
  if (err.code === 11000) return res.status(409).json({ error: "That record already exists." });
  if (err.name === "ValidationError") return res.status(400).json({ error: Object.values(err.errors)[0].message });
  console.error(err);
  res.status(500).json({ error: "Server error. Please try again." });
});

connectDB(process.env.MONGODB_URI)
  .then(() => seedProducts())
  .then(n => { if (n) console.log(`✓ Seeded ${n} products`); })
  .then(async () => {
    // Promote ADMIN_EMAIL to admin on startup (if that account exists)
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!email) return;
    const User = require("./models/User");
    const r = await User.updateOne({ email }, { $set: { role: "admin" } });
    if (r.matchedCount) console.log(`✓ ${email} is an admin`);
  })
  .then(() => app.listen(PORT, () => console.log(`ZN STORE running at http://localhost:${PORT}`)))
  .catch(err => { console.error("✗ Startup failed:", err.message); process.exit(1); });
