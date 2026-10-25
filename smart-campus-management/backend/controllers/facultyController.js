const { query } = require('../config/mysql');
const User = require('../models/User');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get faculty dashboard stats and recent data
 * @route   GET /api/faculty/dashboard
 * @access  Private (Faculty)
 */
const getDashboard = async (req, res) => {
  try {
    const facultyId = req.user.id;
    const departmentId = req.user.department_id;

    // 1. Total students in department
    const [stuCount] = await query(
      "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ? AND status = 'active'",
      [departmentId]
    );

    // 2. Assigned subjects count
    const [subCount] = await query(
      'SELECT COUNT(*) as count FROM subjects WHERE faculty_id = ?',
      [facultyId]
    );

    // 3. Active assignments count
    const [assignCount] = await query(
      "SELECT COUNT(*) as count FROM assignments WHERE faculty_id = ? AND status = 'Active'",
      [facultyId]
    );

    // 4. Attendance summary across their subjects
    const [attStats] = await query(
      `SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_records
       FROM attendance
       WHERE faculty_id = ?`,
      [facultyId]
    );
    const totalRecords = Number(attStats?.total_records || 0);
    const presentRecords = Number(attStats?.present_records || 0);
    const avgAttendance = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

    // 5. Recent assignments created
    const recentAssignments = await query(
      `SELECT a.*, s.subject_name, s.subject_code,
              (SELECT COUNT(*) FROM assignment_submissions WHERE assignment_id = a.id) as submissions_count
       FROM assignments a
       JOIN subjects s ON a.subject_id = s.id
       WHERE a.faculty_id = ?
       ORDER BY a.created_at DESC
       LIMIT 5`,
      [facultyId]
    );

    // 6. Recent announcements
    const recentAnnouncements = await query(
      `SELECT a.*, u.full_name as author_name
       FROM announcements a
       JOIN users u ON a.author_id = u.id
       WHERE a.department_id = ? OR a.department_id IS NULL
       ORDER BY a.published_at DESC
       LIMIT 5`,
      [departmentId]
    );

    // 7. Assigned subjects list
    const assignedSubjects = await query(
      'SELECT id, subject_name, subject_code, semester FROM subjects WHERE faculty_id = ?',
      [facultyId]
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(stuCount?.count || 0),
        subjectsCount: Number(subCount?.count || 0),
        activeAssignments: Number(assignCount?.count || 0),
        avgAttendance,
        totalClassesConducted: totalRecords
      },
      assignedSubjects,
      recentAssignments,
      recentAnnouncements
    });
  } catch (error) {
    console.error('getFacultyDashboard error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get faculty profile with assigned subjects
 * @route   GET /api/faculty/profile
 * @access  Private (Faculty)
 */
const getProfile = async (req, res) => {
  try {
    const faculty = await User.findById(req.user.id);
    const subjects = await query(
      'SELECT id, subject_name, subject_code, semester FROM subjects WHERE faculty_id = ?',
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      profile: {
        ...faculty,
        assigned_subjects: subjects
      }
    });
  } catch (error) {
    console.error('getFacultyProfile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update faculty profile personal information
 * @route   PUT /api/faculty/profile
 * @access  Private (Faculty)
 */
const updateProfile = async (req, res) => {
  try {
    const { phone, avatar } = req.body;
    const facultyId = req.user.id;

    const fieldsToUpdate = {};
    if (phone !== undefined) fieldsToUpdate.phone = phone.trim();
    if (avatar !== undefined) fieldsToUpdate.avatar = avatar.trim();

    await User.update(facultyId, fieldsToUpdate);
    const updated = await User.findById(facultyId);

    await ActivityLogService.log({
      userId: facultyId,
      userName: req.user.full_name,
      action: 'UPDATE_PROFILE',
      description: 'Faculty updated profile contact information.',
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: updated
    });
  } catch (error) {
    console.error('updateFacultyProfile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get students from faculty's department (with semester filter & search)
 * @route   GET /api/faculty/students
 * @access  Private (Faculty)
 */
const getDepartmentStudents = async (req, res) => {
  try {
    const departmentId = req.user.department_id;
    const { semester, search } = req.query;

    let sql = `
      SELECT u.id, u.full_name, u.email, u.phone, u.student_id, u.semester, u.status, u.created_at,
             d.department_name,
             (SELECT COUNT(*) FROM attendance WHERE student_id = u.id) as total_classes,
             (SELECT COUNT(*) FROM attendance WHERE student_id = u.id AND status = 'Present') as classes_attended
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.role = 'student' AND u.department_id = ?
    `;
    const params = [departmentId];

    if (semester) {
      sql += ` AND u.semester = ?`;
      params.push(semester);
    }

    if (search) {
      sql += ` AND (u.full_name LIKE ? OR u.student_id LIKE ? OR u.email LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    sql += ` ORDER BY u.semester ASC, u.student_id ASC`;
    const students = await query(sql, params);

    const formatted = students.map(s => {
      const tot = Number(s.total_classes);
      const att = Number(s.classes_attended);
      return {
        ...s,
        total_classes: tot,
        classes_attended: att,
        attendance_percentage: tot > 0 ? Math.round((att / tot) * 100) : 100
      };
    });

    return res.status(200).json({
      success: true,
      students: formatted
    });
  } catch (error) {
    console.error('getDepartmentStudents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get assigned subjects for dropdowns
 * @route   GET /api/faculty/assigned-subjects
 * @access  Private (Faculty)
 */
const getAssignedSubjects = async (req, res) => {
  try {
    const subjects = await query(
      'SELECT id, subject_name, subject_code, semester, department_id FROM subjects WHERE faculty_id = ?',
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      subjects
    });
  } catch (error) {
    console.error('getAssignedSubjects error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  getDepartmentStudents,
  getAssignedSubjects
};
