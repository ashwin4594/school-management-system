// backend/models/User.js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["admin", "teacher", "student", "parent"],
      default: "student",
    },

    isApproved: {
      type: Boolean,
      default: false,
    },

    // ✅ NEW: Parent-Child Relationship
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // only for students linked to a parent
    },

    // ✅ Optional student data for dashboard
    progress: {
      type: Number,
      default: 0, // 0-100
    },

    marks: [
      {
        subject: { type: String },
        score: { type: Number },
      },
    ],

    attendance: {
      present: { type: Number, default: 0 },
      absent: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
