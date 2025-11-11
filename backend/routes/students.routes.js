const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const { getAllStudents, addStudent } = require("../controllers/student.controller");

router.get("/", auth, role(["admin", "teacher"]), getAllStudents);
router.post("/", auth, role(["admin"]), addStudent);

module.exports = router;
