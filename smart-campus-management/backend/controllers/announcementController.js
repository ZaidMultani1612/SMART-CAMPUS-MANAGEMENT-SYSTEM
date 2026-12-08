const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const { ActivityLogService } = require('../models/ActivityLog');

const PRIORITY_ORDER = { Urgent: 0, Important: 1, Normal: 2 };

/**
 * @desc    Get announcements with optional department filter
 * @route   GET /api/announcements
 * @access  Private / Public
 */
const getAllAnnouncements = async (req, res) => {
  try {
    const { department_id } = req.query;
    const filter = {};
    if (department_id && mongoose.Types.ObjectId.isValid(department_id)) {
      filter.$or = [{ department_id }, { department_id: null }];
    }

    const docs = await Announcement.find(filter)
      .populate('author_id', 'full_name role')
      .populate('department_id', 'department_name department_code')
      .sort({ published_at: -1 })
      .lean();

    const announcements = docs
      .map(a => ({
        ...a,
        id: a._id.toString(),
        author_id: a.author_id ? a.author_id._id.toString() : null,
        author_name: a.author_id ? a.author_id.full_name : 'System',
        author_role: a.author_id ? a.author_id.role : 'admin',
        department_id: a.department_id ? a.department_id._id.toString() : null,
        department_name: a.department_id ? a.department_id.department_name : null,
        department_code: a.department_id ? a.department_id.department_code : null
      }))
      .sort((a, b) => {
        const pa = PRIORITY_ORDER[a.priority] ?? 2;
        const pb = PRIORITY_ORDER[b.priority] ?? 2;
        if (pa !== pb) return pa - pb;
        return new Date(b.published_at) - new Date(a.published_at);
      });

    return res.status(200).json({
      success: true,
      announcements
    });
  } catch (error) {
    console.error('getAllAnnouncements error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Create new announcement
 * @route   POST /api/announcements
 * @access  Private (Admin, Faculty)
 */
const createAnnouncement = async (req, res) => {
  try {
    const { title, description, department_id, priority } = req.body;
    const author_id = req.user.id;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required.'
      });
    }

    let targetDept = department_id && mongoose.Types.ObjectId.isValid(department_id) ? department_id : null;
    if (req.user.role === 'faculty') {
      targetDept = req.user.department_id || null;
    }

    const validPriority = ['Normal', 'Important', 'Urgent'].includes(priority) ? priority : 'Normal';

    const created = await Announcement.create({
      title: title.trim(),
      description: description.trim(),
      author_id,
      department_id: targetDept,
      priority: validPriority
    });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'CREATE_ANNOUNCEMENT',
      description: `Published announcement "${title}" [${validPriority}]`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Announcement published successfully.',
      announcementId: created._id.toString()
    });
  } catch (error) {
    console.error('createAnnouncement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update announcement
 * @route   PUT /api/announcements/:id
 * @access  Private (Admin, Author)
 */
const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    const { title, description, department_id, priority } = req.body;
    const existing = await Announcement.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    if (req.user.role !== 'admin' && existing.author_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this announcement.'
      });
    }

    const validPriority = priority && ['Normal', 'Important', 'Urgent'].includes(priority)
      ? priority
      : existing.priority;

    existing.title = title || existing.title;
    existing.description = description || existing.description;
    if (department_id !== undefined) {
      existing.department_id = department_id || null;
    }
    existing.priority = validPriority;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Announcement updated successfully.'
    });
  } catch (error) {
    console.error('updateAnnouncement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete announcement
 * @route   DELETE /api/announcements/:id
 * @access  Private (Admin, Author)
 */
const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    const existing = await Announcement.findById(id).populate('author_id', 'role');
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    if (req.user.role === 'faculty') {
      const authorRole = existing.author_id ? existing.author_id.role : null;
      const authorId = existing.author_id ? existing.author_id._id.toString() : null;
      if (authorRole === 'admin' || authorId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Faculty members cannot delete administrator announcements or announcements of other authors.'
        });
      }
    }

    await Announcement.deleteOne({ _id: id });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'DELETE_ANNOUNCEMENT',
      description: `Deleted announcement "${existing.title}"`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Announcement deleted successfully.'
    });
  } catch (error) {
    console.error('deleteAnnouncement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
};
