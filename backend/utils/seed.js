require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");

    const adminEmail = "admin@school.com";
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log("⚠️ Admin already exists");
      process.exit(0);
    }

    const hashed = await bcrypt.hash("Admin@123", 10);
    await User.create({
      name: "Admin",
      email: adminEmail,
      password: hashed,
      role: "admin",
      isApproved: true,
    });

    console.log("✅ Admin user created successfully");
    console.log("📧 Email: admin@school.com");
    console.log("🔑 Password: Admin@123");

    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding admin:", err);
    process.exit(1);
  }
})();
