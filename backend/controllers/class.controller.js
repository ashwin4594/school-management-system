const ClassModel = require("../models/Class");

exports.getClasses = async (req, res) => {
  const classes = await ClassModel.find().populate("classTeacher");
  res.json(classes);
};

exports.addClass = async (req, res) => {
  try {
    const newClass = new ClassModel(req.body);
    await newClass.save();
    res.status(201).json(newClass);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
