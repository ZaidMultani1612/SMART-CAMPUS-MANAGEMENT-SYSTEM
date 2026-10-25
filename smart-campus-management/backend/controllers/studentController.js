const { query } = require('../config/mysql');
const User = require('../models/User');
const { FeedbackService } = require('../models/Feedback');
const { ActivityLogService } = require('../models/ActivityLog');
const { NotificationService } = require('../models/Notification');

/**
 * @desc    Get student profile
 * @route   GET /api/students/profile
 * @access  Private (Student)
 */
const getProfile = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }
    return res.status(200).json({ success: true, profile: student });
  } catch (error) {
    console.error('getProfile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update student profile (phone, avatar only)
 * @route   PUT /api/students/profile
 * @access  Private (Student)
 */
const updateProfile = async (req, res) => {
  try {
    const { phone, avatar } = req.body;
    const studentId = req.user.id;

    const fieldsToUpdate = {};
    if (phone !== undefined) fieldsToUpdate.phone = phone.trim();
    if (avatar !== undefined) fieldsToUpdate.avatar = avatar.trim();

    await User.update(studentId, fieldsToUpdate);
    const updated = await User.findById(studentId);

    await ActivityLogService.log({
      userId: studentId,
      userName: req.user.full_name,
      action: 'UPDATE_PROFILE',
      description: 'Student updated profile contact information.',
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: updated
    });
  } catch (error) {
    console.error('updateProfile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get comprehensive student dashboard data
 * @route   GET /api/students/dashboard
 * @access  Private (Student)
 */
const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;
    const semester = req.user.semester;

    // 1. Attendance Summary
    const attendanceSql = `
      SELECT 
        COUNT(*) as total_classes,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as attended_classes
      FROM attendance
      WHERE student_id = ?
    `;
    const [attStats] = await query(attendanceSql, [studentId]);
    const totalClasses = Number(attStats?.total_classes || 0);
    const attendedClasses = Number(attStats?.attended_classes || 0);
    const attendancePercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

    // 2. Subject-wise attendance for chart
    const subAttSql = `
      SELECT 
        s.id, s.subject_name, s.subject_code,
        COUNT(a.id) as total,
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as attended
      FROM subjects s
      LEFT JOIN attendance a ON s.id = a.subject_id AND a.student_id = ?
      WHERE s.department_id = ? AND s.semester = ?
      GROUP BY s.id, s.subject_name, s.subject_code
    `;
    const subjectAttendance = await query(subAttSql, [studentId, departmentId, semester]);
    const chartAttendance = subjectAttendance.map(sub => {
      const tot = Number(sub.total);
      const att = Number(sub.attended);
      return {
        subject: sub.subject_code,
        subject_name: sub.subject_name,
        percentage: tot > 0 ? Math.round((att / tot) * 100) : 100,
        attended: att,
        total: tot
      };
    });

    // 3. Assignments Summary
    const assignStatsSql = `
      SELECT 
        COUNT(a.id) as total_assignments,
        COUNT(sub.id) as submitted_count,
        SUM(CASE WHEN sub.status = 'Reviewed' THEN 1 ELSE 0 END) as reviewed_count
      FROM assignments a
      LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id AND sub.student_id = ?
      WHERE a.department_id = ?
    `;
    const [assignStats] = await query(assignStatsSql, [studentId, departmentId]);
    const totalAssignments = Number(assignStats?.total_assignments || 0);
    const submittedCount = Number(assignStats?.submitted_count || 0);
    const pendingAssignments = Math.max(0, totalAssignments - submittedCount);
    const completedAssignments = submittedCount;

    // 4. Upcoming Assignments (Top 4)
    const upcomingAssignmentsSql = `
      SELECT a.id, a.title, a.due_date, a.status, s.subject_name, s.subject_code,
             sub.status as submission_status, sub.submission_date, sub.marks
      FROM assignments a
      JOIN subjects s ON a.subject_id = s.id
      LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id AND sub.student_id = ?
      WHERE a.department_id = ? AND a.due_date >= NOW()
      ORDER BY a.due_date ASC
      LIMIT 4
    `;
    const upcomingAssignments = await query(upcomingAssignmentsSql, [studentId, departmentId]);

    // 5. Upcoming Events (Top 4)
    const eventsSql = `
      SELECT e.*, 
             u.full_name as organizer_name,
             (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND status = 'Registered') as registered_count,
             (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND student_id = ? AND status = 'Registered') as is_registered
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.event_date >= CURDATE()
      ORDER BY e.event_date ASC
      LIMIT 4
    `;
    const upcomingEvents = await query(eventsSql, [studentId]);

    // 6. Recent Announcements (Top 4)
    const announcementsSql = `
      SELECT a.*, u.full_name as author_name, d.department_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      LEFT JOIN departments d ON a.department_id = d.id
      WHERE a.department_id IS NULL OR a.department_id = ?
      ORDER BY a.published_at DESC
      LIMIT 4
    `;
    const recentAnnouncements = await query(announcementsSql, [departmentId]);

    return res.status(200).json({
      success: true,
      data: {
        welcomeMessage: `Welcome back, ${req.user.full_name}!`,
        stats: {
          attendancePercentage,
          pendingAssignments,
          upcomingEventsCount: upcomingEvents.length,
          completedAssignments,
          totalClasses,
          attendedClasses
        },
        chartAttendance,
        upcomingAssignments,
        upcomingEvents,
        recentAnnouncements
      }
    });
  } catch (error) {
    console.error('getDashboard error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get detailed subject-wise attendance for student
 * @route   GET /api/students/attendance
 * @access  Private (Student)
 */
const getAttendance = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;
    const semester = req.user.semester;

    // Subjects assigned for student's department and semester
    const sql = `
      SELECT 
        s.id as subject_id,
        s.subject_name,
        s.subject_code,
        s.semester,
        f.full_name as faculty_name,
        f.email as faculty_email,
        COUNT(a.id) as total_classes,
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as classes_attended,
        SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as classes_absent,
        SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) as classes_late
      FROM subjects s
      LEFT JOIN users f ON s.faculty_id = f.id
      LEFT JOIN attendance a ON s.id = a.subject_id AND a.student_id = ?
      WHERE s.department_id = ? AND s.semester = ?
      GROUP BY s.id, s.subject_name, s.subject_code, s.semester, f.full_name, f.email
    `;
    const subjects = await query(sql, [studentId, departmentId, semester]);

    const formatted = subjects.map(item => {
      const tot = Number(item.total_classes);
      const att = Number(item.classes_attended);
      const percentage = tot > 0 ? Math.round((att / tot) * 100) : 100;
      return {
        ...item,
        total_classes: tot,
        classes_attended: att,
        classes_absent: Number(item.classes_absent),
        classes_late: Number(item.classes_late),
        percentage
      };
    });

    // Recent individual attendance logs
    const historySql = `
      SELECT a.id, a.attendance_date, a.status, s.subject_name, s.subject_code, f.full_name as faculty_name
      FROM attendance a
      JOIN subjects s ON a.subject_id = s.id
      JOIN users f ON a.faculty_id = f.id
      WHERE a.student_id = ?
      ORDER BY a.attendance_date DESC
      LIMIT 30
    `;
    const history = await query(historySql, [studentId]);

    return res.status(200).json({
      success: true,
      subjects: formatted,
      history
    });
  } catch (error) {
    console.error('getAttendance error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get assignments for student
 * @route   GET /api/students/assignments
 * @access  Private (Student)
 */
const getAssignments = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;

    const sql = `
      SELECT 
        a.id, a.title, a.description, a.due_date, a.status as assignment_status, a.created_at,
        s.subject_name, s.subject_code,
        f.full_name as faculty_name,
        sub.id as submission_id,
        sub.file_path,
        sub.file_name,
        sub.submission_date,
        sub.marks,
        sub.faculty_feedback,
        COALESCE(sub.status, 'Pending') as submission_status
      FROM assignments a
      JOIN subjects s ON a.subject_id = s.id
      JOIN users f ON a.faculty_id = f.id
      LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id AND sub.student_id = ?
      WHERE a.department_id = ?
      ORDER BY a.due_date ASC
    `;
    const assignments = await query(sql, [studentId, departmentId]);

    return res.status(200).json({
      success: true,
      assignments
    });
  } catch (error) {
    console.error('getAssignments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get college events for student
 * @route   GET /api/students/events
 * @access  Private (Student)
 */
const getEvents = async (req, res) => {
  try {
    const studentId = req.user.id;

    const sql = `
      SELECT 
        e.*,
        u.full_name as organizer_name,
        d.department_name,
        (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND status = 'Registered') as registered_count,
        (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND student_id = ? AND status = 'Registered') as is_registered
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      LEFT JOIN departments d ON e.department_id = d.id
      ORDER BY e.event_date ASC
    `;
    const events = await query(sql, [studentId]);

    return res.status(200).json({
      success: true,
      events: events.map(e => ({
        ...e,
        is_registered: Boolean(e.is_registered),
        spots_left: Math.max(0, e.maximum_participants - e.registered_count)
      }))
    });
  } catch (error) {
    console.error('getEvents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Register for a college event
 * @route   POST /api/students/events/:eventId/register
 * @access  Private (Student)
 */
const registerForEvent = async (req, res) => {
  try {
    const studentId = req.user.id;
    const eventId = parseInt(req.params.eventId, 10);

    // 1. Verify event exists
    const [event] = await query('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // 2. Check capacity
    const [regCount] = await query(
      "SELECT COUNT(*) as count FROM event_registrations WHERE event_id = ? AND status = 'Registered'",
      [eventId]
    );
    if (regCount.count >= event.maximum_participants) {
      return res.status(400).json({ success: false, message: 'Event capacity has been reached.' });
    }

    // 3. Check duplicate registration
    const [existing] = await query(
      'SELECT * FROM event_registrations WHERE event_id = ? AND student_id = ?',
      [eventId, studentId]
    );

    if (existing) {
      if (existing.status === 'Registered') {
        return res.status(400).json({ success: false, message: 'You are already registered for this event.' });
      } else {
        // Re-activate registration
        await query(
          "UPDATE event_registrations SET status = 'Registered', registration_date = CURRENT_TIMESTAMP WHERE id = ?",
          [existing.id]
        );
      }
    } else {
      await query(
        "INSERT INTO event_registrations (event_id, student_id, status) VALUES (?, ?, 'Registered')",
        [eventId, studentId]
      );
    }

    await NotificationService.create({
      userId: studentId,
      title: 'Event Registration Confirmed',
      message: `You successfully registered for "${event.title}".`,
      type: 'event'
    });

    await ActivityLogService.log({
      userId: studentId,
      userName: req.user.full_name,
      action: 'EVENT_REGISTER',
      description: `Registered for event "${event.title}"`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Successfully registered for event!'
    });
  } catch (error) {
    console.error('registerForEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Cancel event registration
 * @route   POST /api/students/events/:eventId/cancel
 * @access  Private (Student)
 */
const cancelEventRegistration = async (req, res) => {
  try {
    const studentId = req.user.id;
    const eventId = parseInt(req.params.eventId, 10);

    const result = await query(
      "UPDATE event_registrations SET status = 'Cancelled' WHERE event_id = ? AND student_id = ? AND status = 'Registered'",
      [eventId, studentId]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({ success: false, message: 'No active registration found to cancel.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Event registration cancelled successfully.'
    });
  } catch (error) {
    console.error('cancelEventRegistration error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get announcements for student
 * @route   GET /api/students/announcements
 * @access  Private (Student)
 */
const getAnnouncements = async (req, res) => {
  try {
    const departmentId = req.user.department_id;

    const sql = `
      SELECT 
        a.id, a.title, a.description, a.priority, a.published_at,
        u.full_name as author_name, u.role as author_role,
        d.department_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      LEFT JOIN departments d ON a.department_id = d.id
      WHERE a.department_id IS NULL OR a.department_id = ?
      ORDER BY a.published_at DESC
    `;
    const announcements = await query(sql, [departmentId]);

    return res.status(200).json({
      success: true,
      announcements
    });
  } catch (error) {
    console.error('getAnnouncements error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Submit feedback (Stored in MongoDB)
 * @route   POST /api/students/feedback
 * @access  Private (Student)
 */
const submitFeedback = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { category, subject, description, rating } = req.body;

    if (!category || !subject || !description || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Category, subject, description, and rating (1-5) are all required.'
      });
    }

    const saved = await FeedbackService.create({
      studentId,
      studentName: req.user.full_name,
      category,
      subject: subject.trim(),
      description: description.trim(),
      rating: Number(rating)
    });

    await ActivityLogService.log({
      userId: studentId,
      userName: req.user.full_name,
      action: 'FEEDBACK_SUBMIT',
      description: `Submitted feedback for ${category}: "${subject}"`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been submitted successfully.',
      feedback: saved
    });
  } catch (error) {
    console.error('submitFeedback error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get student's own feedback list (from MongoDB)
 * @route   GET /api/students/feedback
 * @access  Private (Student)
 */
const getMyFeedback = async (req, res) => {
  try {
    const studentId = req.user.id;
    const feedbackList = await FeedbackService.findByStudentId(studentId);

    return res.status(200).json({
      success: true,
      feedback: feedbackList
    });
  } catch (error) {
    console.error('getMyFeedback error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getDashboard,
  getAttendance,
  getAssignments,
  getEvents,
  registerForEvent,
  cancelEventRegistration,
  getAnnouncements,
  submitFeedback,
  getMyFeedback
};
