const { Event, EventRegistration, UserModel, Department } = require('../models/collections');
const { nextId } = require('../models/Counter');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, byId } = require('../utils/serialize');

const getAllEvents = async (req, res) => {
  try {
    const studentId = req.user ? req.user.id : null;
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
      const is_registered = studentId
        ? regs.some((r) => r.event_id === e.id && r.student_id === studentId)
        : false;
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
    console.error('getAllEvents error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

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

    const eventId = await nextId('events');
    await Event.create({
      id: eventId,
      title: title.trim(),
      description: description ? description.trim() : null,
      event_date,
      event_time,
      venue: venue.trim(),
      organizer_id: req.user.id,
      department_id: department_id ? parseInt(department_id, 10) : null,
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
      eventId
    });
  } catch (error) {
    console.error('createEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateEvent = async (req, res) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const {
      title,
      description,
      event_date,
      event_time,
      venue,
      department_id,
      maximum_participants
    } = req.body;

    const existing = await Event.findOne({ id: eventId }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this event.'
      });
    }

    await Event.updateOne(
      { id: eventId },
      {
        $set: {
          title: title || existing.title,
          description: description !== undefined ? description : existing.description,
          event_date: event_date || existing.event_date,
          event_time: event_time || existing.event_time,
          venue: venue || existing.venue,
          department_id: department_id !== undefined ? department_id || null : existing.department_id,
          maximum_participants: maximum_participants
            ? parseInt(maximum_participants, 10)
            : existing.maximum_participants
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.'
    });
  } catch (error) {
    console.error('updateEvent error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const existing = await Event.findOne({ id: eventId }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this event.'
      });
    }

    await Event.deleteOne({ id: eventId });
    await EventRegistration.deleteMany({ event_id: eventId });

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

const getEventRegistrations = async (req, res) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const event = await Event.findOne({ id: eventId }).lean();
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const registrations = await EventRegistration.find({ event_id: eventId })
      .sort({ registration_date: -1 })
      .lean();
    const students = await UserModel.find({ id: { $in: registrations.map((r) => r.student_id) } })
      .select('-password_hash')
      .lean();
    const depts = await Department.find({
      id: { $in: students.map((s) => s.department_id).filter(Boolean) }
    }).lean();
    const stMap = byId(students);
    const dMap = byId(depts);

    const rows = registrations.map((r) => {
      const u = stMap[r.student_id];
      return {
        registration_id: r.id,
        registration_date: r.registration_date,
        status: r.status,
        student_id: u ? u.id : r.student_id,
        full_name: u ? u.full_name : null,
        email: u ? u.email : null,
        roll_number: u ? u.student_id : null,
        semester: u ? u.semester : null,
        department_name: u && u.department_id && dMap[u.department_id] ? dMap[u.department_id].department_name : null
      };
    });

    return res.status(200).json({
      success: true,
      event: toPlain(event),
      registrations: rows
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
