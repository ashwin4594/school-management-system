const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");

// ===== Utility Functions =====
const createAccessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

const createRefreshTokenString = () => crypto.randomBytes(48).toString("hex");

// ===== REGISTER (Multi-role with Teacher Approval) =====
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role)
      return res.status(400).json({ message: "All fields are required" });

    const exists = await User.findOne({ email });
    if (exists)
      return res.status(400).json({ message: "User already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    // Teachers need admin approval before login
    const isApproved = role === "teacher" ? false : true;

    const newUser = new User({
      name,
      email,
      password: hashed,
      role,
      isApproved,
    });

    await newUser.save();

    // Teachers must wait for approval — no tokens yet
    if (role === "teacher") {
      return res.status(201).json({
        message:
          "Teacher registered successfully. Awaiting admin approval before login.",
      });
    }

    // Students / Parents / Admin — issue tokens immediately
    const accessToken = createAccessToken(newUser._id);
    const refreshTokenString = createRefreshTokenString();
    const expiresAt = new Date(
      Date.now() +
        parseInt(process.env.REFRESH_TOKEN_EXPIRES_DAYS || "7") *
          24 *
          60 *
          60 *
          1000
    );

    await RefreshToken.create({
      token: refreshTokenString,
      user: newUser._id,
      expiresAt,
    });

    res.status(201).json({
      message: "User registered successfully",
      accessToken,
      refreshToken: refreshTokenString,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isApproved: newUser.isApproved,
      },
    });
  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ message: "Server error during registration" });
  }
};

// ===== LOGIN (Teacher approval check) =====
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    // Prevent unapproved teachers from logging in
    if (user.role === "teacher" && !user.isApproved) {
      return res.status(403).json({
        message: "Your account is pending admin approval.",
      });
    }

    // Create access + refresh tokens
    const accessToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    const refreshTokenString = crypto.randomBytes(48).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await RefreshToken.create({
      token: refreshTokenString,
      user: user._id,
      expiresAt,
    });

    // ✅ FIXED RESPONSE (frontend expects `accessToken`)
    res.json({
      message: "Login successful",
      accessToken,
      refreshToken: refreshTokenString,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
};

// ===== REFRESH TOKEN =====
exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ message: "Missing refresh token" });

    const dbToken = await RefreshToken.findOne({ token: refreshToken });
    if (!dbToken)
      return res.status(401).json({ message: "Invalid refresh token" });

    if (dbToken.expiresAt < new Date()) {
      await dbToken.deleteOne();
      return res.status(401).json({ message: "Refresh token expired" });
    }

    const accessToken = createAccessToken(dbToken.user);
    return res.json({ accessToken });
  } catch (err) {
    console.error("Refresh Error:", err);
    res.status(500).json({ message: "Server error during refresh" });
  }
};

// ===== LOGOUT =====
exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.deleteOne({ token: refreshToken });
    }
    return res.json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout Error:", err);
    res.status(500).json({ message: "Server error during logout" });
  }
};
