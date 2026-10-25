const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { query } = require('../config/mysql');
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

    // Verify subject and get department
    const [subject] = await query('SELECT * FROM subjects WHERE id = ?', [subject_id]);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    if (req.user.role === 'faculty' && subject.faculty_id !== facultyId) {
      return res.status(403).json({
        success: false,
        message: 'You can only publish assignments for subjects assigned to you.'
      });
    }

    const sql = `
      INSERT INTO assignments (title, description, subject_id, faculty_id, department_id, due_date, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Active')
    `;
    const result = await query(sql, [
      title.trim(),
      description ? description.trim() : null,
      subject_id,
      facultyId,
      subject.department_id,
      due_date
    ]);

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
      assignmentId: result.insertId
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

    const sql = `
      SELECT 
        a.*,
        s.subject_name, s.subject_code,
        d.department_name,
        COUNT(sub.id) as submission_count,
        SUM(CASE WHEN sub.status = 'Reviewed' THEN 1 ELSE 0 END) as reviewed_count
      FROM assignments a
      JOIN subjects s ON a.subject_id = s.id
      JOIN departments d ON a.department_id = d.id
      LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id
      WHERE a.faculty_id = ?
      GROUP BY a.id, s.subject_name, s.subject_code, d.department_name
      ORDER BY a.created_at DESC
    `;
    const assignments = await query(sql, [facultyId]);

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
    const assignmentId = parseInt(req.params.id, 10);

    const [assignment] = await query('SELECT * FROM assignments WHERE id = ?', [assignmentId]);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const sql = `
      SELECT 
        sub.id as submission_id,
        sub.assignment_id,
        sub.student_id,
        sub.file_path,
        sub.file_name,
        sub.submission_date,
        sub.status,
        sub.marks,
        sub.faculty_feedback,
        u.full_name as student_name,
        u.student_id as student_roll_number,
        u.email as student_email
      FROM assignment_submissions sub
      JOIN users u ON sub.student_id = u.id
      WHERE sub.assignment_id = ?
      ORDER BY sub.submission_date DESC
    `;
    const submissions = await query(sql, [assignmentId]);

    return res.status(200).json({
      success: true,
      assignment,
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
    const assignmentId = parseInt(req.params.id, 10);

    const [assignment] = await query('SELECT * FROM assignments WHERE id = ?', [assignmentId]);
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

    const sql = `
      INSERT INTO assignment_submissions (assignment_id, student_id, file_path, file_name, submission_date, status)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, 'Submitted')
      ON DUPLICATE KEY UPDATE 
        file_path = VALUES(file_path),
        file_name = VALUES(file_name),
        submission_date = CURRENT_TIMESTAMP,
        status = 'Submitted'
    `;
    await query(sql, [assignmentId, studentId, filePath, fileName]);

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
    const submissionId = parseInt(req.params.submissionId, 10);
    const { marks, faculty_feedback } = req.body;

    const [submission] = await query(
      `SELECT sub.*, a.title as assignment_title, a.faculty_id
       FROM assignment_submissions sub
       JOIN assignments a ON sub.assignment_id = a.id
       WHERE sub.id = ?`,
      [submissionId]
    );

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission record not found.' });
    }

    if (req.user.role === 'faculty' && submission.faculty_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only review submissions for your own assignments.'
      });
    }

    const sql = `
      UPDATE assignment_submissions
      SET marks = ?, faculty_feedback = ?, status = 'Reviewed'
      WHERE id = ?
    `;
    await query(sql, [marks !== undefined ? Number(marks) : null, faculty_feedback || null, submissionId]);

    // Send notification to student
    await NotificationService.create({
      userId: submission.student_id,
      title: 'Assignment Graded',
      message: `Your submission for "${submission.assignment_title}" has been reviewed. Marks: ${marks ?? 'N/A'}.`,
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
