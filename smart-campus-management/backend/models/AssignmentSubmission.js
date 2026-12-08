const mongoose = require('mongoose');

const assignmentSubmissionSchema = new mongoose.Schema({
  assignment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  file_path: { type: String, default: null },
  file_name: { type: String, default: null },
  submission_date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Pending', 'Submitted', 'Reviewed'], default: 'Submitted' },
  marks: { type: Number, default: null },
  faculty_feedback: { type: String, default: null }
});

assignmentSubmissionSchema.index({ assignment_id: 1, student_id: 1 }, { unique: true });

assignmentSubmissionSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

const AssignmentSubmission =
  mongoose.models.AssignmentSubmission ||
  mongoose.model('AssignmentSubmission', assignmentSubmissionSchema);

module.exports = AssignmentSubmission;
