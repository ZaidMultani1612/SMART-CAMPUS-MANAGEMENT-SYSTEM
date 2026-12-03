const bcrypt = require('bcryptjs');
const User = require('../models/User');
const {
  UserModel,
  Department,
  Event,
  EventRegistration,
  Attendance,
  Announcement,
  Subject
} = require('../models/collections');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, todayStr, byId } = require('../utils/serialize');

const getDashboard = async (req, res) => {
  try {
    const totalStudents = await UserModel.countDocuments({ role: 'student', status: 'active' });
    const totalFaculty = await UserModel.countDocuments({ role: 'faculty', status: 'active' });
    const totalDepartments = await Department.countDocuments();
    const totalEvents = await Event.countDocuments();

    const departments = await Department.find().lean();
    const students = await UserModel.find({ role: 'student', status: 'active' }).lean();
    const deptDistribution = departments
      .map((d) => ({
        department_code: d.department_code,
        department_name: d.department_name,
        student_count: students.filter((u) => u.department_id === d.id).length
      }))
      .sort((a, b) => b.student_count - a.student_count);

    const attRows = await Attendance.find().lean();
    const totAtt = attRows.length;
    const presAtt = attRows.filter((a) => a.status === 'Present').length;
    const absAtt = attRows.filter((a) => a.status === 'Absent').length;
    const lateAtt = attRows.filter((a) => a.status === 'Late').length;
    const overallAttPct = totAtt > 0 ? Math.round((presAtt / totAtt) * 100) : 100;

    const recentUsers = await UserModel.find()
      .select('-password_hash')
      .sort({ created_at: -1 })
      .limit(5)
      .lean();
    const depts = await Department.find().lean();
    const dMap = byId(depts);
    const recentRegistrations = recentUsers.map((u) => ({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      role: u.role,
      student_id: u.student_id,
      faculty_id: u.faculty_id,
      created_at: u.created_at,
      department_name: u.department_id && dMap[u.department_id] ? dMap[u.department_id].department_name : null
    }));

    const today = todayStr();
    const upcomingEventDocs = await Event.find({ event_date: { $gte: today } })
      .sort({ event_date: 1 })
      .limit(4)
      .lean();
    const organizers = await UserModel.find({
      id: { $in: upcomingEventDocs.map((e) => e.organizer_id) }
    })
      .select('id full_name')
      .lean();
    const oMap = byId(organizers);
    const regs = await EventRegistration.find({
      event_id: { $in: upcomingEventDocs.map((e) => e.id) },
      status: 'Registered'
    }).lean();
    const upcomingEvents = upcomingEventDocs.map((e) => ({
      ...toPlain(e),
      organizer_name: oMap[e.organizer_id] ? oMap[e.organizer_id].full_name : null,
      registered_count: regs.filter((r) => r.event_id === e.id).length
    }));

    const announcementDocs = await Announcement.find().sort({ published_at: -1 }).limit(5).lean();
    const authors = await UserModel.find({
      id: { $in: announcementDocs.map((a) => a.author_id) }
    })
      .select('id full_name')
      .lean();
    const aMap = byId(authors);
    const recentAnnouncements = announcementDocs.map((a) => ({
      ...toPlain(a),
      author_name: aMap[a.author_id] ? aMap[a.author_id].full_name : null,
      department_name: a.department_id && dMap[a.department_id] ? dMap[a.department_id].department_name : null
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

const getStudents = async (req, res) => {
  try {
    const { department_id, semester, search } = req.query;
    const students = await User.findAll({
      role: 'student',
      department_id,
      semester,
      search
    });
    return res.status(200).json({ success: true, students });
  } catch (error) {
    console.error('getStudents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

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

const getFaculty = async (req, res) => {
  try {
    const { department_id, search } = req.query;
    const facultyList = await User.findAll({
      role: 'faculty',
      department_id,
      search
    });

    const facultyWithSubjects = await Promise.all(
      facultyList.map(async (f) => {
        const subjects = await Subject.find({ faculty_id: f.id })
          .select('id subject_name subject_code semester -_id')
          .lean();
        return { ...f, subjects };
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

    if (Array.isArray(subject_ids) && subject_ids.length > 0) {
      await Subject.updateMany({ id: { $in: subject_ids.map(Number) } }, { $set: { faculty_id: newId } });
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

    if (Array.isArray(subject_ids)) {
      await Subject.updateMany({ faculty_id: id }, { $set: { faculty_id: null } });
      if (subject_ids.length > 0) {
        await Subject.updateMany(
          { id: { $in: subject_ids.map(Number) } },
          { $set: { faculty_id: id } }
        );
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

const deleteFaculty = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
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

const getActivityLogs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 50;
    const logs = await ActivityLogService.findRecent(limit);
    return res.status(200).json({ success: true, logs });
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
