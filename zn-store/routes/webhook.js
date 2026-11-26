// ZN STORE - Stripe webhook (needs the RAW body, so it is mounted before express.json)
const express = require("express");
const router = express.Router();
const { stripe, markPaid, markExpired } = require("../utils/payments");

router.post("/", express.raw({ type: "application/json" }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(400).send("Webhook not configured");
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Webhook signature failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  try {
    const s = event.data.object;
    const orderId = s.metadata?.orderId;
    if (orderId && (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded")) {
      if (s.payment_status === "paid") await markPaid(orderId, s.id);
    } else if (orderId && (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed")) {
      await markExpired(orderId, s.id);
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Webhook handling failed:", err);
    res.status(500).send("Webhook handler error"); // Stripe will retry
  }
});

module.exports = router;
