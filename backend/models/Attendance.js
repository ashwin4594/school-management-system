const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
  date: { type: Date, required: true },
  records: [
    {
      student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
      status: { type: String, enum: ["present","absent","leave"], required: true },
      remark: { type: String, default: "" }
    }
  ],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" } // teacher user who marked
}, { timestamps: true });

// ensure one attendance record per class/date combination (optional unique index)
attendanceSchema.index({ classId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
