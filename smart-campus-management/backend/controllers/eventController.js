const mongoose = require('mongoose');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get all events (public/authenticated)
 * @route   GET /api/events
 * @access  Private
 */
const getAllEvents = async (req, res) => {
  try {
    const studentId = req.user ? req.user.id : null;
    const events = await Event.find()
      .populate('organizer_id', 'full_name')
      .populate('department_id', 'department_name')
      .sort({ event_date: 1 })
      .lean();

    const formatted = await Promise.all(
      events.map(async (e) => {
        const [registered_count, userReg] = await Promise.all([
          EventRegistration.countDocuments({ event_id: e._id, status: 'Registered' }),
          studentId
            ? EventRegistration.exists({ event_id: e._id, student_id: studentId, status: 'Registered' })
            : Promise.resolve(null)
        ]);
        return {
          ...e,
          id: e._id.toString(),
          organizer_id: e.organizer_id ? e.organizer_id._id.toString() : null,
          organizer_name: e.organizer_id ? e.organizer_id.full_name : 'Campus Organizer',
          department_id: e.department_id ? e.department_id._id.toString() : null,
          department_name: e.department_id ? e.department_id.department_name : null,
          registered_count,
          is_registered: Boolean(userReg),
          spots_left: Math.max(0, (e.maximum_participants || 100) - registered_count)
        };
      })
    );

    return res.status(200).json({
      success: true,
      events: formatted
    });
  } catch (error) {
    console.error('getAllEvents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Create new event (Admin or Faculty)
 * @route   POST /api/events
 * @access  Private (Admin, Faculty)
 */
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      event_date,
      event_time,
      venue,
      department_id,
      maximum_participants
    } = req.body;

    if (!title || !event_date || !event_time || !venue) {
      return res.status(400).json({
        success: false,
        message: 'Title, event_date, event_time, and venue are required.'
      });
    }

    const created = await Event.create({
      title: title.trim(),
      description: description ? description.trim() : null,
      event_date,
      event_time,
      venue: venue.trim(),
      organizer_id: req.user.id,
      department_id: department_id && mongoose.Types.ObjectId.isValid(department_id) ? department_id : null,
      maximum_participants: maximum_participants ? parseInt(maximum_participants, 10) : 100
    });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'CREATE_EVENT',
      description: `Created campus event "${title}" on ${event_date}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      eventId: created._id.toString()
    });
  } catch (error) {
    console.error('createEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update existing event
 * @route   PUT /api/events/:id
 * @access  Private (Admin, Event Organizer)
 */
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const existing = await Event.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this event.'
      });
    }

    const {
      title,
      description,
      event_date,
      event_time,
      venue,
      department_id,
      maximum_participants
    } = req.body;

    existing.title = title || existing.title;
    if (description !== undefined) existing.description = description;
    existing.event_date = event_date || existing.event_date;
    existing.event_time = event_time || existing.event_time;
    existing.venue = venue || existing.venue;
    if (department_id !== undefined) existing.department_id = department_id || null;
    if (maximum_participants) existing.maximum_participants = parseInt(maximum_participants, 10);
    await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.'
    });
  } catch (error) {
    console.error('updateEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete event
 * @route   DELETE /api/events/:id
 * @access  Private (Admin, Event Organizer)
 */
const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const existing = await Event.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this event.'
      });
    }

    await EventRegistration.deleteMany({ event_id: id });
    await Event.deleteOne({ _id: id });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'DELETE_EVENT',
      description: `Deleted event "${existing.title}"`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully.'
    });
  } catch (error) {
    console.error('deleteEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get registered students for an event
 * @route   GET /api/events/:id/registrations
 * @access  Private (Admin, Faculty)
 */
const getEventRegistrations = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const regs = await EventRegistration.find({ event_id: id })
      .populate({
        path: 'student_id',
        select: 'full_name email student_id semester department_id',
        populate: { path: 'department_id', select: 'department_name' }
      })
      .sort({ registration_date: -1 })
      .lean();

    const registrations = regs.map(r => ({
      registration_id: r._id.toString(),
      registration_date: r.registration_date,
      status: r.status,
      student_id: r.student_id ? r.student_id._id.toString() : null,
      full_name: r.student_id ? r.student_id.full_name : 'Unknown',
      email: r.student_id ? r.student_id.email : '',
      roll_number: r.student_id ? r.student_id.student_id : '',
      semester: r.student_id ? r.student_id.semester : null,
      department_name: r.student_id?.department_id?.department_name || null
    }));

    return res.status(200).json({
      success: true,
      event: { ...event, id: event._id.toString() },
      registrations
    });
  } catch (error) {
    console.error('getEventRegistrations error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
};
