const mongoose = require("mongoose");

const sharedItemSchema = new mongoose.Schema({
  name: String,
  price: Number,
  image: String,
  color: String,
  size: String,
  quantity: Number,
  customText: String,
  uploadedImage: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("SharedItem", sharedItemSchema);
