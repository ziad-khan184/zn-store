const router = require("express").Router();
const Product = require("../models/Product");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const num = (v) => (v === undefined || v === "" ? null : Number(v));

// GET /api/products?category=&search=&sort=&minPrice=&maxPrice=&sizes=S,M&inStock=1&onSale=1
router.get("/", async (req, res, next) => {
  try {
    const { category, search, sort, sizes, inStock, onSale } = req.query;
    const q = {};
    if (category && category !== "All") q.category = String(category);
    if (search) {
      const rx = new RegExp(escapeRegex(String(search).slice(0, 60)), "i");
      q.$or = [{ name: rx }, { category: rx }, { description: rx }, { badge: rx }];
    }
    const min = num(req.query.minPrice), max = num(req.query.maxPrice);
    if ((min !== null && Number.isFinite(min)) || (max !== null && Number.isFinite(max))) {
      q.price = {};
      if (Number.isFinite(min)) q.price.$gte = min;
      if (Number.isFinite(max)) q.price.$lte = max;
    }
    if (sizes) {
      const list = String(sizes).split(",").map(s => s.trim()).filter(Boolean).slice(0, 20);
      if (list.length) q.sizes = { $in: list };
    }
    if (inStock === "1") q.stock = { $gt: 0 };
    if (onSale === "1") q.oldPrice = { $ne: null, $gt: 0 };
    const sorts = { "price-asc": { price: 1 }, "price-desc": { price: -1 }, rating: { rating: -1 }, newest: { createdAt: -1 } };
    res.json(await Product.find(q).sort(sorts[sort] || { id: 1 }));
  } catch (e) { next(e); }
});

// Filter options: price range + all sizes (with counts)
router.get("/facets", async (req, res, next) => {
  try {
    const [range, sizes] = await Promise.all([
      Product.aggregate([{ $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } }]),
      Product.aggregate([{ $unwind: "$sizes" }, { $group: { _id: "$sizes", n: { $sum: 1 } } }])
    ]);
    const order = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
    const rank = s => { const i = order.indexOf(s); return i >= 0 ? i : isNaN(s) ? 100 : 200 + Number(s); };
    res.json({
      minPrice: Math.floor(range[0]?.min || 0), maxPrice: Math.ceil(range[0]?.max || 0),
      sizes: sizes.sort((a, b) => rank(a._id) - rank(b._id) || String(a._id).localeCompare(b._id)).map(s => ({ size: s._id, count: s.n }))
    });
  } catch (e) { next(e); }
});

// Search suggestions: GET /api/products/suggest?q=tee
router.get("/suggest", async (req, res, next) => {
  try {
    const term = String(req.query.q || "").trim().slice(0, 60);
    if (term.length < 1) return res.json({ products: [], categories: [] });
    const rx = new RegExp(escapeRegex(term), "i");
    const starts = new RegExp("^" + escapeRegex(term), "i");
    const found = await Product.find({ $or: [{ name: rx }, { category: rx }, { description: rx }] })
      .select("id name category price oldPrice image").limit(20);
    // rank: name starts with term > word in name starts with term > other matches
    const word = new RegExp("\\b" + escapeRegex(term), "i");
    const score = p => (starts.test(p.name) ? 0 : word.test(p.name) ? 1 : rx.test(p.name) ? 2 : 3);
    const products = found.sort((a, b) => score(a) - score(b)).slice(0, 6);
    const categories = ["Men", "Women", "Accessories"].filter(c => rx.test(c));
    res.json({ products, categories });
  } catch (e) { next(e); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(404).json({ error: "Product not found" });
    const p = await Product.findOne({ id });
    if (!p) return res.status(404).json({ error: "Product not found" });
    res.json(p);
  } catch (e) { next(e); }
});

module.exports = router;
