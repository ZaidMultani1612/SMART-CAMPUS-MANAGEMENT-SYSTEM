const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const User = require('../models/User');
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

    if (req.user.role === 'faculty' && String(req.user.department_id) !== String(department_id)) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to manage attendance for your own department.'
      });
    }

    const students = await User.Model.find({
      role: 'student',
      department_id,
      semester: Number(semester),
      status: 'active'
    })
      .select('full_name student_id email semester')
      .sort({ student_id: 1 })
      .lean();

    const recordedMap = {};
    if (subject_id && date && mongoose.Types.ObjectId.isValid(subject_id)) {
      const existingRecords = await Attendance.find({
        subject_id,
        attendance_date: date
      }).lean();
      existingRecords.forEach(r => {
        recordedMap[r.student_id.toString()] = r.status;
      });
    }

    const studentsWithStatus = students.map(s => ({
      id: s._id.toString(),
      full_name: s.full_name,
      student_id: s.student_id,
      email: s.email,
      semester: s.semester,
      status: recordedMap[s._id.toString()] || 'Present'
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

    if (!mongoose.Types.ObjectId.isValid(subject_id)) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const subject = await Subject.findById(subject_id);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    if (req.user.role === 'faculty' && String(subject.faculty_id) !== String(facultyId)) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to mark attendance for subjects assigned to you.'
      });
    }

    await Promise.all(
      attendance_records.map(record => {
        const studentId = record.student_id;
        const status = ['Present', 'Absent', 'Late'].includes(record.status) ? record.status : 'Present';
        return Attendance.findOneAndUpdate(
          { student_id: studentId, subject_id, attendance_date },
          { $set: { status, faculty_id: facultyId } },
          { upsert: true, new: true }
        );
      })
    );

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
    const match = {};

    if (subject_id && mongoose.Types.ObjectId.isValid(subject_id)) {
      match.subject_id = new mongoose.Types.ObjectId(subject_id);
    }
    if (start_date || end_date) {
      match.attendance_date = {};
      if (start_date) match.attendance_date.$gte = start_date;
      if (end_date) match.attendance_date.$lte = end_date;
    }
    if (req.user.role === 'faculty') {
      match.faculty_id = new mongoose.Types.ObjectId(req.user.id);
    }

    const records = await Attendance.find(match)
      .populate('subject_id', 'subject_name subject_code')
      .populate('faculty_id', 'full_name')
      .sort({ attendance_date: -1 })
      .lean();

    const grouped = new Map();
    for (const r of records) {
      const subId = r.subject_id ? r.subject_id._id.toString() : 'unknown';
      const facName = r.faculty_id ? r.faculty_id.full_name : 'Faculty';
      const key = `${r.attendance_date}_${subId}_${facName}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          attendance_date: r.attendance_date,
          subject_id: subId,
          subject_name: r.subject_id ? r.subject_id.subject_name : 'Unknown',
          subject_code: r.subject_id ? r.subject_id.subject_code : '',
          total_marked: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          faculty_name: facName
        });
      }
      const item = grouped.get(key);
      item.total_marked += 1;
      if (r.status === 'Present') item.present_count += 1;
      else if (r.status === 'Absent') item.absent_count += 1;
      else if (r.status === 'Late') item.late_count += 1;
    }

    const history = Array.from(grouped.values()).slice(0, 50);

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
