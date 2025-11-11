const ClassModel = require("../models/Class");
const Attendance = require("../models/Attendance");
const Note = require("../models/Note");
const Student = require("../models/Student");
const User = require("../models/User");

/**
 * ✅ Create a new class by the logged-in teacher
 */
exports.createClass = async (req, res) => {
  try {
    const { name, section } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Class name is required" });
    }

    const newClass = await ClassModel.create({
      name,
      section: section || "",
      teacherUser: req.user._id, // the teacher creating the class
    });

    res.status(201).json(newClass);
  } catch (err) {
    console.error("Error creating class:", err);
    res.status(500).json({ message: "Failed to create class" });
  }
};

/**
 * ✅ Get all classes assigned to the logged-in teacher
 */
exports.getMyClasses = async (req, res) => {
  try {
    const teacherUserId = req.user._id;
    const classes = await ClassModel.find({ teacherUser: teacherUserId }).populate({
      path: "students",
      populate: { path: "user", select: "name email" },
    });
    res.json(classes);
  } catch (err) {
    console.error("Error fetching classes:", err);
    res.status(500).json({ message: "Failed to fetch classes" });
  }
};

/**
 * ✅ Get students for a particular class
 */
exports.getClassStudents = async (req, res) => {
  try {
    const { classId } = req.params;
    const cls = await ClassModel.findById(classId).populate({
      path: "students",
      populate: { path: "user", select: "name email" },
    });

    if (!cls) return res.status(404).json({ message: "Class not found" });
    res.json(cls.students || []);
  } catch (err) {
    console.error("Error fetching class students:", err);
    res.status(500).json({ message: "Failed to fetch students" });
  }
};

/**
 * ✅ Mark attendance for a class for a specific date
 * Body: { date: "YYYY-MM-DD", records: [{ student, status }] }
 */
exports.markAttendance = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { classId } = req.params;
    const { date, records } = req.body;

    if (!classId || !date || !Array.isArray(records)) {
      return res
        .status(400)
        .json({ message: "Missing classId, date, or records" });
    }

    const attendanceDate = new Date(date);

    // Upsert (insert or update existing)
    const attendance = await Attendance.findOneAndUpdate(
      { classId, date: attendanceDate },
      { $set: { records, createdBy: teacherId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json(attendance);
  } catch (err) {
    console.error("Error marking attendance:", err);
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Attendance for this date already exists" });
    }
    res.status(500).json({ message: "Failed to mark attendance" });
  }
};

/**
 * ✅ Get attendance for a class (optionally filter by date)
 * Query: ?date=YYYY-MM-DD
 */
exports.getAttendanceForClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { date } = req.query;
    let query = { classId };
    if (date) query.date = new Date(date);

    const records = await Attendance.find(query)
      .populate("records.student")
      .sort({ date: -1 });

    res.json(records);
  } catch (err) {
    console.error("Error fetching attendance:", err);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
};

/**
 * ✅ Upload a note (file or text)
 * Supports text notes + file uploads via multer
 */
exports.uploadNote = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { classId, title, description } = req.body;

    let filePath = "";
    if (req.file) {
      filePath = `/uploads/${req.file.filename}`; // accessible from frontend
    }

    const note = new Note({
      title: title || "Untitled",
      description: description || "",
      file: filePath,
      classId: classId || null,
      createdBy: teacherId,
    });

    await note.save();
    res.status(201).json(note);
  } catch (err) {
    console.error("Error uploading note:", err);
    res.status(500).json({ message: "Failed to upload note" });
  }
};

/**
 * ✅ Get notes uploaded by the logged-in teacher (optionally by class)
 */
exports.getMyNotes = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { classId } = req.query;

    const filter = { createdBy: teacherId };
    if (classId) filter.classId = classId;

    const notes = await Note.find(filter).sort({ createdAt: -1 });
    res.json(notes);
  } catch (err) {
    console.error("Error fetching notes:", err);
    res.status(500).json({ message: "Failed to fetch notes" });
  }
};
