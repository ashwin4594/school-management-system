const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const studentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rollNo: { type: String, required: true, unique: true },
  class: { type: Schema.Types.ObjectId, ref: 'Class' },
  section: { type: String },
  dob: Date,
  parentContact: { name: String, phone: String, email: String },
  address: String,
  admissionDate: Date,
});

module.exports = mongoose.model('StudentProfile', studentSchema);
