const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rollNo: { type: String, required: true, unique: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class" },
  section: { type: String },
  parentName: { type: String },
  parentContact: { type: String },
});

module.exports = mongoose.model("Student", studentSchema);
