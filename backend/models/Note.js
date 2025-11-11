const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: "" },        // text notes
  file: { type: String, default: "" },               // path for uploaded file (e.g., /uploads/xxx.pdf)
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class" }, // which class the note belongs to
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // teacher user
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Note", noteSchema);
