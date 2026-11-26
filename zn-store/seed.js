// Seeds products from data/products.json. Run: npm run seed
require("dotenv").config();
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Product = require("./models/Product");

async function seedProducts({ force = false } = {}) {
  const count = await Product.countDocuments();
  if (count > 0 && !force) {
    // add sample gallery photos to existing products that have none
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "products.json"), "utf8"));
    await Promise.all(data.filter(p => p.images?.length).map(p =>
      Product.updateOne({ id: p.id, $or: [{ images: { $exists: false } }, { images: { $size: 0 } }] }, { $set: { images: p.images } })));
    return 0;
  }
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "products.json"), "utf8"));
  if (force) await Product.deleteMany({});
  await Product.insertMany(data);
  return data.length;
}
module.exports = seedProducts;

if (require.main === module) {
  connectDB(process.env.MONGODB_URI)
    .then(() => seedProducts({ force: true }))
    .then(n => { console.log(`✓ Seeded ${n} products`); return mongoose.disconnect(); })
    .catch(e => { console.error(e.message); process.exit(1); });
}
