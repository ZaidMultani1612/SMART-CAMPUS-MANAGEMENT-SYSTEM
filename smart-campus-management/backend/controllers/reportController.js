const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');

/**
 * @desc    Get aggregated analytics & reports for Administrator
 * @route   GET /api/admin/reports
 * @access  Private (Admin)
 */
const getReports = async (req, res) => {
  try {
    const { department_id, semester, start_date, end_date } = req.query;

    const [
      totalStudents,
      totalFaculty,
      totalDepartments,
      totalEvents,
      totalAssignments,
      departments,
      allUsers,
      allSubmissions,
      allEvents,
      allRegistrations
    ] = await Promise.all([
      User.Model.countDocuments({ role: 'student', status: 'active' }),
      User.Model.countDocuments({ role: 'faculty', status: 'active' }),
      Department.countDocuments(),
      Event.countDocuments(),
      Assignment.countDocuments(),
      Department.find().lean(),
      User.Model.find({ status: 'active' }).lean(),
      AssignmentSubmission.find().lean(),
      Event.find().lean(),
      EventRegistration.find({ status: 'Registered' }).lean()
    ]);

    // 2. Department-wise Student & Faculty distribution
    const deptDistribution = departments
      .map(d => {
        const deptUsers = allUsers.filter(u => String(u.department_id) === String(d._id));
        return {
          id: d._id.toString(),
          department_name: d.department_name,
          department_code: d.department_code,
          student_count: deptUsers.filter(u => u.role === 'student').length,
          faculty_count: deptUsers.filter(u => u.role === 'faculty').length
        };
      })
      .sort((a, b) => b.student_count - a.student_count);

    // 3. Attendance Overview & Rates by Department
    const attFilter = {};
    if (start_date || end_date) {
      attFilter.attendance_date = {};
      if (start_date) attFilter.attendance_date.$gte = start_date;
      if (end_date) attFilter.attendance_date.$lte = end_date;
    }
    const attRecords = await Attendance.find(attFilter)
      .populate('student_id', 'department_id semester')
      .lean();

    const targetDepts = department_id && mongoose.Types.ObjectId.isValid(department_id)
      ? departments.filter(d => String(d._id) === String(department_id))
      : departments;

    const attendanceSummary = targetDepts
      .map(d => {
        const logs = attRecords.filter(a => {
          if (!a.student_id) return false;
          if (String(a.student_id.department_id) !== String(d._id)) return false;
          if (semester && Number(a.student_id.semester) !== Number(semester)) return false;
          return true;
        });
        if (logs.length === 0) return null;
        const present_count = logs.filter(l => l.status === 'Present').length;
        const absent_count = logs.filter(l => l.status === 'Absent').length;
        const late_count = logs.filter(l => l.status === 'Late').length;
        return {
          department_code: d.department_code,
          department_name: d.department_name,
          total_marked: logs.length,
          present_count,
          absent_count,
          late_count,
          percentage: Math.round((present_count / logs.length) * 100)
        };
      })
      .filter(Boolean);

    // 4. Assignment Completion Summary
    const reviewed = allSubmissions.filter(s => s.status === 'Reviewed').length;
    const submitted = allSubmissions.filter(s => s.status === 'Submitted').length;
    const pending = Math.max(0, totalAssignments - (reviewed + submitted));

    // 5. Monthly Event & Registration Trend
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthMap = new Map();
    for (const ev of allEvents) {
      const dt = new Date(ev.event_date);
      if (isNaN(dt.getTime())) continue;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[dt.getMonth()]} ${dt.getFullYear()}`;
      if (!monthMap.has(key)) {
        monthMap.set(key, { month: label, events_count: 0, registrations_count: 0 });
      }
      const entry = monthMap.get(key);
      entry.events_count += 1;
      entry.registrations_count += allRegistrations.filter(r => String(r.event_id) === String(ev._id)).length;
    }
    const monthlyEvents = Array.from(monthMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);

    // 6. Recent Registrations
    const recentRegDocs = await User.Model.find()
      .populate('department_id', 'department_name')
      .sort({ created_at: -1 })
      .limit(6)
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

    return res.status(200).json({
      success: true,
      counts: {
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalEvents,
        totalAssignments
      },
      deptDistribution,
      attendanceSummary,
      assignOverview: {
        reviewed,
        submitted,
        pending
      },
      monthlyEvents,
      recentRegistrations
    });
  } catch (error) {
    console.error('getReports error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getReports
};
