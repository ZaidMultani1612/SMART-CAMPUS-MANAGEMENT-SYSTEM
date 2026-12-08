const mongoose = require('mongoose');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Announcement = require('../models/Announcement');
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
    const allAtt = await Attendance.find({ student_id: studentId }).lean();
    const totalClasses = allAtt.length;
    const attendedClasses = allAtt.filter(a => a.status === 'Present').length;
    const attendancePercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

    // 2. Subject-wise attendance for chart
    const subjects = departmentId && semester
      ? await Subject.find({ department_id: departmentId, semester }).lean()
      : [];

    const chartAttendance = subjects.map(sub => {
      const subLogs = allAtt.filter(a => String(a.subject_id) === String(sub._id));
      const tot = subLogs.length;
      const att = subLogs.filter(a => a.status === 'Present').length;
      return {
        subject: sub.subject_code,
        subject_name: sub.subject_name,
        percentage: tot > 0 ? Math.round((att / tot) * 100) : 100,
        attended: att,
        total: tot
      };
    });

    // 3. Assignments Summary
    const deptAssignments = departmentId
      ? await Assignment.find({ department_id: departmentId }).populate('subject_id', 'subject_name subject_code').sort({ due_date: 1 }).lean()
      : [];
    const studentSubs = await AssignmentSubmission.find({ student_id: studentId }).lean();
    const subMap = new Map(studentSubs.map(s => [String(s.assignment_id), s]));

    const totalAssignments = deptAssignments.length;
    const submittedCount = deptAssignments.filter(a => subMap.has(String(a._id))).length;
    const pendingAssignments = Math.max(0, totalAssignments - submittedCount);
    const completedAssignments = submittedCount;

    // 4. Upcoming Assignments (Top 4)
    const now = new Date();
    const upcomingAssignments = deptAssignments
      .filter(a => new Date(a.due_date) >= now)
      .slice(0, 4)
      .map(a => {
        const sub = subMap.get(String(a._id));
        return {
          id: a._id.toString(),
          title: a.title,
          due_date: a.due_date,
          status: a.status,
          subject_name: a.subject_id ? a.subject_id.subject_name : '',
          subject_code: a.subject_id ? a.subject_id.subject_code : '',
          submission_status: sub ? sub.status : null,
          submission_date: sub ? sub.submission_date : null,
          marks: sub ? sub.marks : null
        };
      });

    // 5. Upcoming Events (Top 4)
    const todayStr = new Date().toISOString().split('T')[0];
    const events = await Event.find({ event_date: { $gte: todayStr } })
      .populate('organizer_id', 'full_name')
      .sort({ event_date: 1 })
      .limit(4)
      .lean();

    const upcomingEvents = await Promise.all(
      events.map(async e => {
        const [registered_count, isReg] = await Promise.all([
          EventRegistration.countDocuments({ event_id: e._id, status: 'Registered' }),
          EventRegistration.exists({ event_id: e._id, student_id: studentId, status: 'Registered' })
        ]);
        return {
          ...e,
          id: e._id.toString(),
          organizer_name: e.organizer_id ? e.organizer_id.full_name : 'Campus Organizer',
          registered_count,
          is_registered: isReg ? 1 : 0
        };
      })
    );

    // 6. Recent Announcements (Top 4)
    const annFilter = departmentId ? { $or: [{ department_id: departmentId }, { department_id: null }] } : {};
    const anns = await Announcement.find(annFilter)
      .populate('author_id', 'full_name')
      .populate('department_id', 'department_name')
      .sort({ published_at: -1 })
      .limit(4)
      .lean();

    const recentAnnouncements = anns.map(a => ({
      ...a,
      id: a._id.toString(),
      author_name: a.author_id ? a.author_id.full_name : 'Admin',
      department_name: a.department_id ? a.department_id.department_name : null
    }));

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

    const subjects = departmentId && semester
      ? await Subject.find({ department_id: departmentId, semester })
          .populate('faculty_id', 'full_name email')
          .lean()
      : [];

    const allAtt = await Attendance.find({ student_id: studentId })
      .populate('subject_id', 'subject_name subject_code')
      .populate('faculty_id', 'full_name')
      .sort({ attendance_date: -1 })
      .lean();

    const formatted = subjects.map(sub => {
      const logs = allAtt.filter(a => String(a.subject_id?._id || a.subject_id) === String(sub._id));
      const tot = logs.length;
      const att = logs.filter(a => a.status === 'Present').length;
      const abs = logs.filter(a => a.status === 'Absent').length;
      const late = logs.filter(a => a.status === 'Late').length;
      return {
        subject_id: sub._id.toString(),
        subject_name: sub.subject_name,
        subject_code: sub.subject_code,
        semester: sub.semester,
        faculty_name: sub.faculty_id ? sub.faculty_id.full_name : null,
        faculty_email: sub.faculty_id ? sub.faculty_id.email : null,
        total_classes: tot,
        classes_attended: att,
        classes_absent: abs,
        classes_late: late,
        percentage: tot > 0 ? Math.round((att / tot) * 100) : 100
      };
    });

    const history = allAtt.slice(0, 30).map(a => ({
      id: a._id.toString(),
      attendance_date: a.attendance_date,
      status: a.status,
      subject_name: a.subject_id ? a.subject_id.subject_name : '',
      subject_code: a.subject_id ? a.subject_id.subject_code : '',
      faculty_name: a.faculty_id ? a.faculty_id.full_name : ''
    }));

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

    const docs = departmentId
      ? await Assignment.find({ department_id: departmentId })
          .populate('subject_id', 'subject_name subject_code')
          .populate('faculty_id', 'full_name')
          .sort({ due_date: 1 })
          .lean()
      : [];

    const subs = await AssignmentSubmission.find({ student_id: studentId }).lean();
    const subMap = new Map(subs.map(s => [String(s.assignment_id), s]));

    const assignments = docs.map(a => {
      const sub = subMap.get(String(a._id));
      return {
        id: a._id.toString(),
        title: a.title,
        description: a.description,
        due_date: a.due_date,
        assignment_status: a.status,
        created_at: a.created_at,
        subject_name: a.subject_id ? a.subject_id.subject_name : '',
        subject_code: a.subject_id ? a.subject_id.subject_code : '',
        faculty_name: a.faculty_id ? a.faculty_id.full_name : '',
        submission_id: sub ? sub._id.toString() : null,
        file_path: sub ? sub.file_path : null,
        file_name: sub ? sub.file_name : null,
        submission_date: sub ? sub.submission_date : null,
        marks: sub ? sub.marks : null,
        faculty_feedback: sub ? sub.faculty_feedback : null,
        submission_status: sub ? sub.status : 'Pending'
      };
    });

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
    const events = await Event.find()
      .populate('organizer_id', 'full_name')
      .populate('department_id', 'department_name')
      .sort({ event_date: 1 })
      .lean();

    const formatted = await Promise.all(
      events.map(async e => {
        const [registered_count, isReg] = await Promise.all([
          EventRegistration.countDocuments({ event_id: e._id, status: 'Registered' }),
          EventRegistration.exists({ event_id: e._id, student_id: studentId, status: 'Registered' })
        ]);
        return {
          ...e,
          id: e._id.toString(),
          organizer_name: e.organizer_id ? e.organizer_id.full_name : 'Campus Organizer',
          department_name: e.department_id ? e.department_id.department_name : null,
          registered_count,
          is_registered: Boolean(isReg),
          spots_left: Math.max(0, (e.maximum_participants || 100) - registered_count)
        };
      })
    );

    return res.status(200).json({
      success: true,
      events: formatted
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
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const regCount = await EventRegistration.countDocuments({ event_id: eventId, status: 'Registered' });
    if (regCount >= event.maximum_participants) {
      return res.status(400).json({ success: false, message: 'Event capacity has been reached.' });
    }

    const existing = await EventRegistration.findOne({ event_id: eventId, student_id: studentId });
    if (existing) {
      if (existing.status === 'Registered') {
        return res.status(400).json({ success: false, message: 'You are already registered for this event.' });
      }
      existing.status = 'Registered';
      existing.registration_date = new Date();
      await existing.save();
    } else {
      await EventRegistration.create({
        event_id: eventId,
        student_id: studentId,
        status: 'Registered'
      });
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
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: 'No active registration found to cancel.' });
    }

    const result = await EventRegistration.updateOne(
      { event_id: eventId, student_id: studentId, status: 'Registered' },
      { $set: { status: 'Cancelled' } }
    );

    if (result.matchedCount === 0) {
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
    const filter = departmentId ? { $or: [{ department_id: departmentId }, { department_id: null }] } : {};

    const docs = await Announcement.find(filter)
      .populate('author_id', 'full_name role')
      .populate('department_id', 'department_name')
      .sort({ published_at: -1 })
      .lean();

    const announcements = docs.map(a => ({
      id: a._id.toString(),
      title: a.title,
      description: a.description,
      priority: a.priority,
      published_at: a.published_at,
      author_name: a.author_id ? a.author_id.full_name : 'Admin',
      author_role: a.author_id ? a.author_id.role : 'admin',
      department_name: a.department_id ? a.department_id.department_name : null
    }));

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
