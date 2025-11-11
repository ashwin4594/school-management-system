const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const { getClasses, addClass } = require("../controllers/class.controller");

router.get("/", auth, role(["admin", "teacher"]), getClasses);
router.post("/", auth, role(["admin"]), addClass);

module.exports = router;
