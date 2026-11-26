const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
  productId: { type: Number, required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, maxlength: 100 },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, default: "", maxlength: 80 },
  comment: { type: String, required: true, minlength: 3, maxlength: 1000 },
  verified: { type: Boolean, default: false }
}, { timestamps: true });

// one review per customer per product
reviewSchema.index({ productId: 1, user: 1 }, { unique: true });
module.exports = mongoose.model("Review", reviewSchema);
