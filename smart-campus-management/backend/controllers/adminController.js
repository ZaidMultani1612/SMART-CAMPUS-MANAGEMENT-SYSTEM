const bcrypt = require('bcryptjs');
const { query } = require('../config/mysql');
const User = require('../models/User');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get Administrator Dashboard Statistics & Overviews
 * @route   GET /api/admin/dashboard
 * @access  Private (Admin)
 */
const getDashboard = async (req, res) => {
  try {
    // 1. Stat cards counts
    const [counts] = await query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'active') as total_students,
        (SELECT COUNT(*) FROM users WHERE role = 'faculty' AND status = 'active') as total_faculty,
        (SELECT COUNT(*) FROM departments) as total_departments,
        (SELECT COUNT(*) FROM events) as total_events
    `);

    // 2. Department-wise student breakdown for Chart
    const deptDistribution = await query(`
      SELECT 
        d.department_code,
        d.department_name,
        COUNT(u.id) as student_count
      FROM departments d
      LEFT JOIN users u ON d.id = u.department_id AND u.role = 'student' AND u.status = 'active'
      GROUP BY d.id, d.department_code, d.department_name
      ORDER BY student_count DESC
    `);

    // 3. Attendance Overview
    const [attOverview] = await query(`
      SELECT 
        COUNT(*) as total_attendance,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
        SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as late_count
      FROM attendance
    `);
    const totAtt = Number(attOverview?.total_attendance || 0);
    const presAtt = Number(attOverview?.present_count || 0);
    const overallAttPct = totAtt > 0 ? Math.round((presAtt / totAtt) * 100) : 100;

    // 4. Recent registrations
    const recentRegistrations = await query(`
      SELECT u.id, u.full_name, u.email, u.role, u.student_id, u.faculty_id, u.created_at, d.department_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      ORDER BY u.created_at DESC
      LIMIT 5
    `);

    // 5. Upcoming events
    const upcomingEvents = await query(`
      SELECT e.*, u.full_name as organizer_name,
             (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND status = 'Registered') as registered_count
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.event_date >= CURDATE()
      ORDER BY e.event_date ASC
      LIMIT 4
    `);

    // 6. Recent announcements
    const recentAnnouncements = await query(`
      SELECT a.*, u.full_name as author_name, d.department_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      LEFT JOIN departments d ON a.department_id = d.id
      ORDER BY a.published_at DESC
      LIMIT 5
    `);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(counts?.total_students || 0),
        totalFaculty: Number(counts?.total_faculty || 0),
        totalDepartments: Number(counts?.total_departments || 0),
        totalEvents: Number(counts?.total_events || 0),
        overallAttendancePct: overallAttPct
      },
      charts: {
        deptDistribution,
        attendanceBreakdown: [
          { name: 'Present', value: Number(attOverview?.present_count || 0), color: '#10B981' },
          { name: 'Absent', value: Number(attOverview?.absent_count || 0), color: '#EF4444' },
          { name: 'Late', value: Number(attOverview?.late_count || 0), color: '#F59E0B' }
        ]
      },
      recentRegistrations,
      upcomingEvents,
      recentAnnouncements
    });
  } catch (error) {
    console.error('getAdminDashboard error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all students with filters
 * @route   GET /api/admin/students
 * @access  Private (Admin)
 */
const getStudents = async (req, res) => {
  try {
    const { department_id, semester, search } = req.query;

    const students = await User.findAll({
      role: 'student',
      department_id,
      semester,
      search
    });

    return res.status(200).json({
      success: true,
      students
    });
  } catch (error) {
    console.error('getStudents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Add new student (Admin)
 * @route   POST /api/admin/students
 * @access  Private (Admin)
 */
const addStudent = async (req, res) => {
  try {
    const { full_name, email, phone, student_id, department_id, semester, password } = req.body;

    if (!full_name || !email || !student_id || !department_id || !semester) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, student_id, department, and semester are required.'
      });
    }

    // Check duplicate email
    const existingEmail = await User.findByEmailWithPassword(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email address is already in use.' });
    }

    // Check duplicate student_id
    const existingStudentId = await User.findByStudentId(student_id);
    if (existingStudentId) {
      return res.status(400).json({ success: false, message: 'Student ID is already registered.' });
    }

    // Default password if not provided
    const userPassword = password && password.length >= 6 ? password : 'password123';
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(userPassword, salt);

    const newId = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      password_hash,
      role: 'student',
      department_id: parseInt(department_id, 10),
      student_id: student_id.trim(),
      semester: parseInt(semester, 10),
      status: 'active'
    });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'ADMIN_ADD_STUDENT',
      description: `Added student ${full_name} (${student_id})`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      studentId: newId
    });
  } catch (error) {
    console.error('addStudent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update student (Admin)
 * @route   PUT /api/admin/students/:id
 * @access  Private (Admin)
 */
const updateStudent = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { full_name, phone, department_id, semester, status } = req.body;

    const student = await User.findById(id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await User.update(id, {
      full_name: full_name ? full_name.trim() : student.full_name,
      phone: phone !== undefined ? phone.trim() : student.phone,
      department_id: department_id ? parseInt(department_id, 10) : student.department_id,
      semester: semester ? parseInt(semester, 10) : student.semester,
      status: status || student.status
    });

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.'
    });
  } catch (error) {
    console.error('updateStudent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete or deactivate student (Admin)
 * @route   DELETE /api/admin/students/:id
 * @access  Private (Admin)
 */
const deleteStudent = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const student = await User.findById(id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await User.delete(id);

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'ADMIN_DELETE_STUDENT',
      description: `Deleted student ${student.full_name} (${student.student_id})`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.'
    });
  } catch (error) {
    console.error('deleteStudent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all faculty members with assigned subjects
 * @route   GET /api/admin/faculty
 * @access  Private (Admin)
 */
const getFaculty = async (req, res) => {
  try {
    const { department_id, search } = req.query;

    const facultyList = await User.findAll({
      role: 'faculty',
      department_id,
      search
    });

    // Populate assigned subjects for each faculty
    const facultyWithSubjects = await Promise.all(
      facultyList.map(async f => {
        const subjects = await query(
          'SELECT id, subject_name, subject_code, semester FROM subjects WHERE faculty_id = ?',
          [f.id]
        );
        return {
          ...f,
          subjects
        };
      })
    );

    return res.status(200).json({
      success: true,
      faculty: facultyWithSubjects
    });
  } catch (error) {
    console.error('getFaculty error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Add new faculty member (Admin)
 * @route   POST /api/admin/faculty
 * @access  Private (Admin)
 */
const addFaculty = async (req, res) => {
  try {
    const { full_name, email, phone, faculty_id, department_id, password, subject_ids } = req.body;

    if (!full_name || !email || !faculty_id || !department_id) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, faculty_id, and department are required.'
      });
    }

    const existingEmail = await User.findByEmailWithPassword(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email address is already in use.' });
    }

    const existingFacultyId = await User.findByFacultyId(faculty_id);
    if (existingFacultyId) {
      return res.status(400).json({ success: false, message: 'Faculty ID is already registered.' });
    }

    const userPassword = password && password.length >= 6 ? password : 'password123';
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(userPassword, salt);

    const newId = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      password_hash,
      role: 'faculty',
      department_id: parseInt(department_id, 10),
      faculty_id: faculty_id.trim(),
      status: 'active'
    });

    // Assign subjects if provided
    if (Array.isArray(subject_ids) && subject_ids.length > 0) {
      for (const subId of subject_ids) {
        await query('UPDATE subjects SET faculty_id = ? WHERE id = ?', [newId, subId]);
      }
    }

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'ADMIN_ADD_FACULTY',
      description: `Added faculty ${full_name} (${faculty_id})`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Faculty created successfully.',
      facultyId: newId
    });
  } catch (error) {
    console.error('addFaculty error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update faculty member (Admin)
 * @route   PUT /api/admin/faculty/:id
 * @access  Private (Admin)
 */
const updateFaculty = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { full_name, phone, department_id, status, subject_ids } = req.body;

    const faculty = await User.findById(id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    await User.update(id, {
      full_name: full_name ? full_name.trim() : faculty.full_name,
      phone: phone !== undefined ? phone.trim() : faculty.phone,
      department_id: department_id ? parseInt(department_id, 10) : faculty.department_id,
      status: status || faculty.status
    });

    // If subject_ids passed, re-assign
    if (Array.isArray(subject_ids)) {
      // Clear old assignments
      await query('UPDATE subjects SET faculty_id = NULL WHERE faculty_id = ?', [id]);
      // Assign new
      for (const subId of subject_ids) {
        await query('UPDATE subjects SET faculty_id = ? WHERE id = ?', [id, subId]);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Faculty member updated successfully.'
    });
  } catch (error) {
    console.error('updateFaculty error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Deactivate or delete faculty member (Admin)
 * @route   DELETE /api/admin/faculty/:id
 * @access  Private (Admin)
 */
const deleteFaculty = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const faculty = await User.findById(id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    // Unassign subjects before deletion
    await query('UPDATE subjects SET faculty_id = NULL WHERE faculty_id = ?', [id]);
    await User.delete(id);

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'ADMIN_DELETE_FACULTY',
      description: `Deleted faculty ${faculty.full_name} (${faculty.faculty_id})`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Faculty member deleted successfully.'
    });
  } catch (error) {
    console.error('deleteFaculty error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get activity logs from MongoDB (Admin)
 * @route   GET /api/admin/logs
 * @access  Private (Admin)
 */
const getActivityLogs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 50;
    const logs = await ActivityLogService.findRecent(limit);
    return res.status(200).json({
      success: true,
      logs
    });
  } catch (error) {
    console.error('getActivityLogs error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboard,
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  getFaculty,
  addFaculty,
  updateFaculty,
  deleteFaculty,
  getActivityLogs
};
