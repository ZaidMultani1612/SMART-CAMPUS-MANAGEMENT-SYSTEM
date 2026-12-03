const { Announcement, UserModel, Department } = require('../models/collections');
const { nextId } = require('../models/Counter');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, byId } = require('../utils/serialize');

const PRIORITY_ORDER = { Urgent: 0, Important: 1, Normal: 2 };

const getAllAnnouncements = async (req, res) => {
  try {
    const { department_id } = req.query;
    const filter = {};
    if (department_id) {
      filter.$or = [{ department_id: Number(department_id) }, { department_id: null }];
    }

    const announcements = await Announcement.find(filter).lean();
    announcements.sort((a, b) => {
      const p = (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
      if (p !== 0) return p;
      return new Date(b.published_at) - new Date(a.published_at);
    });

    const users = await UserModel.find({ id: { $in: announcements.map((a) => a.author_id) } })
      .select('id full_name role')
      .lean();
    const depts = await Department.find({
      id: { $in: announcements.map((a) => a.department_id).filter(Boolean) }
    }).lean();
    const uMap = byId(users);
    const dMap = byId(depts);

    const rows = announcements.map((a) => ({
      ...toPlain(a),
      author_name: uMap[a.author_id] ? uMap[a.author_id].full_name : null,
      author_role: uMap[a.author_id] ? uMap[a.author_id].role : null,
      department_name: a.department_id && dMap[a.department_id] ? dMap[a.department_id].department_name : null,
      department_code: a.department_id && dMap[a.department_id] ? dMap[a.department_id].department_code : null
    }));

    return res.status(200).json({
      success: true,
      announcements: rows
    });
  } catch (error) {
    console.error('getAllAnnouncements error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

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

    let targetDept = department_id ? parseInt(department_id, 10) : null;
    if (req.user.role === 'faculty') {
      targetDept = req.user.department_id;
    }

    const validPriority = ['Normal', 'Important', 'Urgent'].includes(priority) ? priority : 'Normal';
    const announcementId = await nextId('announcements');

    await Announcement.create({
      id: announcementId,
      title: title.trim(),
      description: description.trim(),
      author_id,
      department_id: targetDept,
      priority: validPriority,
      published_at: new Date()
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
      announcementId
    });
  } catch (error) {
    console.error('createAnnouncement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, description, department_id, priority } = req.body;

    const existing = await Announcement.findOne({ id }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    if (req.user.role !== 'admin' && existing.author_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this announcement.'
      });
    }

    const validPriority = priority && ['Normal', 'Important', 'Urgent'].includes(priority)
      ? priority
      : existing.priority;

    await Announcement.updateOne(
      { id },
      {
        $set: {
          title: title || existing.title,
          description: description || existing.description,
          department_id: department_id !== undefined ? department_id || null : existing.department_id,
          priority: validPriority
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Announcement updated successfully.'
    });
  } catch (error) {
    console.error('updateAnnouncement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await Announcement.findOne({ id }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    const author = await UserModel.findOne({ id: existing.author_id }).lean();

    if (req.user.role === 'faculty') {
      if ((author && author.role === 'admin') || existing.author_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Faculty members cannot delete administrator announcements or announcements of other authors.'
        });
      }
    }

    await Announcement.deleteOne({ id });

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
