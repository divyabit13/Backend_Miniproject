const mongoose = require("mongoose");

const mongoURL = "mongodb://127.0.0.1:27017/UserData";

mongoose
  .connect(mongoURL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((error) => console.error("❌ MongoDB connection failed:", error.message));

module.exports = mongoose;
