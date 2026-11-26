const router = require("express").Router();
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect, optionalAuth } = require("../middleware/auth");
const { stripe, markPaid } = require("../utils/payments");
const { sendOrderEmail } = require("../utils/mailer");
const { rateLimit } = require("../middleware/rateLimit");

// Take stock only if enough is left; undo everything if any item fails
async function reserveStock(lines) {
  const done = [];
  for (const l of lines) {
    const r = await Product.updateOne({ id: l.productId, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
    if (!r.modifiedCount) {
      await Promise.all(done.map(d => Product.updateOne({ id: d.productId }, { $inc: { stock: d.qty } })));
      return l;
    }
    done.push(l);
  }
  return null;
}

const isEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const clean = (s, max = 500) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, max);
const cents = (n) => Math.round(n * 100);

// Place an order (guest or logged-in). With Stripe configured, returns a checkoutUrl to pay.
router.post("/", rateLimit("orders", 20, 60 * 60e3), optionalAuth, async (req, res, next) => {
  try {
    const { customer, items } = req.body || {};
    if (!customer || !clean(customer.name) || !isEmail(customer.email) || !clean(customer.address))
      return res.status(400).json({ error: "Please provide a valid name, email and address." });
    if (!Array.isArray(items) || items.length === 0 || items.length > 50)
      return res.status(400).json({ error: "Your cart is empty." });

    const ids = items.map(i => Number(i.id));
    const products = await Product.find({ id: { $in: ids } });
    let subtotal = 0; const lines = [];
    for (const it of items) {
      const p = products.find(x => x.id === Number(it.id));
      if (!p) return res.status(400).json({ error: `Invalid product id ${it.id}` });
      const size = it.size || p.sizes[0];
      if (!p.sizes.includes(size)) return res.status(400).json({ error: `Invalid size for ${p.name}` });
      const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
      if (p.stock < qty) return res.status(400).json({ error: `${p.name} is out of stock.` });
      subtotal += p.price * qty; // prices always from the database
      lines.push({ productId: p.id, name: p.name, size, qty, price: p.price, image: p.image });
    }
    subtotal = Math.round(subtotal * 100) / 100;
    const shipping = subtotal >= 150 ? 0 : 9;
    const order = await Order.create({
      orderNo: "ZN-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
      user: req.user?._id || null,
      customer: { name: clean(customer.name, 100), email: customer.email.trim().toLowerCase(), address: clean(customer.address, 300) },
      items: lines, subtotal, shipping, total: subtotal + shipping,
      paymentMethod: stripe ? "stripe" : "manual",
      stockDeducted: !stripe
    });

    if (!stripe) {
      // No Stripe keys: order is saved as "pending" (pay on delivery / manual)
      const failed = await reserveStock(lines);
      if (failed) {
        await Order.deleteOne({ _id: order._id });
        return res.status(409).json({ error: `Sorry, ${failed.name} just sold out. Please update your bag.` });
      }
      sendOrderEmail(order, "confirmed");
      return res.status(201).json({ message: "Order placed successfully", order });
    }

    const base = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    const line_items = lines.map(l => ({
      quantity: l.qty,
      price_data: {
        currency: "usd",
        unit_amount: cents(l.price),
        product_data: { name: `${l.name} (${l.size})`, images: /^https:\/\//.test(l.image) ? [l.image] : [] }
      }
    }));
    if (shipping) line_items.push({ quantity: 1, price_data: { currency: "usd", unit_amount: cents(shipping), product_data: { name: "Shipping" } } });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items,
        customer_email: order.customer.email,
        client_reference_id: String(order._id),
        metadata: { orderId: String(order._id), orderNo: order.orderNo },
        success_url: `${base}/?paid={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/?canceled=${order.orderNo}`,
        expires_at: Math.floor(Date.now() / 1000) + 60 * 60 // 1 hour
      });
      order.stripeSessionId = session.id; await order.save();
      res.status(201).json({ checkoutUrl: session.url, orderNo: order.orderNo });
    } catch (err) {
      order.status = "cancelled"; await order.save();
      console.error("Stripe error:", err.message);
      res.status(502).json({ error: "Payment service is unavailable right now. Please try again." });
    }
  } catch (e) { next(e); }
});

// Called when the customer returns from Stripe: confirms payment and returns the order
router.get("/confirm", async (req, res, next) => {
  try {
    if (!stripe) return res.status(400).json({ error: "Payments are not enabled." });
    const id = String(req.query.session_id || "");
    if (!id.startsWith("cs_")) return res.status(400).json({ error: "Invalid payment session." });
    const session = await stripe.checkout.sessions.retrieve(id);
    const orderId = session.metadata?.orderId;
    if (!orderId) return res.status(404).json({ error: "Order not found." });
    const order = session.payment_status === "paid" ? await markPaid(orderId, session.id) : await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: "Order not found." });
    res.json({ paid: order.status !== "pending" && order.status !== "cancelled", order });
  } catch (e) {
    if (e.type === "StripeInvalidRequestError") return res.status(400).json({ error: "Invalid payment session." });
    next(e);
  }
});

// Logged-in user's order history
router.get("/my", protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50)); }
  catch (e) { next(e); }
});

module.exports = router;
