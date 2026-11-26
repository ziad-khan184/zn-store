const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ["Men", "Women", "Accessories"] },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, default: null },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  badge: { type: String, default: "" },
  image: { type: String, required: true },          // main / cover photo
  images: [{ type: String }],                        // extra gallery photos
  sizes: [{ type: String }],
  description: { type: String, default: "" },
  stock: { type: Number, default: 100, min: 0 }
}, { timestamps: true });

productSchema.set("toJSON", { transform: (_, r) => { delete r._id; delete r.__v; return r; } });
module.exports = mongoose.model("Product", productSchema);
