const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const teacherCtrl = require("../controllers/teacher.controller");
const upload = require("../middleware/upload");
const User = require("../models/User"); // For fetching student details

// All teacher routes require auth and role teacher (or admin if you want admins to call)
router.use(auth);
router.use(role(["teacher", "admin"])); // allow admin too if needed

// ======================
// 📘 CLASS MANAGEMENT
// ======================

// Get all classes assigned to teacher
router.get("/classes", teacherCtrl.getMyClasses);

// Get all students in a class
router.get("/classes/:classId/students", teacherCtrl.getClassStudents);

// Create a new class
router.post("/classes", teacherCtrl.createClass);

// ======================
// 🧾 ATTENDANCE MANAGEMENT
// ======================

// Mark attendance for a class
router.post("/classes/:classId/attendance", teacherCtrl.markAttendance);

// Get attendance for a class
router.get("/classes/:classId/attendance", teacherCtrl.getAttendanceForClass);

// ======================
// 🗒️ NOTES MANAGEMENT
// ======================

// Upload a note (with file)
router.post(
  "/classes/:classId/notes",
  upload.single("file"),
  teacherCtrl.uploadNote
);

// Get all notes uploaded by teacher
router.get("/notes", teacherCtrl.getMyNotes);

// ======================
// 👩‍🎓 STUDENT MANAGEMENT
// ======================

/**
 * ✅ Get all pending students awaiting teacher approval
 */
router.get("/pending-students", async (req, res) => {
  try {
    const pendingStudents = await User.find({
      role: "student",
      isApproved: false,
    }).select("name email createdAt");

    res.json(pendingStudents);
  } catch (err) {
    console.error("Pending students fetch error:", err);
    res.status(500).json({ message: "Failed to fetch pending students" });
  }
});

/**
 * ✅ Approve a specific student by ID
 */
router.put("/approve-student/:id", async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student)
      return res.status(404).json({ message: "Student not found" });

    if (student.role !== "student")
      return res.status(400).json({ message: "User is not a student" });

    student.isApproved = true;
    await student.save();

    res.json({ message: "Student approved successfully" });
  } catch (err) {
    console.error("Approve student error:", err);
    res.status(500).json({ message: "Failed to approve student" });
  }
});

/**
 * ✅ Get all approved students
 */
router.get("/approved-students", async (req, res) => {
  try {
    const approvedStudents = await User.find({
      role: "student",
      isApproved: true,
    }).select("name email createdAt progress marks attendance");

    res.json(approvedStudents);
  } catch (err) {
    console.error("Approved students fetch error:", err);
    res.status(500).json({ message: "Failed to fetch approved students" });
  }
});

/**
 * ✅ Get full details of a specific student
 * Includes marks, progress, and attendance
 */
router.get("/student/:id", async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select(
      "name email role progress marks attendance createdAt isApproved"
    );

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (student.role !== "student") {
      return res.status(400).json({ message: "User is not a student" });
    }

    // ✅ Return structured response
    res.json({
      id: student._id,
      name: student.name,
      email: student.email,
      progress: student.progress || 0,
      marks: student.marks?.length ? student.marks : [],
      attendance: student.attendance?.length ? student.attendance : [],
      registeredAt: student.createdAt,
      isApproved: student.isApproved,
    });
  } catch (err) {
    console.error("Get student details error:", err);
    res.status(500).json({ message: "Failed to fetch student details" });
  }
});

// ======================
// 🧠 OPTIONAL EXTRA FEATURES
// ======================

/**
 * ✅ Update student progress
 */
router.put("/student/:id/progress", async (req, res) => {
  try {
    const { progress } = req.body;
    const student = await User.findById(req.params.id);

    if (!student) return res.status(404).json({ message: "Student not found" });
    if (student.role !== "student")
      return res.status(400).json({ message: "User is not a student" });

    student.progress = progress || student.progress;
    await student.save();

    res.json({ message: "Progress updated successfully" });
  } catch (err) {
    console.error("Update progress error:", err);
    res.status(500).json({ message: "Failed to update progress" });
  }
});

/**
 * ✅ Update student marks
 */
router.put("/student/:id/marks", async (req, res) => {
  try {
    const { marks } = req.body;
    const student = await User.findById(req.params.id);

    if (!student) return res.status(404).json({ message: "Student not found" });
    if (student.role !== "student")
      return res.status(400).json({ message: "User is not a student" });

    student.marks = marks || student.marks;
    await student.save();

    res.json({ message: "Marks updated successfully" });
  } catch (err) {
    console.error("Update marks error:", err);
    res.status(500).json({ message: "Failed to update marks" });
  }
});

/**
 * ✅ Get student attendance records
 */
router.get("/student/:id/attendance", async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select("attendance");
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (student.role !== "student")
      return res.status(400).json({ message: "User is not a student" });

    res.json(student.attendance || []);
  } catch (err) {
    console.error("Get attendance error:", err);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});

/**
 * ✅ Delete a student (optional)
 */
router.delete("/student/:id", async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student)
      return res.status(404).json({ message: "Student not found" });

    if (student.role !== "student")
      return res.status(400).json({ message: "User is not a student" });

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error("Delete student error:", err);
    res.status(500).json({ message: "Failed to delete student" });
  }
});

/**
 * ✅ Search approved students by name/email
 */
router.get("/search-students", async (req, res) => {
  try {
    const { query } = req.query;
    const students = await User.find({
      role: "student",
      isApproved: true,
      $or: [
        { name: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    }).select("name email progress marks attendance createdAt");

    res.json(students);
  } catch (err) {
    console.error("Search students error:", err);
    res.status(500).json({ message: "Failed to search students" });
  }
});

module.exports = router;
