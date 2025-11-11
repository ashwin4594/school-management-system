const Student = require("../models/Student");

exports.getAllStudents = async (req, res) => {
  const students = await Student.find().populate("user");
  res.json(students);
};

exports.addStudent = async (req, res) => {
  try {
    const student = new Student(req.body);
    await student.save();
    res.status(201).json(student);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
