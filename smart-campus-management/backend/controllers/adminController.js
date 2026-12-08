const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Announcement = require('../models/Announcement');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get Administrator Dashboard Statistics & Overviews
 * @route   GET /api/admin/dashboard
 * @access  Private (Admin)
 */
const getDashboard = async (req, res) => {
  try {
    const [totalStudents, totalFaculty, totalDepartments, totalEvents, departments, attRecords] =
      await Promise.all([
        User.Model.countDocuments({ role: 'student', status: 'active' }),
        User.Model.countDocuments({ role: 'faculty', status: 'active' }),
        Department.countDocuments(),
        Event.countDocuments(),
        Department.find().lean(),
        Attendance.find().lean()
      ]);

    const deptDistribution = await Promise.all(
      departments.map(async d => {
        const student_count = await User.Model.countDocuments({
          department_id: d._id,
          role: 'student',
          status: 'active'
        });
        return {
          department_code: d.department_code,
          department_name: d.department_name,
          student_count
        };
      })
    );
    deptDistribution.sort((a, b) => b.student_count - a.student_count);

    const totAtt = attRecords.length;
    const presAtt = attRecords.filter(a => a.status === 'Present').length;
    const absAtt = attRecords.filter(a => a.status === 'Absent').length;
    const lateAtt = attRecords.filter(a => a.status === 'Late').length;
    const overallAttPct = totAtt > 0 ? Math.round((presAtt / totAtt) * 100) : 100;

    const recentRegDocs = await User.Model.find()
      .populate('department_id', 'department_name')
      .sort({ created_at: -1 })
      .limit(5)
      .lean();

    const recentRegistrations = recentRegDocs.map(u => ({
      id: u._id.toString(),
      full_name: u.full_name,
      email: u.email,
      role: u.role,
      student_id: u.student_id,
      faculty_id: u.faculty_id,
      created_at: u.created_at,
      department_name: u.department_id ? u.department_id.department_name : null
    }));

    const todayStr = new Date().toISOString().split('T')[0];
    const upcomingEventDocs = await Event.find({ event_date: { $gte: todayStr } })
      .populate('organizer_id', 'full_name')
      .sort({ event_date: 1 })
      .limit(4)
      .lean();

    const upcomingEvents = await Promise.all(
      upcomingEventDocs.map(async e => {
        const registered_count = await EventRegistration.countDocuments({
          event_id: e._id,
          status: 'Registered'
        });
        return {
          ...e,
          id: e._id.toString(),
          organizer_name: e.organizer_id ? e.organizer_id.full_name : 'Organizer',
          registered_count
        };
      })
    );

    const recentAnnDocs = await Announcement.find()
      .populate('author_id', 'full_name')
      .populate('department_id', 'department_name')
      .sort({ published_at: -1 })
      .limit(5)
      .lean();

    const recentAnnouncements = recentAnnDocs.map(a => ({
      ...a,
      id: a._id.toString(),
      author_name: a.author_id ? a.author_id.full_name : 'Admin',
      department_name: a.department_id ? a.department_id.department_name : null
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalEvents,
        overallAttendancePct: overallAttPct
      },
      charts: {
        deptDistribution,
        attendanceBreakdown: [
          { name: 'Present', value: presAtt, color: '#10B981' },
          { name: 'Absent', value: absAtt, color: '#EF4444' },
          { name: 'Late', value: lateAtt, color: '#F59E0B' }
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

    const existingEmail = await User.findByEmailWithPassword(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email address is already in use.' });
    }

    const existingStudentId = await User.findByStudentId(student_id);
    if (existingStudentId) {
      return res.status(400).json({ success: false, message: 'Student ID is already registered.' });
    }

    const userPassword = password && password.length >= 6 ? password : 'password123';
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(userPassword, salt);

    const newId = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      password_hash,
      role: 'student',
      department_id,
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
    const { id } = req.params;
    const { full_name, phone, department_id, semester, status } = req.body;

    const student = await User.findById(id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await User.update(id, {
      full_name: full_name ? full_name.trim() : student.full_name,
      phone: phone !== undefined ? phone.trim() : student.phone,
      department_id: department_id || student.department_id,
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
    const { id } = req.params;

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

    const facultyWithSubjects = await Promise.all(
      facultyList.map(async f => {
        const subjects = await Subject.find({ faculty_id: f.id })
          .select('subject_name subject_code semester')
          .lean();
        return {
          ...f,
          subjects: subjects.map(s => ({
            id: s._id.toString(),
            subject_name: s.subject_name,
            subject_code: s.subject_code,
            semester: s.semester
          }))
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
      department_id,
      faculty_id: faculty_id.trim(),
      status: 'active'
    });

    if (Array.isArray(subject_ids) && subject_ids.length > 0) {
      const validIds = subject_ids.filter(sid => mongoose.Types.ObjectId.isValid(sid));
      if (validIds.length > 0) {
        await Subject.updateMany({ _id: { $in: validIds } }, { $set: { faculty_id: newId } });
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
    const { id } = req.params;
    const { full_name, phone, department_id, status, subject_ids } = req.body;

    const faculty = await User.findById(id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    await User.update(id, {
      full_name: full_name ? full_name.trim() : faculty.full_name,
      phone: phone !== undefined ? phone.trim() : faculty.phone,
      department_id: department_id || faculty.department_id,
      status: status || faculty.status
    });

    if (Array.isArray(subject_ids)) {
      await Subject.updateMany({ faculty_id: id }, { $set: { faculty_id: null } });
      const validIds = subject_ids.filter(sid => mongoose.Types.ObjectId.isValid(sid));
      if (validIds.length > 0) {
        await Subject.updateMany({ _id: { $in: validIds } }, { $set: { faculty_id: id } });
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
    const { id } = req.params;

    const faculty = await User.findById(id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ success: false, message: 'Faculty member not found.' });
    }

    await Subject.updateMany({ faculty_id: id }, { $set: { faculty_id: null } });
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
