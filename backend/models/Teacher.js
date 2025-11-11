const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  employeeId: { type: String, required: true, unique: true },
  subject: { type: String },
  qualification: { type: String },
});

module.exports = mongoose.model("Teacher", teacherSchema);
