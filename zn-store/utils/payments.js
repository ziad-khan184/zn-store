// ZN STORE - Stripe helpers
const Stripe = require("stripe");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { sendOrderEmail } = require("./mailer");

const stripe = process.env.STRIPE_SECRET_KEY ? Stripe(process.env.STRIPE_SECRET_KEY) : null;

// Mark an order paid exactly once (safe if webhook and redirect both arrive)
async function markPaid(orderId, sessionId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: "pending", stripeSessionId: sessionId },
    { status: "paid", paidAt: new Date(), stockDeducted: true },
    { new: true }
  );
  if (order) {
    await Promise.all(order.items.map(i => Product.updateOne({ id: i.productId }, { $inc: { stock: -i.qty } })));
    sendOrderEmail(order, "paid"); // only runs once: the update above matches a pending order a single time
  }
  return order || Order.findById(orderId);
}

async function markExpired(orderId, sessionId) {
  return Order.findOneAndUpdate({ _id: orderId, status: "pending", stripeSessionId: sessionId }, { status: "cancelled" }, { new: true });
}

module.exports = { stripe, markPaid, markExpired };
