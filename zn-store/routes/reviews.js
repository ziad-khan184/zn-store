// ZN STORE - product reviews  (mounted at /api/products/:id/reviews)
const router = require("express").Router({ mergeParams: true });
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");

const clean = (s, max = 500) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, max);

// Recalculate a product's average rating + review count
async function recalc(productId) {
  const [agg] = await Review.aggregate([
    { $match: { productId } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }
  ]);
  const update = agg ? { rating: Math.round(agg.avg * 10) / 10, reviewCount: agg.n } : { reviewCount: 0 };
  return Product.findOneAndUpdate({ id: productId }, update, { new: true });
}

// List reviews + star breakdown
router.get("/", async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const [reviews, counts] = await Promise.all([
      Review.find({ productId }).sort({ createdAt: -1 }).limit(100),
      Review.aggregate([{ $match: { productId } }, { $group: { _id: "$rating", n: { $sum: 1 } } }])
    ]);
    const breakdown = [5, 4, 3, 2, 1].map(s => ({ stars: s, n: counts.find(c => c._id === s)?.n || 0 }));
    res.json({ reviews, breakdown });
  } catch (e) { next(e); }
});

// Create or update your own review
router.post("/", protect, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!(await Product.exists({ id: productId }))) return res.status(404).json({ error: "Product not found" });
    const rating = parseInt(req.body?.rating, 10);
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: "Rating must be 1 to 5 stars." });
    const comment = clean(req.body?.comment, 1000);
    if (comment.length < 3) return res.status(400).json({ error: "Please write at least a few words." });
    const verified = !!(await Order.exists({ user: req.user._id, "items.productId": productId, status: { $ne: "cancelled" } }));
    const review = await Review.findOneAndUpdate(
      { productId, user: req.user._id },
      { name: req.user.name, rating, title: clean(req.body?.title, 80), comment, verified },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    const product = await recalc(productId);
    res.status(201).json({ review, product });
  } catch (e) { next(e); }
});

// Delete a review (owner or admin)
router.delete("/:reviewId", protect, async (req, res, next) => {
  try {
    const review = await Review.findOne({ _id: req.params.reviewId, productId: Number(req.params.id) });
    if (!review) return res.status(404).json({ error: "Review not found" });
    if (String(review.user) !== String(req.user._id) && req.user.role !== "admin")
      return res.status(403).json({ error: "You can only delete your own review." });
    await review.deleteOne();
    const product = await recalc(review.productId);
    res.json({ message: "Review deleted", product });
  } catch (e) {
    if (e.name === "CastError") return res.status(404).json({ error: "Review not found" });
    next(e);
  }
});

module.exports = router;
