// ZN STORE - admin API (all routes require an admin JWT)
const router = require("express").Router();
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const Subscriber = require("../models/Subscriber");
const Message = require("../models/Message");
const { protect, adminOnly } = require("../middleware/auth");
const { sendOrderEmail } = require("../utils/mailer");

router.use(protect, adminOnly);

const CATS = ["Men", "Women", "Accessories"];
const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];
const clean = (s, max = 500) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, max);

// Validate + normalise product input. Returns { data } or { error }
function productInput(b = {}, partial = false) {
  const d = {};
  if (!partial || b.name !== undefined) { d.name = clean(b.name, 120); if (!d.name) return { error: "Name is required." }; }
  if (!partial || b.category !== undefined) { if (!CATS.includes(b.category)) return { error: "Category must be Men, Women or Accessories." }; d.category = b.category; }
  if (!partial || b.price !== undefined) { d.price = Number(b.price); if (!Number.isFinite(d.price) || d.price < 0) return { error: "Price must be a positive number." }; }
  if (b.oldPrice !== undefined) {
    d.oldPrice = b.oldPrice === "" || b.oldPrice === null ? null : Number(b.oldPrice);
    if (d.oldPrice !== null && (!Number.isFinite(d.oldPrice) || d.oldPrice < 0)) return { error: "Old price must be a positive number or empty." };
  }
  if (!partial || b.image !== undefined) { d.image = String(b.image || "").trim(); if (!/^https?:\/\/\S+$/i.test(d.image)) return { error: "Image must be a valid http(s) URL." }; }
  if (!partial || b.sizes !== undefined) {
    const arr = Array.isArray(b.sizes) ? b.sizes : String(b.sizes || "").split(",");
    d.sizes = [...new Set(arr.map(s => clean(s, 20)).filter(Boolean))];
    if (!d.sizes.length) return { error: "Add at least one size." };
  }
  if (b.images !== undefined) {
    const arr = Array.isArray(b.images) ? b.images : String(b.images || "").split(/[\n,]+/);
    d.images = [...new Set(arr.map(s => String(s).trim()).filter(Boolean))];
    if (d.images.length > 8) return { error: "Maximum 8 extra photos." };
    if (d.images.some(u => !/^https?:\/\/\S+$/i.test(u))) return { error: "Every gallery photo must be a valid http(s) URL." };
  }
  if (b.stock !== undefined) { d.stock = parseInt(b.stock, 10); if (!Number.isInteger(d.stock) || d.stock < 0) return { error: "Stock must be 0 or more." }; }
  if (b.rating !== undefined) { d.rating = Number(b.rating); if (!(d.rating >= 0 && d.rating <= 5)) return { error: "Rating must be between 0 and 5." }; }
  if (b.badge !== undefined) d.badge = clean(b.badge, 20);
  if (b.description !== undefined) d.description = clean(b.description, 1000);
  return { data: d };
}

// ---- Cloudinary signed upload (browser uploads directly to Cloudinary; secret never leaves the server)
router.get("/upload-signature", (req, res) => {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) return res.status(400).json({ error: "Image uploads are not configured (set CLOUDINARY_* in .env)." });
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = process.env.CLOUDINARY_FOLDER || "zn-store/products";
  // Cloudinary signature = sha1 of alphabetically sorted params + api secret
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = require("crypto").createHash("sha1").update(toSign + secret).digest("hex");
  res.json({ cloudName: cloud, apiKey: key, timestamp, folder, signature });
});

// ---- Overview stats
router.get("/stats", async (req, res, next) => {
  try {
    const [revAgg, orders, users, products, subscribers, messages, lowStock, recent, byStatus] = await Promise.all([
      Order.aggregate([{ $match: { status: { $ne: "cancelled" }, $or: [{ paymentMethod: "manual" }, { paidAt: { $ne: null } }] } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
      Order.countDocuments(), User.countDocuments(), Product.countDocuments(),
      Subscriber.countDocuments(), Message.countDocuments(),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10),
      Order.find().sort({ createdAt: -1 }).limit(5),
      Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }])
    ]);
    res.json({
      revenue: revAgg[0]?.total || 0, orders, users, products, subscribers, messages,
      lowStock, recent, byStatus: Object.fromEntries(byStatus.map(s => [s._id, s.n]))
    });
  } catch (e) { next(e); }
});

// ---- Sales analytics: /api/admin/sales?days=30&tz=America/Chicago
router.get("/sales", async (req, res, next) => {
  try {
    const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const tz = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$|^UTC$/.test(String(req.query.tz || "")) ? String(req.query.tz) : "UTC";
    const now = new Date();
    const since = new Date(now.getTime() - days * 86400e3);
    const prevSince = new Date(since.getTime() - days * 86400e3);
    // count orders that are paid, or manual (pay on delivery) and not cancelled
    const valid = { status: { $nin: ["cancelled"] }, $or: [{ paymentMethod: "manual" }, { paidAt: { $ne: null } }] };
    const unit = days > 90 ? "%Y-%m" : "%Y-%m-%d";

    const [daily, prev, top, cats] = await Promise.all([
      Order.aggregate([
        { $match: { ...valid, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: unit, date: "$createdAt", timezone: tz } }, revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Order.aggregate([
        { $match: { ...valid, createdAt: { $gte: prevSince, $lt: since } } },
        { $group: { _id: null, revenue: { $sum: "$total" }, orders: { $sum: 1 } } }
      ]),
      Order.aggregate([
        { $match: { ...valid, createdAt: { $gte: since } } }, { $unwind: "$items" },
        { $group: { _id: "$items.productId", name: { $first: "$items.name" }, image: { $first: "$items.image" }, qty: { $sum: "$items.qty" }, revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } } } },
        { $sort: { revenue: -1 } }, { $limit: 5 }
      ]),
      Order.aggregate([
        { $match: { ...valid, createdAt: { $gte: since } } }, { $unwind: "$items" },
        { $lookup: { from: "products", localField: "items.productId", foreignField: "id", as: "p" } },
        { $group: { _id: { $ifNull: [{ $first: "$p.category" }, "Other"] }, revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } } } },
        { $sort: { revenue: -1 } }
      ])
    ]);

    // fill empty days/months with 0 so the chart has no gaps
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
    const keyOf = d => { const s = fmt.format(d); return days > 90 ? s.slice(0, 7) : s; };
    const map = Object.fromEntries(daily.map(d => [d._id, d]));
    const series = []; const seen = new Set();
    for (let t = since.getTime() + 86400e3; t <= now.getTime() + 1; t += 86400e3) {
      const k = keyOf(new Date(t)); if (seen.has(k)) continue; seen.add(k);
      series.push({ date: k, revenue: Math.round((map[k]?.revenue || 0) * 100) / 100, orders: map[k]?.orders || 0 });
    }
    const revenue = series.reduce((s, d) => s + d.revenue, 0), orders = series.reduce((s, d) => s + d.orders, 0);
    const pct = (a, b) => (b ? Math.round((a - b) / b * 1000) / 10 : null);
    res.json({
      days, tz, unit: days > 90 ? "month" : "day", series, top,
      categories: cats.map(c => ({ name: c._id, revenue: Math.round(c.revenue * 100) / 100 })),
      totals: {
        revenue: Math.round(revenue * 100) / 100, orders, aov: orders ? Math.round(revenue / orders * 100) / 100 : 0,
        revenueChange: pct(revenue, prev[0]?.revenue || 0), ordersChange: pct(orders, prev[0]?.orders || 0)
      }
    });
  } catch (e) { next(e); }
});

// ---- Products CRUD
router.get("/products", async (req, res, next) => {
  try { res.json(await Product.find().sort({ id: 1 })); } catch (e) { next(e); }
});

router.post("/products", async (req, res, next) => {
  try {
    const { data, error } = productInput(req.body);
    if (error) return res.status(400).json({ error });
    const last = await Product.findOne().sort({ id: -1 });
    const p = await Product.create({ ...data, id: (last?.id || 0) + 1 });
    res.status(201).json(p);
  } catch (e) { next(e); }
});

router.put("/products/:id", async (req, res, next) => {
  try {
    const { data, error } = productInput(req.body, true);
    if (error) return res.status(400).json({ error });
    const p = await Product.findOneAndUpdate({ id: Number(req.params.id) }, data, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ error: "Product not found" });
    res.json(p);
  } catch (e) { next(e); }
});

router.delete("/products/:id", async (req, res, next) => {
  try {
    const r = await Product.deleteOne({ id: Number(req.params.id) });
    if (!r.deletedCount) return res.status(404).json({ error: "Product not found" });
    await require("../models/Review").deleteMany({ productId: Number(req.params.id) });
    res.json({ message: "Product deleted" });
  } catch (e) { next(e); }
});

// ---- Orders
router.get("/orders", async (req, res, next) => {
  try {
    const q = {};
    if (STATUSES.includes(req.query.status)) q.status = req.query.status;
    if (req.query.search) {
      const rx = new RegExp(String(req.query.search).slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      q.$or = [{ orderNo: rx }, { "customer.email": rx }, { "customer.name": rx }];
    }
    res.json(await Order.find(q).sort({ createdAt: -1 }).limit(200));
  } catch (e) { next(e); }
});

router.patch("/orders/:id", async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status." });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    // return stock when an order is cancelled (and take it again if un-cancelled)
    // only return stock that was actually taken (unpaid Stripe orders never took stock)
    if (status === "cancelled" && order.status !== "cancelled" && order.stockDeducted) {
      await Promise.all(order.items.map(i => Product.updateOne({ id: i.productId }, { $inc: { stock: i.qty } })));
      order.stockDeducted = false;
    } else if (status !== "cancelled" && status !== "pending" && !order.stockDeducted) {
      // e.g. admin manually marks an unpaid Stripe order as paid/shipped
      await Promise.all(order.items.map(i => Product.updateOne({ id: i.productId }, { $inc: { stock: -i.qty } })));
      order.stockDeducted = true;
    } else if (order.status === "cancelled" && status !== "cancelled" && !order.stockDeducted && order.paymentMethod === "manual") {
      await Promise.all(order.items.map(i => Product.updateOne({ id: i.productId }, { $inc: { stock: -i.qty } })));
      order.stockDeducted = true;
    }
    if (status === "paid" && !order.paidAt) order.paidAt = new Date();
    const previous = order.status;
    order.status = status; await order.save();
    const notify = req.body?.notify !== false;
    if (notify && previous !== status && ["paid", "shipped", "delivered", "cancelled"].includes(status)) sendOrderEmail(order, status);
    res.json(order);
  } catch (e) {
    if (e.name === "CastError") return res.status(404).json({ error: "Order not found" });
    next(e);
  }
});

// ---- Users
router.get("/users", async (req, res, next) => {
  try { res.json((await User.find().sort({ createdAt: -1 }).limit(500)).map(u => u.toSafe())); } catch (e) { next(e); }
});

router.patch("/users/:id/role", async (req, res, next) => {
  try {
    const { role } = req.body || {};
    if (!["customer", "admin"].includes(role)) return res.status(400).json({ error: "Invalid role." });
    if (String(req.user._id) === req.params.id) return res.status(400).json({ error: "You can't change your own role." });
    const u = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!u) return res.status(404).json({ error: "User not found" });
    res.json(u.toSafe());
  } catch (e) {
    if (e.name === "CastError") return res.status(404).json({ error: "User not found" });
    next(e);
  }
});

// ---- Messages & subscribers
router.get("/messages", async (req, res, next) => {
  try { res.json(await Message.find().sort({ createdAt: -1 }).limit(200)); } catch (e) { next(e); }
});
router.get("/subscribers", async (req, res, next) => {
  try { res.json(await Subscriber.find().sort({ createdAt: -1 }).limit(1000)); } catch (e) { next(e); }
});

module.exports = router;
