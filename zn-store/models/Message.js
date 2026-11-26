const mongoose = require("mongoose");
module.exports = mongoose.model("Message", new mongoose.Schema({
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true },
  message: { type: String, required: true, maxlength: 2000 }
}, { timestamps: true }));
