const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const { markAttendance, getAttendance, stats } = require("../controllers/attendance.controller");

router.get("/", auth, role(["admin", "teacher"]), getAttendance);
router.post("/", auth, role(["teacher"]), markAttendance);

// stats
router.get("/stats", auth, role(["admin", "teacher"]), stats);

module.exports = router;
