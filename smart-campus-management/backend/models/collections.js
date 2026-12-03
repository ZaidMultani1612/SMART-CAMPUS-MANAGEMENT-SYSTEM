const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  department_name: { type: String, required: true },
  department_code: { type: String, required: true, unique: true },
  description: { type: String, default: null },
  head_of_department: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  full_name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, default: null },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['student', 'faculty', 'admin'], required: true },
  department_id: { type: Number, default: null },
  student_id: { type: String, default: null },
  faculty_id: { type: String, default: null },
  semester: { type: Number, default: null },
  avatar: { type: String, default: null },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

userSchema.index({ student_id: 1 }, { unique: true, sparse: true });
userSchema.index({ faculty_id: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, department_id: 1 });

const subjectSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  subject_name: { type: String, required: true },
  subject_code: { type: String, required: true, unique: true },
  department_id: { type: Number, required: true },
  semester: { type: Number, required: true },
  faculty_id: { type: Number, default: null },
  created_at: { type: Date, default: Date.now }
});

const attendanceSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  student_id: { type: Number, required: true },
  subject_id: { type: Number, required: true },
  faculty_id: { type: Number, required: true },
  attendance_date: { type: String, required: true },
  status: { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' },
  created_at: { type: Date, default: Date.now }
});

attendanceSchema.index({ student_id: 1, subject_id: 1, attendance_date: 1 }, { unique: true });

const assignmentSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: null },
  subject_id: { type: Number, required: true },
  faculty_id: { type: Number, required: true },
  department_id: { type: Number, required: true },
  due_date: { type: Date, required: true },
  status: { type: String, enum: ['Active', 'Closed'], default: 'Active' },
  created_at: { type: Date, default: Date.now }
});

const submissionSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  assignment_id: { type: Number, required: true },
  student_id: { type: Number, required: true },
  file_path: { type: String, default: null },
  file_name: { type: String, default: null },
  submission_date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Pending', 'Submitted', 'Reviewed'], default: 'Submitted' },
  marks: { type: Number, default: null },
  faculty_feedback: { type: String, default: null }
});

submissionSchema.index({ assignment_id: 1, student_id: 1 }, { unique: true });

const eventSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: null },
  event_date: { type: String, required: true },
  event_time: { type: String, required: true },
  venue: { type: String, required: true },
  organizer_id: { type: Number, required: true },
  department_id: { type: Number, default: null },
  maximum_participants: { type: Number, default: 100 },
  created_at: { type: Date, default: Date.now }
});

const eventRegSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  event_id: { type: Number, required: true },
  student_id: { type: Number, required: true },
  registration_date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Registered', 'Cancelled'], default: 'Registered' }
});

eventRegSchema.index({ event_id: 1, student_id: 1 }, { unique: true });

const announcementSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  author_id: { type: Number, required: true },
  department_id: { type: Number, default: null },
  priority: { type: String, enum: ['Normal', 'Important', 'Urgent'], default: 'Normal' },
  published_at: { type: Date, default: Date.now }
});

const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const Subject = mongoose.models.Subject || mongoose.model('Subject', subjectSchema);
const Attendance = mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
const Assignment = mongoose.models.Assignment || mongoose.model('Assignment', assignmentSchema);
const AssignmentSubmission = mongoose.models.AssignmentSubmission || mongoose.model('AssignmentSubmission', submissionSchema);
const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
const EventRegistration = mongoose.models.EventRegistration || mongoose.model('EventRegistration', eventRegSchema);
const Announcement = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);

module.exports = {
  Department,
  UserModel,
  Subject,
  Attendance,
  Assignment,
  AssignmentSubmission,
  Event,
  EventRegistration,
  Announcement
};
