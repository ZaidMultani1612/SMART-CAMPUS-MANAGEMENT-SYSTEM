const { Subject, Attendance, UserModel } = require('../models/collections');
const { nextId } = require('../models/Counter');
const { ActivityLogService } = require('../models/ActivityLog');
const { byId } = require('../utils/serialize');

const getStudentsForAttendance = async (req, res) => {
  try {
    const { department_id, semester, subject_id, date } = req.query;

    if (!department_id || !semester) {
      return res.status(400).json({
        success: false,
        message: 'department_id and semester are required query parameters.'
      });
    }

    if (req.user.role === 'faculty' && req.user.department_id !== parseInt(department_id, 10)) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to manage attendance for your own department.'
      });
    }

    const students = await UserModel.find({
      role: 'student',
      department_id: Number(department_id),
      semester: Number(semester),
      status: 'active'
    })
      .select('id full_name student_id email semester -_id')
      .sort({ student_id: 1 })
      .lean();

    let recordedMap = {};
    if (subject_id && date) {
      const existingRecords = await Attendance.find({
        subject_id: Number(subject_id),
        attendance_date: date
      }).lean();
      existingRecords.forEach((r) => {
        recordedMap[r.student_id] = r.status;
      });
    }

    const studentsWithStatus = students.map((s) => ({
      ...s,
      status: recordedMap[s.id] || 'Present'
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

    const subject = await Subject.findOne({ id: Number(subject_id) }).lean();
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    if (req.user.role === 'faculty' && subject.faculty_id !== facultyId) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to mark attendance for subjects assigned to you.'
      });
    }

    for (const record of attendance_records) {
      const studentId = record.student_id;
      const status = ['Present', 'Absent', 'Late'].includes(record.status) ? record.status : 'Present';
      const existing = await Attendance.findOne({
        student_id: studentId,
        subject_id: Number(subject_id),
        attendance_date
      });
      if (existing) {
        existing.status = status;
        existing.faculty_id = facultyId;
        await existing.save();
      } else {
        await Attendance.create({
          id: await nextId('attendance'),
          student_id: studentId,
          subject_id: Number(subject_id),
          faculty_id: facultyId,
          attendance_date,
          status
        });
      }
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

const getAttendanceHistory = async (req, res) => {
  try {
    const { subject_id, start_date, end_date } = req.query;
    const match = {};

    if (subject_id) match.subject_id = Number(subject_id);
    if (start_date) match.attendance_date = { ...(match.attendance_date || {}), $gte: start_date };
    if (end_date) match.attendance_date = { ...(match.attendance_date || {}), $lte: end_date };
    if (req.user.role === 'faculty') match.faculty_id = req.user.id;

    const rows = await Attendance.find(match).sort({ attendance_date: -1 }).lean();
    const subjects = await Subject.find({ id: { $in: [...new Set(rows.map((r) => r.subject_id))] } }).lean();
    const faculty = await UserModel.find({ id: { $in: [...new Set(rows.map((r) => r.faculty_id))] } })
      .select('id full_name')
      .lean();
    const sMap = byId(subjects);
    const fMap = byId(faculty);

    const grouped = {};
    for (const a of rows) {
      const key = `${a.attendance_date}|${a.subject_id}|${a.faculty_id}`;
      if (!grouped[key]) {
        const subj = sMap[a.subject_id];
        grouped[key] = {
          attendance_date: a.attendance_date,
          subject_id: a.subject_id,
          subject_name: subj ? subj.subject_name : null,
          subject_code: subj ? subj.subject_code : null,
          total_marked: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          faculty_name: fMap[a.faculty_id] ? fMap[a.faculty_id].full_name : null
        };
      }
      grouped[key].total_marked += 1;
      if (a.status === 'Present') grouped[key].present_count += 1;
      if (a.status === 'Absent') grouped[key].absent_count += 1;
      if (a.status === 'Late') grouped[key].late_count += 1;
    }

    const history = Object.values(grouped).slice(0, 50);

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
