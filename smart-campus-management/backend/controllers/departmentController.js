const { query } = require('../config/mysql');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get all departments with student & faculty counts
 * @route   GET /api/departments
 * @access  Public / Private
 */
const getDepartments = async (req, res) => {
  try {
    const sql = `
      SELECT 
        d.*,
        (SELECT COUNT(*) FROM users WHERE department_id = d.id AND role = 'student' AND status = 'active') as student_count,
        (SELECT COUNT(*) FROM users WHERE department_id = d.id AND role = 'faculty' AND status = 'active') as faculty_count,
        (SELECT COUNT(*) FROM subjects WHERE department_id = d.id) as subject_count
      FROM departments d
      ORDER BY d.department_name ASC
    `;
    const departments = await query(sql);

    return res.status(200).json({
      success: true,
      departments
    });
  } catch (error) {
    console.error('getDepartments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Create department (Admin)
 * @route   POST /api/departments
 * @access  Private (Admin)
 */
const createDepartment = async (req, res) => {
  try {
    const { department_name, department_code, description, head_of_department } = req.body;

    if (!department_name || !department_code) {
      return res.status(400).json({
        success: false,
        message: 'Department name and department code are required.'
      });
    }

    const [existing] = await query('SELECT id FROM departments WHERE department_code = ?', [department_code.trim().toUpperCase()]);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A department with this code already exists.'
      });
    }

    const sql = `
      INSERT INTO departments (department_name, department_code, description, head_of_department)
      VALUES (?, ?, ?, ?)
    `;
    const result = await query(sql, [
      department_name.trim(),
      department_code.trim().toUpperCase(),
      description ? description.trim() : null,
      head_of_department ? head_of_department.trim() : null
    ]);

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'CREATE_DEPARTMENT',
      description: `Created department "${department_name}" (${department_code})`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully.',
      departmentId: result.insertId
    });
  } catch (error) {
    console.error('createDepartment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update department (Admin)
 * @route   PUT /api/departments/:id
 * @access  Private (Admin)
 */
const updateDepartment = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { department_name, department_code, description, head_of_department } = req.body;

    const [existing] = await query('SELECT * FROM departments WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    if (department_code && department_code.trim().toUpperCase() !== existing.department_code) {
      const [dup] = await query('SELECT id FROM departments WHERE department_code = ? AND id != ?', [
        department_code.trim().toUpperCase(),
        id
      ]);
      if (dup) {
        return res.status(400).json({
          success: false,
          message: 'Another department already uses this code.'
        });
      }
    }

    const sql = `
      UPDATE departments
      SET department_name = ?, department_code = ?, description = ?, head_of_department = ?
      WHERE id = ?
    `;
    await query(sql, [
      department_name ? department_name.trim() : existing.department_name,
      department_code ? department_code.trim().toUpperCase() : existing.department_code,
      description !== undefined ? description : existing.description,
      head_of_department !== undefined ? head_of_department : existing.head_of_department,
      id
    ]);

    return res.status(200).json({
      success: true,
      message: 'Department updated successfully.'
    });
  } catch (error) {
    console.error('updateDepartment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete department (Admin - only when no related records exist)
 * @route   DELETE /api/departments/:id
 * @access  Private (Admin)
 */
const deleteDepartment = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const [userCount] = await query('SELECT COUNT(*) as count FROM users WHERE department_id = ?', [id]);
    if (userCount && userCount.count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${userCount.count} student(s) or faculty are assigned to it.`
      });
    }

    const [subCount] = await query('SELECT COUNT(*) as count FROM subjects WHERE department_id = ?', [id]);
    if (subCount && subCount.count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${subCount.count} academic subject(s) are associated with it.`
      });
    }

    await query('DELETE FROM departments WHERE id = ?', [id]);

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'DELETE_DEPARTMENT',
      description: `Deleted department ID #${id}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Department deleted successfully.'
    });
  } catch (error) {
    console.error('deleteDepartment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get subjects for a department or all subjects
 * @route   GET /api/departments/subjects
 * @access  Private
 */
const getSubjects = async (req, res) => {
  try {
    const { department_id, semester } = req.query;

    let sql = `
      SELECT 
        s.*,
        d.department_name,
        d.department_code,
        f.full_name as faculty_name,
        f.email as faculty_email
      FROM subjects s
      JOIN departments d ON s.department_id = d.id
      LEFT JOIN users f ON s.faculty_id = f.id
      WHERE 1=1
    `;
    const params = [];

    if (department_id) {
      sql += ` AND s.department_id = ?`;
      params.push(department_id);
    }
    if (semester) {
      sql += ` AND s.semester = ?`;
      params.push(semester);
    }

    sql += ` ORDER BY s.department_id ASC, s.semester ASC, s.subject_code ASC`;
    const subjects = await query(sql, params);

    return res.status(200).json({
      success: true,
      subjects
    });
  } catch (error) {
    console.error('getSubjects error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getSubjects
};
