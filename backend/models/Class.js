const mongoose = require("mongoose");

const classSchema = new mongoose.Schema({
  name: { type: String, required: true },
  section: { type: String },
  classTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
   teacherUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
   students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }]
});

module.exports = mongoose.model("Class", classSchema);
