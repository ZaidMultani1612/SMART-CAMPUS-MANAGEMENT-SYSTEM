const {
  UserModel,
  Department,
  Event,
  EventRegistration,
  Assignment,
  AssignmentSubmission,
  Attendance
} = require('../models/collections');
const { byId, monthLabel } = require('../utils/serialize');

const getReports = async (req, res) => {
  try {
    const { department_id, semester, start_date, end_date } = req.query;

    const totalStudents = await UserModel.countDocuments({ role: 'student', status: 'active' });
    const totalFaculty = await UserModel.countDocuments({ role: 'faculty', status: 'active' });
    const totalDepartments = await Department.countDocuments();
    const totalEvents = await Event.countDocuments();
    const totalAssignments = await Assignment.countDocuments();

    const departments = await Department.find().lean();
    const users = await UserModel.find({ status: 'active' }).lean();
    const deptDistribution = departments
      .map((d) => ({
        id: d.id,
        department_name: d.department_name,
        department_code: d.department_code,
        student_count: users.filter((u) => u.department_id === d.id && u.role === 'student').length,
        faculty_count: users.filter((u) => u.department_id === d.id && u.role === 'faculty').length
      }))
      .sort((a, b) => b.student_count - a.student_count);

    let attUsers = users;
    if (department_id) attUsers = attUsers.filter((u) => u.department_id === Number(department_id));
    if (semester) attUsers = attUsers.filter((u) => u.semester === Number(semester));
    const attUserIds = attUsers.map((u) => u.id);
    const attFilter = { student_id: { $in: attUserIds } };
    if (start_date || end_date) {
      attFilter.attendance_date = {};
      if (start_date) attFilter.attendance_date.$gte = start_date;
      if (end_date) attFilter.attendance_date.$lte = end_date;
    }
    const attRows = attUserIds.length ? await Attendance.find(attFilter).lean() : [];
    const userMap = byId(users);
    const grouped = {};
    for (const a of attRows) {
      const stu = userMap[a.student_id];
      if (!stu || !stu.department_id) continue;
      const dept = departments.find((d) => d.id === stu.department_id);
      if (!dept) continue;
      if (!grouped[dept.id]) {
        grouped[dept.id] = {
          department_code: dept.department_code,
          department_name: dept.department_name,
          total_marked: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0
        };
      }
      grouped[dept.id].total_marked += 1;
      if (a.status === 'Present') grouped[dept.id].present_count += 1;
      if (a.status === 'Absent') grouped[dept.id].absent_count += 1;
      if (a.status === 'Late') grouped[dept.id].late_count += 1;
    }
    const attendanceSummary = Object.values(grouped).map((item) => {
      const tot = Number(item.total_marked);
      const pres = Number(item.present_count);
      return {
        ...item,
        percentage: tot > 0 ? Math.round((pres / tot) * 100) : 100
      };
    });

    const assignments = await Assignment.find().lean();
    const submissions = await AssignmentSubmission.find().lean();
    const assignOverview = {
      reviewed: submissions.filter((s) => s.status === 'Reviewed').length,
      submitted: submissions.filter((s) => s.status === 'Submitted').length,
      pending:
        assignments.filter((a) => !submissions.some((s) => s.assignment_id === a.id)).length +
        submissions.filter((s) => s.status === 'Pending').length
    };

    const events = await Event.find().lean();
    const regs = await EventRegistration.find({ status: 'Registered' }).lean();
    const monthMap = {};
    for (const e of events) {
      const label = monthLabel(e.event_date);
      if (!monthMap[label]) {
        monthMap[label] = {
          month: label,
          events_count: 0,
          registrations_count: 0,
          sortKey: e.event_date
        };
      }
      monthMap[label].events_count += 1;
      monthMap[label].registrations_count += regs.filter((r) => r.event_id === e.id).length;
    }
    const monthlyEvents = Object.values(monthMap).sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)))
      .map(({ sortKey, ...rest }) => rest);

    const recentUsers = await UserModel.find()
      .select('-password_hash')
      .sort({ created_at: -1 })
      .limit(6)
      .lean();
    const dMap = byId(departments);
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
      assignOverview,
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
