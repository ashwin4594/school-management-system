// backend/routes/auth.routes.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

/* ============================================================
   🧩 REGISTER — Teacher / Student / Admin / Parent
============================================================ */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role: userRole, parentId } = req.body;

    if (!name || !email || !password || !userRole) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    // 🧠 Role-based approval logic
    let isApproved = true;
    if (["teacher", "student", "parent"].includes(userRole)) {
      isApproved = false; // must be approved first
    }

    // ✅ Create user
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role: userRole,
      isApproved,
    });

    // ✅ Link student to parent if provided
    if (userRole === "student" && parentId) {
      const parentExists = await User.findById(parentId);
      if (parentExists && parentExists.role === "parent") {
        newUser.parentId = parentId;
      }
    }

    await newUser.save();

    // 🧠 Role-specific messages
    if (userRole === "teacher") {
      return res.status(201).json({
        message:
          "Teacher registered successfully. Awaiting admin approval before login.",
      });
    }

    if (userRole === "student") {
      return res.status(201).json({
        message:
          "Student registered successfully. Awaiting teacher approval before login.",
      });
    }

    if (userRole === "parent") {
      return res.status(201).json({
        message:
          "Parent registered successfully. Awaiting teacher approval before login.",
      });
    }

    // ✅ Auto-login for admin
    const token = jwt.sign(
      { id: newUser._id, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isApproved: newUser.isApproved,
      },
    });
  } catch (err) {
    console.error("❌ Registration error:", err);
    res.status(500).json({ message: "Server error during registration" });
  }
});

/* ============================================================
   🧠 LOGIN — Verify password + approval status
============================================================ */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ message: "Invalid credentials" });

    // ✅ Password check
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    // 🚫 Approval check
    if (!user.isApproved) {
      let msg = "Your account is pending approval.";
      if (user.role === "teacher")
        msg = "Your account is pending admin approval.";
      if (user.role === "student")
        msg = "Your account is pending teacher approval.";
      if (user.role === "parent")
        msg = "Your account is pending teacher approval.";
      return res.status(403).json({ message: msg });
    }

    // ✅ Generate JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
});

/* ============================================================
   🧾 ADMIN — Manage Teachers
============================================================ */

// Get pending teachers
router.get("/pending-teachers", auth, role(["admin"]), async (req, res) => {
  try {
    const pending = await User.find({
      role: "teacher",
      isApproved: false,
    }).select("name email createdAt");

    res.json(pending);
  } catch (err) {
    console.error("❌ Pending teachers fetch error:", err);
    res.status(500).json({ message: "Failed to fetch pending teachers" });
  }
});

// Approve teacher
router.put("/approve-teacher/:id", auth, role(["admin"]), async (req, res) => {
  try {
    const teacher = await User.findById(req.params.id);
    if (!teacher)
      return res.status(404).json({ message: "Teacher not found" });

    if (teacher.role !== "teacher")
      return res.status(400).json({ message: "User is not a teacher" });

    teacher.isApproved = true;
    await teacher.save();

    res.json({ message: "Teacher approved successfully" });
  } catch (err) {
    console.error("❌ Approve teacher error:", err);
    res.status(500).json({ message: "Failed to approve teacher" });
  }
});

/* ============================================================
   👩‍🏫 TEACHER — Manage Students & Parents
============================================================ */

// Get all pending students & parents
router.get("/pending-students", auth, role(["teacher"]), async (req, res) => {
  try {
    const pending = await User.find({
      role: { $in: ["student", "parent"] },
      isApproved: false,
    }).select("name email role createdAt");

    res.json(pending);
  } catch (err) {
    console.error("❌ Pending students fetch error:", err);
    res.status(500).json({ message: "Failed to fetch pending students" });
  }
});

// Approve student or parent
router.put("/approve-student/:id", auth, role(["teacher"]), async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student)
      return res.status(404).json({ message: "User not found" });

    if (!["student", "parent"].includes(student.role))
      return res.status(400).json({ message: "User is not a student or parent" });

    student.isApproved = true;
    await student.save();

    res.json({ message: `${student.role} approved successfully` });
  } catch (err) {
    console.error("❌ Approve student error:", err);
    res.status(500).json({ message: "Failed to approve student" });
  }
});

/* ============================================================
   📋 APPROVED USERS — Teacher/Admin/Parent Views
============================================================ */
router.get("/approved-students", auth, async (req, res) => {
  try {
    const requester = await User.findById(req.user.id);
    if (!requester) return res.status(404).json({ message: "User not found" });

    // Default filter for teacher/admin
    let filter = {
      role: { $in: ["student", "parent"] },
      isApproved: true,
    };

    // 👇 If logged-in user is a parent, show only their children
    if (requester.role === "parent") {
      filter = { ...filter, parentId: requester._id };
    }

    const approved = await User.find(filter).select(
      "name email role createdAt progress marks attendance parentId"
    );

    res.json(approved);
  } catch (err) {
    console.error("❌ Approved students fetch error:", err);
    res.status(500).json({ message: "Failed to fetch approved students" });
  }
});

module.exports = router;
