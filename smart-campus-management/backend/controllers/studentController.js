const User = require('../models/User');
const {
  Subject,
  Attendance,
  Assignment,
  AssignmentSubmission,
  Event,
  EventRegistration,
  Announcement,
  UserModel,
  Department
} = require('../models/collections');
const { nextId } = require('../models/Counter');
const { FeedbackService } = require('../models/Feedback');
const { ActivityLogService } = require('../models/ActivityLog');
const { NotificationService } = require('../models/Notification');
const { toPlain, todayStr, byId } = require('../utils/serialize');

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

const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;
    const semester = req.user.semester;

    const attendanceRows = await Attendance.find({ student_id: studentId }).lean();
    const totalClasses = attendanceRows.length;
    const attendedClasses = attendanceRows.filter((a) => a.status === 'Present').length;
    const attendancePercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

    const subjects = await Subject.find({ department_id: departmentId, semester }).lean();
    const chartAttendance = subjects.map((sub) => {
      const rows = attendanceRows.filter((a) => a.subject_id === sub.id);
      const tot = rows.length;
      const att = rows.filter((a) => a.status === 'Present').length;
      return {
        subject: sub.subject_code,
        subject_name: sub.subject_name,
        percentage: tot > 0 ? Math.round((att / tot) * 100) : 100,
        attended: att,
        total: tot
      };
    });

    const assignments = await Assignment.find({ department_id: departmentId }).lean();
    const submissions = await AssignmentSubmission.find({
      student_id: studentId,
      assignment_id: { $in: assignments.map((a) => a.id) }
    }).lean();
    const submittedCount = submissions.length;
    const totalAssignments = assignments.length;
    const pendingAssignments = Math.max(0, totalAssignments - submittedCount);
    const completedAssignments = submittedCount;

    const now = new Date();
    const subjectMap = byId(await Subject.find({ id: { $in: assignments.map((a) => a.subject_id) } }).lean());
    const upcomingAssignments = assignments
      .filter((a) => new Date(a.due_date) >= now)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 4)
      .map((a) => {
        const sub = submissions.find((s) => s.assignment_id === a.id);
        const subj = subjectMap[a.subject_id];
        return {
          id: a.id,
          title: a.title,
          due_date: a.due_date,
          status: a.status,
          subject_name: subj ? subj.subject_name : null,
          subject_code: subj ? subj.subject_code : null,
          submission_status: sub ? sub.status : null,
          submission_date: sub ? sub.submission_date : null,
          marks: sub ? sub.marks : null
        };
      });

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
    const orgMap = byId(organizers);
    const upcomingEvents = await Promise.all(
      upcomingEventDocs.map(async (e) => {
        const registered_count = await EventRegistration.countDocuments({
          event_id: e.id,
          status: 'Registered'
        });
        const is_registered = await EventRegistration.countDocuments({
          event_id: e.id,
          student_id: studentId,
          status: 'Registered'
        });
        return {
          ...toPlain(e),
          organizer_name: orgMap[e.organizer_id] ? orgMap[e.organizer_id].full_name : null,
          registered_count,
          is_registered
        };
      })
    );

    const announcementDocs = await Announcement.find({
      $or: [{ department_id: null }, { department_id: departmentId }]
    })
      .sort({ published_at: -1 })
      .limit(4)
      .lean();
    const authors = await UserModel.find({
      id: { $in: announcementDocs.map((a) => a.author_id) }
    })
      .select('id full_name')
      .lean();
    const depts = await Department.find({
      id: { $in: announcementDocs.map((a) => a.department_id).filter(Boolean) }
    }).lean();
    const authorMap = byId(authors);
    const deptMap = byId(depts);
    const recentAnnouncements = announcementDocs.map((a) => ({
      ...toPlain(a),
      author_name: authorMap[a.author_id] ? authorMap[a.author_id].full_name : null,
      department_name: a.department_id && deptMap[a.department_id] ? deptMap[a.department_id].department_name : null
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

const getAttendance = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;
    const semester = req.user.semester;

    const subjects = await Subject.find({ department_id: departmentId, semester }).lean();
    const facultyIds = subjects.map((s) => s.faculty_id).filter(Boolean);
    const faculty = await UserModel.find({ id: { $in: facultyIds } })
      .select('id full_name email')
      .lean();
    const facultyMap = byId(faculty);
    const attendanceRows = await Attendance.find({ student_id: studentId }).lean();

    const formatted = subjects.map((item) => {
      const rows = attendanceRows.filter((a) => a.subject_id === item.id);
      const tot = rows.length;
      const att = rows.filter((a) => a.status === 'Present').length;
      const f = facultyMap[item.faculty_id];
      return {
        subject_id: item.id,
        subject_name: item.subject_name,
        subject_code: item.subject_code,
        semester: item.semester,
        faculty_name: f ? f.full_name : null,
        faculty_email: f ? f.email : null,
        total_classes: tot,
        classes_attended: att,
        classes_absent: rows.filter((a) => a.status === 'Absent').length,
        classes_late: rows.filter((a) => a.status === 'Late').length,
        percentage: tot > 0 ? Math.round((att / tot) * 100) : 100
      };
    });

    const historyRows = await Attendance.find({ student_id: studentId })
      .sort({ attendance_date: -1 })
      .limit(30)
      .lean();
    const histSubjects = await Subject.find({
      id: { $in: historyRows.map((h) => h.subject_id) }
    }).lean();
    const histFaculty = await UserModel.find({
      id: { $in: historyRows.map((h) => h.faculty_id) }
    })
      .select('id full_name')
      .lean();
    const hsMap = byId(histSubjects);
    const hfMap = byId(histFaculty);
    const history = historyRows.map((a) => ({
      id: a.id,
      attendance_date: a.attendance_date,
      status: a.status,
      subject_name: hsMap[a.subject_id] ? hsMap[a.subject_id].subject_name : null,
      subject_code: hsMap[a.subject_id] ? hsMap[a.subject_id].subject_code : null,
      faculty_name: hfMap[a.faculty_id] ? hfMap[a.faculty_id].full_name : null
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

const getAssignments = async (req, res) => {
  try {
    const studentId = req.user.id;
    const departmentId = req.user.department_id;

    const assignments = await Assignment.find({ department_id: departmentId }).sort({ due_date: 1 }).lean();
    const subjects = await Subject.find({ id: { $in: assignments.map((a) => a.subject_id) } }).lean();
    const faculty = await UserModel.find({ id: { $in: assignments.map((a) => a.faculty_id) } })
      .select('id full_name')
      .lean();
    const submissions = await AssignmentSubmission.find({
      student_id: studentId,
      assignment_id: { $in: assignments.map((a) => a.id) }
    }).lean();
    const sMap = byId(subjects);
    const fMap = byId(faculty);
    const subMap = Object.fromEntries(submissions.map((s) => [s.assignment_id, s]));

    const rows = assignments.map((a) => {
      const sub = subMap[a.id];
      const subj = sMap[a.subject_id];
      const fac = fMap[a.faculty_id];
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        due_date: a.due_date,
        assignment_status: a.status,
        created_at: a.created_at,
        subject_name: subj ? subj.subject_name : null,
        subject_code: subj ? subj.subject_code : null,
        faculty_name: fac ? fac.full_name : null,
        submission_id: sub ? sub.id : null,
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
      assignments: rows
    });
  } catch (error) {
    console.error('getAssignments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getEvents = async (req, res) => {
  try {
    const studentId = req.user.id;
    const events = await Event.find().sort({ event_date: 1 }).lean();
    const users = await UserModel.find({ id: { $in: events.map((e) => e.organizer_id) } })
      .select('id full_name')
      .lean();
    const depts = await Department.find({
      id: { $in: events.map((e) => e.department_id).filter(Boolean) }
    }).lean();
    const regs = await EventRegistration.find({ status: 'Registered' }).lean();
    const uMap = byId(users);
    const dMap = byId(depts);

    const formatted = events.map((e) => {
      const registered_count = regs.filter((r) => r.event_id === e.id).length;
      const is_registered = regs.some((r) => r.event_id === e.id && r.student_id === studentId);
      return {
        ...toPlain(e),
        organizer_name: uMap[e.organizer_id] ? uMap[e.organizer_id].full_name : null,
        department_name: e.department_id && dMap[e.department_id] ? dMap[e.department_id].department_name : null,
        registered_count,
        is_registered: Boolean(is_registered),
        spots_left: Math.max(0, e.maximum_participants - registered_count)
      };
    });

    return res.status(200).json({
      success: true,
      events: formatted
    });
  } catch (error) {
    console.error('getEvents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const registerForEvent = async (req, res) => {
  try {
    const studentId = req.user.id;
    const eventId = parseInt(req.params.eventId, 10);

    const event = await Event.findOne({ id: eventId }).lean();
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const count = await EventRegistration.countDocuments({ event_id: eventId, status: 'Registered' });
    if (count >= event.maximum_participants) {
      return res.status(400).json({ success: false, message: 'Event capacity has been reached.' });
    }

    const existing = await EventRegistration.findOne({ event_id: eventId, student_id: studentId }).lean();
    if (existing) {
      if (existing.status === 'Registered') {
        return res.status(400).json({ success: false, message: 'You are already registered for this event.' });
      }
      await EventRegistration.updateOne(
        { id: existing.id },
        { $set: { status: 'Registered', registration_date: new Date() } }
      );
    } else {
      await EventRegistration.create({
        id: await nextId('event_registrations'),
        event_id: eventId,
        student_id: studentId,
        status: 'Registered',
        registration_date: new Date()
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

const cancelEventRegistration = async (req, res) => {
  try {
    const studentId = req.user.id;
    const eventId = parseInt(req.params.eventId, 10);

    const result = await EventRegistration.updateOne(
      { event_id: eventId, student_id: studentId, status: 'Registered' },
      { $set: { status: 'Cancelled' } }
    );

    if (result.modifiedCount === 0) {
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

const getAnnouncements = async (req, res) => {
  try {
    const departmentId = req.user.department_id;
    const announcements = await Announcement.find({
      $or: [{ department_id: null }, { department_id: departmentId }]
    })
      .sort({ published_at: -1 })
      .lean();
    const users = await UserModel.find({ id: { $in: announcements.map((a) => a.author_id) } })
      .select('id full_name role')
      .lean();
    const depts = await Department.find({
      id: { $in: announcements.map((a) => a.department_id).filter(Boolean) }
    }).lean();
    const uMap = byId(users);
    const dMap = byId(depts);

    const rows = announcements.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      priority: a.priority,
      published_at: a.published_at,
      author_name: uMap[a.author_id] ? uMap[a.author_id].full_name : null,
      author_role: uMap[a.author_id] ? uMap[a.author_id].role : null,
      department_name: a.department_id && dMap[a.department_id] ? dMap[a.department_id].department_name : null
    }));

    return res.status(200).json({
      success: true,
      announcements: rows
    });
  } catch (error) {
    console.error('getAnnouncements error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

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
