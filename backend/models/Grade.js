const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const gradeSchema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'StudentProfile' },
  subject: { type: Schema.Types.ObjectId, ref: 'Subject' },
  score: Number,
  maxScore: Number,
  term: String, // e.g. "Term 1"
});

module.exports = mongoose.model('Grade', gradeSchema);
