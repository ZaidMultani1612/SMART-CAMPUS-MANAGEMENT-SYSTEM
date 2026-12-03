const User = require('../models/User');
const {
  Subject,
  Attendance,
  Assignment,
  AssignmentSubmission,
  Announcement,
  UserModel
} = require('../models/collections');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, byId } = require('../utils/serialize');

const getDashboard = async (req, res) => {
  try {
    const facultyId = req.user.id;
    const departmentId = req.user.department_id;

    const stuCount = await UserModel.countDocuments({
      role: 'student',
      department_id: departmentId,
      status: 'active'
    });
    const subCount = await Subject.countDocuments({ faculty_id: facultyId });
    const assignCount = await Assignment.countDocuments({ faculty_id: facultyId, status: 'Active' });

    const attRows = await Attendance.find({ faculty_id: facultyId }).lean();
    const totalRecords = attRows.length;
    const presentRecords = attRows.filter((a) => a.status === 'Present').length;
    const avgAttendance = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

    const recentAssignmentDocs = await Assignment.find({ faculty_id: facultyId })
      .sort({ created_at: -1 })
      .limit(5)
      .lean();
    const subjectsForAssign = await Subject.find({
      id: { $in: recentAssignmentDocs.map((a) => a.subject_id) }
    }).lean();
    const sMap = byId(subjectsForAssign);
    const recentAssignments = await Promise.all(
      recentAssignmentDocs.map(async (a) => {
        const submissions_count = await AssignmentSubmission.countDocuments({ assignment_id: a.id });
        const subj = sMap[a.subject_id];
        return {
          ...toPlain(a),
          subject_name: subj ? subj.subject_name : null,
          subject_code: subj ? subj.subject_code : null,
          submissions_count
        };
      })
    );

    const recentAnnouncementDocs = await Announcement.find({
      $or: [{ department_id: departmentId }, { department_id: null }]
    })
      .sort({ published_at: -1 })
      .limit(5)
      .lean();
    const authors = await UserModel.find({
      id: { $in: recentAnnouncementDocs.map((a) => a.author_id) }
    })
      .select('id full_name')
      .lean();
    const aMap = byId(authors);
    const recentAnnouncements = recentAnnouncementDocs.map((a) => ({
      ...toPlain(a),
      author_name: aMap[a.author_id] ? aMap[a.author_id].full_name : null
    }));

    const assignedSubjects = await Subject.find({ faculty_id: facultyId })
      .select('id subject_name subject_code semester -_id')
      .lean();

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: stuCount,
        subjectsCount: subCount,
        activeAssignments: assignCount,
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

const getProfile = async (req, res) => {
  try {
    const faculty = await User.findById(req.user.id);
    const subjects = await Subject.find({ faculty_id: req.user.id })
      .select('id subject_name subject_code semester -_id')
      .lean();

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

const getDepartmentStudents = async (req, res) => {
  try {
    const departmentId = req.user.department_id;
    const { semester, search } = req.query;

    const filter = { role: 'student', department_id: departmentId };
    if (semester) filter.semester = Number(semester);
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ full_name: regex }, { student_id: regex }, { email: regex }];
    }

    const students = await UserModel.find(filter)
      .select('-password_hash')
      .sort({ semester: 1, student_id: 1 })
      .lean();
    const dept = await require('../models/collections').Department.findOne({ id: departmentId }).lean();
    const attendance = await Attendance.find({ student_id: { $in: students.map((s) => s.id) } }).lean();

    const formatted = students.map((s) => {
      const rows = attendance.filter((a) => a.student_id === s.id);
      const tot = rows.length;
      const att = rows.filter((a) => a.status === 'Present').length;
      return {
        id: s.id,
        full_name: s.full_name,
        email: s.email,
        phone: s.phone,
        student_id: s.student_id,
        semester: s.semester,
        status: s.status,
        created_at: s.created_at,
        department_name: dept ? dept.department_name : null,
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

const getAssignedSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ faculty_id: req.user.id })
      .select('id subject_name subject_code semester department_id -_id')
      .lean();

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
