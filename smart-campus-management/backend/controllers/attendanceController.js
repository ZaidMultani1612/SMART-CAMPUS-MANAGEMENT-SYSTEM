const { query } = require('../config/mysql');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get eligible students to take attendance for (by department, semester, subject)
 * @route   GET /api/attendance/students
 * @access  Private (Faculty, Admin)
 */
const getStudentsForAttendance = async (req, res) => {
  try {
    const { department_id, semester, subject_id, date } = req.query;

    if (!department_id || !semester) {
      return res.status(400).json({
        success: false,
        message: 'department_id and semester are required query parameters.'
      });
    }

    // Faculty check: ensure faculty belongs to department or is admin
    if (req.user.role === 'faculty' && req.user.department_id !== parseInt(department_id, 10)) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to manage attendance for your own department.'
      });
    }

    // Get list of active students
    const studentsSql = `
      SELECT u.id, u.full_name, u.student_id, u.email, u.semester
      FROM users u
      WHERE u.role = 'student' 
        AND u.department_id = ? 
        AND u.semester = ?
        AND u.status = 'active'
      ORDER BY u.student_id ASC
    `;
    const students = await query(studentsSql, [department_id, semester]);

    // If date and subject_id provided, check if attendance was already recorded
    let recordedMap = {};
    if (subject_id && date) {
      const existingRecords = await query(
        'SELECT student_id, status FROM attendance WHERE subject_id = ? AND attendance_date = ?',
        [subject_id, date]
      );
      existingRecords.forEach(r => {
        recordedMap[r.student_id] = r.status;
      });
    }

    const studentsWithStatus = students.map(s => ({
      ...s,
      status: recordedMap[s.id] || 'Present' // Default to Present for quick convenience
    }));

    return res.status(200).json({
      success: true,
      students: studentsWithStatus,
      isAlreadyRecorded: Object.keys(recordedMap).length > 0
    });
  } catch (error) {
    console.error('getStudentsForAttendance error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Submit or update bulk attendance
 * @route   POST /api/attendance/submit
 * @access  Private (Faculty, Admin)
 */
const submitAttendance = async (req, res) => {
  try {
    const { subject_id, attendance_date, attendance_records } = req.body;
    const facultyId = req.user.id;

    if (!subject_id || !attendance_date || !Array.isArray(attendance_records) || attendance_records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'subject_id, attendance_date, and non-empty attendance_records array are required.'
      });
    }

    // Validate subject exists
    const [subject] = await query('SELECT * FROM subjects WHERE id = ?', [subject_id]);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    // Check faculty authorization for this subject
    if (req.user.role === 'faculty' && subject.faculty_id !== facultyId) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to mark attendance for subjects assigned to you.'
      });
    }

    // Upsert each attendance record to prevent duplicate keys while allowing edits
    for (const record of attendance_records) {
      const studentId = record.student_id;
      const status = ['Present', 'Absent', 'Late'].includes(record.status) ? record.status : 'Present';

      const upsertSql = `
        INSERT INTO attendance (student_id, subject_id, faculty_id, attendance_date, status)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE status = VALUES(status), faculty_id = VALUES(faculty_id)
      `;
      await query(upsertSql, [studentId, subject_id, facultyId, attendance_date, status]);
    }

    await ActivityLogService.log({
      userId: facultyId,
      userName: req.user.full_name,
      action: 'SUBMIT_ATTENDANCE',
      description: `Recorded attendance for "${subject.subject_name}" on ${attendance_date} (${attendance_records.length} students).`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Attendance for ${attendance_records.length} student(s) successfully recorded.`
    });
  } catch (error) {
    console.error('submitAttendance error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get attendance history and dates marked
 * @route   GET /api/attendance/history
 * @access  Private (Faculty, Admin)
 */
const getAttendanceHistory = async (req, res) => {
  try {
    const { subject_id, start_date, end_date } = req.query;

    let sql = `
      SELECT 
        a.attendance_date,
        s.id as subject_id,
        s.subject_name,
        s.subject_code,
        COUNT(a.id) as total_marked,
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
        SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) as late_count,
        f.full_name as faculty_name
      FROM attendance a
      JOIN subjects s ON a.subject_id = s.id
      JOIN users f ON a.faculty_id = f.id
      WHERE 1=1
    `;
    const params = [];

    if (subject_id) {
      sql += ` AND a.subject_id = ?`;
      params.push(subject_id);
    }
    if (start_date) {
      sql += ` AND a.attendance_date >= ?`;
      params.push(start_date);
    }
    if (end_date) {
      sql += ` AND a.attendance_date <= ?`;
      params.push(end_date);
    }
    if (req.user.role === 'faculty') {
      sql += ` AND a.faculty_id = ?`;
      params.push(req.user.id);
    }

    sql += ` GROUP BY a.attendance_date, s.id, s.subject_name, s.subject_code, f.full_name
             ORDER BY a.attendance_date DESC LIMIT 50`;

    const history = await query(sql, params);

    return res.status(200).json({
      success: true,
      history
    });
  } catch (error) {
    console.error('getAttendanceHistory error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStudentsForAttendance,
  submitAttendance,
  getAttendanceHistory
};
