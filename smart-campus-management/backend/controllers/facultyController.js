const User = require('../models/User');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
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

    const [totalStudents, assignedSubjectsRaw, activeAssignments, attRecords] = await Promise.all([
      departmentId
        ? User.Model.countDocuments({ role: 'student', department_id: departmentId, status: 'active' })
        : Promise.resolve(0),
      Subject.find({ faculty_id: facultyId }).lean(),
      Assignment.countDocuments({ faculty_id: facultyId, status: 'Active' }),
      Attendance.find({ faculty_id: facultyId }).lean()
    ]);

    const totalRecords = attRecords.length;
    const presentRecords = attRecords.filter(a => a.status === 'Present').length;
    const avgAttendance = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

    const recentAssignDocs = await Assignment.find({ faculty_id: facultyId })
      .populate('subject_id', 'subject_name subject_code')
      .sort({ created_at: -1 })
      .limit(5)
      .lean();

    const recentAssignments = await Promise.all(
      recentAssignDocs.map(async a => {
        const submissions_count = await AssignmentSubmission.countDocuments({ assignment_id: a._id });
        return {
          ...a,
          id: a._id.toString(),
          subject_name: a.subject_id ? a.subject_id.subject_name : '',
          subject_code: a.subject_id ? a.subject_id.subject_code : '',
          submissions_count
        };
      })
    );

    const annFilter = departmentId ? { $or: [{ department_id: departmentId }, { department_id: null }] } : {};
    const recentAnnDocs = await Announcement.find(annFilter)
      .populate('author_id', 'full_name')
      .sort({ published_at: -1 })
      .limit(5)
      .lean();

    const recentAnnouncements = recentAnnDocs.map(a => ({
      ...a,
      id: a._id.toString(),
      author_name: a.author_id ? a.author_id.full_name : 'Admin'
    }));

    const assignedSubjects = assignedSubjectsRaw.map(s => ({
      id: s._id.toString(),
      subject_name: s.subject_name,
      subject_code: s.subject_code,
      semester: s.semester
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        subjectsCount: assignedSubjects.length,
        activeAssignments,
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
    const subjects = await Subject.find({ faculty_id: req.user.id }).lean();

    return res.status(200).json({
      success: true,
      profile: {
        ...faculty,
        assigned_subjects: subjects.map(s => ({
          id: s._id.toString(),
          subject_name: s.subject_name,
          subject_code: s.subject_code,
          semester: s.semester
        }))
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

    const filter = { role: 'student', department_id: departmentId };
    if (semester) filter.semester = Number(semester);
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ full_name: regex }, { student_id: regex }, { email: regex }];
    }

    const students = await User.Model.find(filter)
      .populate('department_id', 'department_name')
      .sort({ semester: 1, student_id: 1 })
      .lean();

    const formatted = await Promise.all(
      students.map(async s => {
        const [total_classes, classes_attended] = await Promise.all([
          Attendance.countDocuments({ student_id: s._id }),
          Attendance.countDocuments({ student_id: s._id, status: 'Present' })
        ]);
        return {
          id: s._id.toString(),
          full_name: s.full_name,
          email: s.email,
          phone: s.phone,
          student_id: s.student_id,
          semester: s.semester,
          status: s.status,
          created_at: s.created_at,
          department_name: s.department_id ? s.department_id.department_name : null,
          total_classes,
          classes_attended,
          attendance_percentage: total_classes > 0 ? Math.round((classes_attended / total_classes) * 100) : 100
        };
      })
    );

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
    const docs = await Subject.find({ faculty_id: req.user.id }).lean();
    const subjects = docs.map(s => ({
      id: s._id.toString(),
      subject_name: s.subject_name,
      subject_code: s.subject_code,
      semester: s.semester,
      department_id: s.department_id ? s.department_id.toString() : null
    }));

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
