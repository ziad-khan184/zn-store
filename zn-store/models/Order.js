const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderNo: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  customer: {
    name: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true }
  },
  items: [{ productId: Number, name: String, size: String, qty: Number, price: Number, image: String }],
  subtotal: Number,
  shipping: Number,
  total: Number,
  status: { type: String, enum: ["pending", "paid", "shipped", "delivered", "cancelled"], default: "pending" },
  paymentMethod: { type: String, enum: ["stripe", "manual"], default: "manual" },
  stripeSessionId: { type: String, index: true, sparse: true },
  paidAt: { type: Date },
  stockDeducted: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
