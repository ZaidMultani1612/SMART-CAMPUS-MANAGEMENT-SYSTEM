const path = require('path');
const fs = require('fs');
const multer = require('multer');
const {
  Subject,
  Assignment,
  AssignmentSubmission,
  Department,
  UserModel
} = require('../models/collections');
const { nextId } = require('../models/Counter');
const { NotificationService } = require('../models/Notification');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, byId } = require('../utils/serialize');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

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
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter
});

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

    const subject = await Subject.findOne({ id: Number(subject_id) }).lean();
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    if (req.user.role === 'faculty' && subject.faculty_id !== facultyId) {
      return res.status(403).json({
        success: false,
        message: 'You can only publish assignments for subjects assigned to you.'
      });
    }

    const assignmentId = await nextId('assignments');
    await Assignment.create({
      id: assignmentId,
      title: title.trim(),
      description: description ? description.trim() : null,
      subject_id: Number(subject_id),
      faculty_id: facultyId,
      department_id: subject.department_id,
      due_date,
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
      assignmentId
    });
  } catch (error) {
    console.error('createAssignment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getFacultyAssignments = async (req, res) => {
  try {
    const facultyId = req.user.id;
    const assignments = await Assignment.find({ faculty_id: facultyId }).sort({ created_at: -1 }).lean();
    const subjects = await Subject.find({ id: { $in: assignments.map((a) => a.subject_id) } }).lean();
    const depts = await Department.find({ id: { $in: assignments.map((a) => a.department_id) } }).lean();
    const submissions = await AssignmentSubmission.find({
      assignment_id: { $in: assignments.map((a) => a.id) }
    }).lean();
    const sMap = byId(subjects);
    const dMap = byId(depts);

    const rows = assignments.map((a) => {
      const subs = submissions.filter((s) => s.assignment_id === a.id);
      const subj = sMap[a.subject_id];
      const dept = dMap[a.department_id];
      return {
        ...toPlain(a),
        subject_name: subj ? subj.subject_name : null,
        subject_code: subj ? subj.subject_code : null,
        department_name: dept ? dept.department_name : null,
        submission_count: subs.length,
        reviewed_count: subs.filter((s) => s.status === 'Reviewed').length
      };
    });

    return res.status(200).json({
      success: true,
      assignments: rows
    });
  } catch (error) {
    console.error('getFacultyAssignments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getAssignmentSubmissions = async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id, 10);
    const assignment = await Assignment.findOne({ id: assignmentId }).lean();
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const submissions = await AssignmentSubmission.find({ assignment_id: assignmentId })
      .sort({ submission_date: -1 })
      .lean();
    const students = await UserModel.find({ id: { $in: submissions.map((s) => s.student_id) } })
      .select('id full_name student_id email')
      .lean();
    const stMap = byId(students);

    const rows = submissions.map((sub) => {
      const u = stMap[sub.student_id];
      return {
        submission_id: sub.id,
        assignment_id: sub.assignment_id,
        student_id: sub.student_id,
        file_path: sub.file_path,
        file_name: sub.file_name,
        submission_date: sub.submission_date,
        status: sub.status,
        marks: sub.marks,
        faculty_feedback: sub.faculty_feedback,
        student_name: u ? u.full_name : null,
        student_roll_number: u ? u.student_id : null,
        student_email: u ? u.email : null
      };
    });

    return res.status(200).json({
      success: true,
      assignment: toPlain(assignment),
      submissions: rows
    });
  } catch (error) {
    console.error('getAssignmentSubmissions error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const submitAssignment = async (req, res) => {
  try {
    const studentId = req.user.id;
    const assignmentId = parseInt(req.params.id, 10);

    const assignment = await Assignment.findOne({ id: assignmentId }).lean();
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

    const existing = await AssignmentSubmission.findOne({ assignment_id: assignmentId, student_id: studentId });
    if (existing) {
      existing.file_path = filePath;
      existing.file_name = fileName;
      existing.submission_date = new Date();
      existing.status = 'Submitted';
      await existing.save();
    } else {
      await AssignmentSubmission.create({
        id: await nextId('assignment_submissions'),
        assignment_id: assignmentId,
        student_id: studentId,
        file_path: filePath,
        file_name: fileName,
        submission_date: new Date(),
        status: 'Submitted'
      });
    }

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

const reviewSubmission = async (req, res) => {
  try {
    const submissionId = parseInt(req.params.submissionId, 10);
    const { marks, faculty_feedback } = req.body;

    const submission = await AssignmentSubmission.findOne({ id: submissionId }).lean();
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission record not found.' });
    }

    const assignment = await Assignment.findOne({ id: submission.assignment_id }).lean();
    if (req.user.role === 'faculty' && assignment.faculty_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only review submissions for your own assignments.'
      });
    }

    await AssignmentSubmission.updateOne(
      { id: submissionId },
      {
        $set: {
          marks: marks !== undefined ? Number(marks) : null,
          faculty_feedback: faculty_feedback || null,
          status: 'Reviewed'
        }
      }
    );

    await NotificationService.create({
      userId: submission.student_id,
      title: 'Assignment Graded',
      message: `Your submission for "${assignment.title}" has been reviewed. Marks: ${marks ?? 'N/A'}.`,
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
