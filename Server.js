const express = require("express");
const app = express();
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

require("./model/connection"); // Make sure this connects to your MongoDB
const User = require("./model/schema"); // User schema
const SharedItem = require("./model/SharedItem"); // Shared item schema

const JWT_SECRET = "bit123$@";
const PORT = 5050;

// Middleware
app.use(cors());
app.use(express.json());
app.use(cors());


// JWT token verification
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ message: "No token provided" });

  const token = authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Invalid token format" });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid or expired token" });
    req.user = user;
    next();
  });
}

// Register User
app.post("/post", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) return res.status(400).json({ message: "Email and password are required" });

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      email,
      password: hashedPassword,
      cart: []
    });

    await newUser.save();
    res.json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error inserting user data", error: error.message });
  }
});

// Login User
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid password" });

    const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1h" });

    res.json({ message: "Login successful", token });
  } catch (error) {
    res.status(500).json({ message: "Error logging in", error: error.message });
  }
});

// Add item to cart
app.post("/cart/add", verifyToken, async (req, res) => {
  try {
    const { name, price, image, color, size, quantity } = req.body;

    if (!name || !price) return res.status(400).json({ message: "Product name and price are required" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const itemIndex = user.cart.findIndex(item => item.name === name && item.color === color && item.size === size);

    if (itemIndex > -1) {
      user.cart[itemIndex].quantity += quantity || 1;
    } else {
      user.cart.push({
        name,
        price,
        image: image || null,
        color: color || null,
        size: size || null,
        quantity: quantity || 1
      });
    }

    await user.save();
    res.json({ message: "Item added to cart", cart: user.cart });
  } catch (error) {
    res.status(500).json({ message: "Error adding to cart", error: error.message });
  }
});

// Get cart
app.get("/cart", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("cart");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "Cart retrieved successfully", cart: user.cart });
  } catch (error) {
    res.status(500).json({ message: "Error retrieving cart", error: error.message });
  }
});

// Remove item from cart
app.delete("/cart/remove/:name", verifyToken, async (req, res) => {
  try {
    const { name } = req.params;

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.cart = user.cart.filter(item => item.name !== name);
    await user.save();

    res.json({ message: "Item removed from cart", cart: user.cart });
  } catch (error) {
    res.status(500).json({ message: "Error removing from cart", error: error.message });
  }
});

// Save item and generate shareable link
app.post("/cart/addshare", async (req, res) => {
  try {
    const { name, price, image, color, size, quantity, customText, uploadedImage } = req.body;

    if (!name || !price) return res.status(400).json({ message: "Product name and price are required" });

    const item = new SharedItem({
      name,
      price,
      image: image || uploadedImage || null,
      color: color || null,
      size: size || null,
      quantity: quantity || 1,
      customText: customText || null,
      uploadedImage: uploadedImage || null
    });

    const savedItem = await item.save();
    const shareLink = `${req.protocol}://${req.get("host")}/cart/share/${savedItem._id}`;

    res.json({ success: true, link: shareLink, item: savedItem });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get shared item by ID
app.get("/cart/share/:id", async (req, res) => {
  try {
    const item = await SharedItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });

    res.json({ success: true, item });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ Get all shared items
app.get("/cart/shareditems", async (req, res) => {
  try {
    const items = await SharedItem.find().sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) {
    console.error("Error fetching shared items:", error);
    res.status(500).json({ success: false, error: "Server error while fetching shared items" });
  }
});

// ✅ Delete a shared item by ID
app.delete("/cart/shareditems/:id", async (req, res) => {
  try {
    const deletedItem = await SharedItem.findByIdAndDelete(req.params.id);
    if (!deletedItem) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }
    res.json({ success: true, message: "Item deleted successfully" });
  } catch (error) {
    console.error("Error deleting shared item:", error);
    res.status(500).json({ success: false, error: "Server error while deleting item" });
  }
});



// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
