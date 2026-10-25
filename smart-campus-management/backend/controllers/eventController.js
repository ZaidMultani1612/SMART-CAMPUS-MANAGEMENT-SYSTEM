const { query } = require('../config/mysql');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get all events (public/authenticated)
 * @route   GET /api/events
 * @access  Private
 */
const getAllEvents = async (req, res) => {
  try {
    const studentId = req.user ? req.user.id : null;

    const sql = `
      SELECT 
        e.*,
        u.full_name as organizer_name,
        d.department_name,
        (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND status = 'Registered') as registered_count,
        ${studentId ? `(SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id AND student_id = ${studentId} AND status = 'Registered')` : '0'} as is_registered
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      LEFT JOIN departments d ON e.department_id = d.id
      ORDER BY e.event_date ASC
    `;
    const events = await query(sql);

    const formatted = events.map(e => ({
      ...e,
      is_registered: Boolean(e.is_registered),
      spots_left: Math.max(0, e.maximum_participants - e.registered_count)
    }));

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

    const organizer_id = req.user.id;
    const maxCapacity = maximum_participants ? parseInt(maximum_participants, 10) : 100;
    const deptId = department_id ? parseInt(department_id, 10) : null;

    const sql = `
      INSERT INTO events (title, description, event_date, event_time, venue, organizer_id, department_id, maximum_participants)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await query(sql, [
      title.trim(),
      description ? description.trim() : null,
      event_date,
      event_time,
      venue.trim(),
      organizer_id,
      deptId,
      maxCapacity
    ]);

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
      eventId: result.insertId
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

    const [existing] = await query('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this event.'
      });
    }

    const sql = `
      UPDATE events
      SET title = ?, description = ?, event_date = ?, event_time = ?, venue = ?, department_id = ?, maximum_participants = ?
      WHERE id = ?
    `;
    await query(sql, [
      title || existing.title,
      description !== undefined ? description : existing.description,
      event_date || existing.event_date,
      event_time || existing.event_time,
      venue || existing.venue,
      department_id !== undefined ? (department_id || null) : existing.department_id,
      maximum_participants ? parseInt(maximum_participants, 10) : existing.maximum_participants,
      eventId
    ]);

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
    const eventId = parseInt(req.params.id, 10);

    const [existing] = await query('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this event.'
      });
    }

    await query('DELETE FROM events WHERE id = ?', [eventId]);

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
    const eventId = parseInt(req.params.id, 10);

    const [event] = await query('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const sql = `
      SELECT 
        r.id as registration_id,
        r.registration_date,
        r.status,
        u.id as student_id,
        u.full_name,
        u.email,
        u.student_id as roll_number,
        u.semester,
        d.department_name
      FROM event_registrations r
      JOIN users u ON r.student_id = u.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE r.event_id = ?
      ORDER BY r.registration_date DESC
    `;
    const registrations = await query(sql, [eventId]);

    return res.status(200).json({
      success: true,
      event,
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
