const path = require('path');
const fs = require('fs');
const multer = require('multer');
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Subject = require('../models/Subject');
const { NotificationService } = require('../models/Notification');
const { ActivityLogService } = require('../models/ActivityLog');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const basename = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e4);
    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  }
});

// File filter (PDF, DOCX, ZIP, TXT, PNG, JPG)
const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.docx', '.doc', '.zip', '.rar', '.txt', '.png', '.jpg', '.jpeg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file format. Only PDF, DOCX, ZIP, TXT, and images are permitted.'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter
});

/**
 * @desc    Create new assignment (Faculty only)
 * @route   POST /api/assignments
 * @access  Private (Faculty, Admin)
 */
const createAssignment = async (req, res) => {
  try {
    const { title, description, subject_id, due_date } = req.body;
    const facultyId = req.user.id;

    if (!title || !subject_id || !due_date) {
      return res.status(400).json({
        success: false,
        message: 'Title, subject_id, and due_date are required fields.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(subject_id)) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const subject = await Subject.findById(subject_id);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    if (req.user.role === 'faculty' && String(subject.faculty_id) !== String(facultyId)) {
      return res.status(403).json({
        success: false,
        message: 'You can only publish assignments for subjects assigned to you.'
      });
    }

    const created = await Assignment.create({
      title: title.trim(),
      description: description ? description.trim() : null,
      subject_id,
      faculty_id: facultyId,
      department_id: subject.department_id,
      due_date: new Date(due_date),
      status: 'Active'
    });

    await ActivityLogService.log({
      userId: facultyId,
      userName: req.user.full_name,
      action: 'CREATE_ASSIGNMENT',
      description: `Created assignment "${title}" for ${subject.subject_name}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Assignment published successfully.',
      assignmentId: created._id.toString()
    });
  } catch (error) {
    console.error('createAssignment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get assignments created by faculty
 * @route   GET /api/assignments/faculty
 * @access  Private (Faculty)
 */
const getFacultyAssignments = async (req, res) => {
  try {
    const facultyId = req.user.id;

    const docs = await Assignment.find({ faculty_id: facultyId })
      .populate('subject_id', 'subject_name subject_code')
      .populate('department_id', 'department_name')
      .sort({ created_at: -1 })
      .lean();

    const assignments = await Promise.all(
      docs.map(async (a) => {
        const [submission_count, reviewed_count] = await Promise.all([
          AssignmentSubmission.countDocuments({ assignment_id: a._id }),
          AssignmentSubmission.countDocuments({ assignment_id: a._id, status: 'Reviewed' })
        ]);
        return {
          ...a,
          id: a._id.toString(),
          subject_id: a.subject_id ? a.subject_id._id.toString() : null,
          subject_name: a.subject_id ? a.subject_id.subject_name : '',
          subject_code: a.subject_id ? a.subject_id.subject_code : '',
          department_id: a.department_id ? a.department_id._id.toString() : null,
          department_name: a.department_id ? a.department_id.department_name : '',
          submission_count,
          reviewed_count
        };
      })
    );

    return res.status(200).json({
      success: true,
      assignments
    });
  } catch (error) {
    console.error('getFacultyAssignments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get submissions for a specific assignment (Faculty)
 * @route   GET /api/assignments/:id/submissions
 * @access  Private (Faculty, Admin)
 */
const getAssignmentSubmissions = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const assignment = await Assignment.findById(id).lean();
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const subs = await AssignmentSubmission.find({ assignment_id: id })
      .populate('student_id', 'full_name student_id email')
      .sort({ submission_date: -1 })
      .lean();

    const submissions = subs.map(s => ({
      submission_id: s._id.toString(),
      assignment_id: s.assignment_id.toString(),
      student_id: s.student_id ? s.student_id._id.toString() : null,
      file_path: s.file_path,
      file_name: s.file_name,
      submission_date: s.submission_date,
      status: s.status,
      marks: s.marks,
      faculty_feedback: s.faculty_feedback,
      student_name: s.student_id ? s.student_id.full_name : 'Unknown',
      student_roll_number: s.student_id ? s.student_id.student_id : '',
      student_email: s.student_id ? s.student_id.email : ''
    }));

    return res.status(200).json({
      success: true,
      assignment: { ...assignment, id: assignment._id.toString() },
      submissions
    });
  } catch (error) {
    console.error('getAssignmentSubmissions error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Submit assignment (Student)
 * @route   POST /api/assignments/:id/submit
 * @access  Private (Student)
 */
const submitAssignment = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const assignment = await Assignment.findById(id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    let filePath = null;
    let fileName = null;

    if (req.file) {
      filePath = `uploads/${req.file.filename}`;
      fileName = req.file.originalname;
    } else if (req.body.file_url) {
      filePath = req.body.file_url;
      fileName = 'Online Reference / Document';
    }

    if (!filePath) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a document file or submission link.'
      });
    }

    await AssignmentSubmission.findOneAndUpdate(
      { assignment_id: id, student_id: studentId },
      {
        $set: {
          file_path: filePath,
          file_name: fileName,
          submission_date: new Date(),
          status: 'Submitted'
        }
      },
      { upsert: true, new: true }
    );

    await ActivityLogService.log({
      userId: studentId,
      userName: req.user.full_name,
      action: 'SUBMIT_ASSIGNMENT',
      description: `Submitted work for assignment "${assignment.title}"`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Assignment submitted successfully!'
    });
  } catch (error) {
    console.error('submitAssignment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Review submission (Faculty grades & adds feedback)
 * @route   PUT /api/assignments/submissions/:submissionId/review
 * @access  Private (Faculty, Admin)
 */
const reviewSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { marks, faculty_feedback } = req.body;

    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(404).json({ success: false, message: 'Submission record not found.' });
    }

    const submission = await AssignmentSubmission.findById(submissionId)
      .populate('assignment_id', 'title faculty_id');

    if (!submission || !submission.assignment_id) {
      return res.status(404).json({ success: false, message: 'Submission record not found.' });
    }

    if (req.user.role === 'faculty' && String(submission.assignment_id.faculty_id) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only review submissions for your own assignments.'
      });
    }

    submission.marks = marks !== undefined && marks !== '' ? Number(marks) : null;
    submission.faculty_feedback = faculty_feedback || null;
    submission.status = 'Reviewed';
    await submission.save();

    await NotificationService.create({
      userId: submission.student_id.toString(),
      title: 'Assignment Graded',
      message: `Your submission for "${submission.assignment_id.title}" has been reviewed. Marks: ${marks ?? 'N/A'}.`,
      type: 'assignment'
    });

    return res.status(200).json({
      success: true,
      message: 'Submission reviewed successfully.'
    });
  } catch (error) {
    console.error('reviewSubmission error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  upload,
  createAssignment,
  getFacultyAssignments,
  getAssignmentSubmissions,
  submitAssignment,
  reviewSubmission
};
