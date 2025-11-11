const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const upload = require("../middleware/upload");
const path = require("path");
const User = require("../models/User");
const { getMe, updateMe } = require("../controllers/user.controller");

// =============================
// Admin: Get all users
// =============================
router.get("/", auth, role(["admin"]), async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// =============================
// Profile Routes
// =============================
router.get("/me", auth, getMe);
router.put("/me", auth, updateMe);

// =============================
// Upload Profile Picture
// =============================
router.post("/upload", auth, upload.single("image"), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Save image path in DB
    user.profile_picture = `/uploads/${req.file.filename}`;
    await user.save();

    res.json({
      message: "Profile picture updated",
      profile_picture: user.profile_picture,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// =============================
// Serve Uploaded Images
// =============================
router.get("/uploads/:filename", (req, res) => {
  const filePath = path.join(__dirname, "../uploads", req.params.filename);
  res.sendFile(filePath);
});

module.exports = router;
