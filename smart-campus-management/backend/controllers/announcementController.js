const { query } = require('../config/mysql');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get announcements with optional department filter
 * @route   GET /api/announcements
 * @access  Private / Public
 */
const getAllAnnouncements = async (req, res) => {
  try {
    const { department_id } = req.query;

    let sql = `
      SELECT 
        a.*,
        u.full_name as author_name,
        u.role as author_role,
        d.department_name,
        d.department_code
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      LEFT JOIN departments d ON a.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (department_id) {
      sql += ` AND (a.department_id = ? OR a.department_id IS NULL)`;
      params.push(department_id);
    }

    sql += ` ORDER BY FIELD(a.priority, 'Urgent', 'Important', 'Normal'), a.published_at DESC`;
    const announcements = await query(sql, params);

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

    // Role check: Faculty can only post for their own department (or their assigned subjects)
    let targetDept = department_id ? parseInt(department_id, 10) : null;
    if (req.user.role === 'faculty') {
      targetDept = req.user.department_id;
    }

    const validPriority = ['Normal', 'Important', 'Urgent'].includes(priority) ? priority : 'Normal';

    const sql = `
      INSERT INTO announcements (title, description, author_id, department_id, priority)
      VALUES (?, ?, ?, ?, ?)
    `;
    const result = await query(sql, [
      title.trim(),
      description.trim(),
      author_id,
      targetDept,
      validPriority
    ]);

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
      announcementId: result.insertId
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
    const id = parseInt(req.params.id, 10);
    const { title, description, department_id, priority } = req.body;

    const [existing] = await query('SELECT * FROM announcements WHERE id = ?', [id]);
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

    const sql = `
      UPDATE announcements
      SET title = ?, description = ?, department_id = ?, priority = ?
      WHERE id = ?
    `;
    await query(sql, [
      title || existing.title,
      description || existing.description,
      department_id !== undefined ? (department_id || null) : existing.department_id,
      validPriority,
      id
    ]);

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
    const id = parseInt(req.params.id, 10);

    const [existing] = await query(
      `SELECT a.*, u.role as author_role 
       FROM announcements a 
       JOIN users u ON a.author_id = u.id 
       WHERE a.id = ?`,
      [id]
    );

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    // Faculty cannot delete admin announcements
    if (req.user.role === 'faculty') {
      if (existing.author_role === 'admin' || existing.author_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Faculty members cannot delete administrator announcements or announcements of other authors.'
        });
      }
    }

    await query('DELETE FROM announcements WHERE id = ?', [id]);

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
