const { query } = require('../config/mysql');

/**
 * @desc    Get aggregated analytics & reports for Administrator
 * @route   GET /api/admin/reports
 * @access  Private (Admin)
 */
const getReports = async (req, res) => {
  try {
    const { department_id, semester, start_date, end_date } = req.query;

    // 1. Core Counts
    const [counts] = await query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'active') as total_students,
        (SELECT COUNT(*) FROM users WHERE role = 'faculty' AND status = 'active') as total_faculty,
        (SELECT COUNT(*) FROM departments) as total_departments,
        (SELECT COUNT(*) FROM events) as total_events,
        (SELECT COUNT(*) FROM assignments) as total_assignments,
        (SELECT COUNT(*) FROM assignment_submissions) as total_submissions
    `);

    // 2. Department-wise Student & Faculty distribution (For Bar/Pie Chart)
    const deptDistribution = await query(`
      SELECT 
        d.id,
        d.department_name,
        d.department_code,
        SUM(CASE WHEN u.role = 'student' THEN 1 ELSE 0 END) as student_count,
        SUM(CASE WHEN u.role = 'faculty' THEN 1 ELSE 0 END) as faculty_count
      FROM departments d
      LEFT JOIN users u ON d.id = u.department_id AND u.status = 'active'
      GROUP BY d.id, d.department_name, d.department_code
      ORDER BY student_count DESC
    `);

    // 3. Attendance Overview & Rates by Department
    let attDeptSql = `
      SELECT 
        d.department_code,
        d.department_name,
        COUNT(a.id) as total_marked,
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
        SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) as late_count
      FROM departments d
      JOIN users u ON d.id = u.department_id
      JOIN attendance a ON u.id = a.student_id
      WHERE 1=1
    `;
    const attParams = [];
    if (department_id) {
      attDeptSql += ` AND d.id = ?`;
      attParams.push(department_id);
    }
    if (semester) {
      attDeptSql += ` AND u.semester = ?`;
      attParams.push(semester);
    }
    if (start_date) {
      attDeptSql += ` AND a.attendance_date >= ?`;
      attParams.push(start_date);
    }
    if (end_date) {
      attDeptSql += ` AND a.attendance_date <= ?`;
      attParams.push(end_date);
    }
    attDeptSql += ` GROUP BY d.id, d.department_code, d.department_name`;
    const attendanceDept = await query(attDeptSql, attParams);

    const attendanceSummary = attendanceDept.map(item => {
      const tot = Number(item.total_marked);
      const pres = Number(item.present_count);
      return {
        ...item,
        percentage: tot > 0 ? Math.round((pres / tot) * 100) : 100
      };
    });

    // 4. Assignment Completion Summary (Reviewed vs Submitted vs Pending)
    const [assignOverview] = await query(`
      SELECT 
        (SELECT COUNT(*) FROM assignments) as total_assignments,
        SUM(CASE WHEN sub.status = 'Reviewed' THEN 1 ELSE 0 END) as reviewed_count,
        SUM(CASE WHEN sub.status = 'Submitted' THEN 1 ELSE 0 END) as submitted_count,
        SUM(CASE WHEN sub.status = 'Pending' OR sub.id IS NULL THEN 1 ELSE 0 END) as pending_count
      FROM assignments a
      LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id
    `);

    // 5. Monthly Event & Registration Trend
    const monthlyEvents = await query(`
      SELECT 
        DATE_FORMAT(e.event_date, '%b %Y') as month,
        COUNT(DISTINCT e.id) as events_count,
        COUNT(r.id) as registrations_count
      FROM events e
      LEFT JOIN event_registrations r ON e.id = r.event_id AND r.status = 'Registered'
      GROUP BY DATE_FORMAT(e.event_date, '%b %Y'), YEAR(e.event_date), MONTH(e.event_date)
      ORDER BY YEAR(e.event_date) ASC, MONTH(e.event_date) ASC
    `);

    // 6. Recent Registrations (Students & Faculty)
    const recentRegistrations = await query(`
      SELECT u.id, u.full_name, u.email, u.role, u.student_id, u.faculty_id, u.created_at, d.department_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      ORDER BY u.created_at DESC
      LIMIT 6
    `);

    return res.status(200).json({
      success: true,
      counts: {
        totalStudents: Number(counts?.total_students || 0),
        totalFaculty: Number(counts?.total_faculty || 0),
        totalDepartments: Number(counts?.total_departments || 0),
        totalEvents: Number(counts?.total_events || 0),
        totalAssignments: Number(counts?.total_assignments || 0)
      },
      deptDistribution,
      attendanceSummary,
      assignOverview: {
        reviewed: Number(assignOverview?.reviewed_count || 0),
        submitted: Number(assignOverview?.submitted_count || 0),
        pending: Number(assignOverview?.pending_count || 0)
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
