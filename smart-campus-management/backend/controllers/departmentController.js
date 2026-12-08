const mongoose = require('mongoose');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Get all departments with student & faculty counts
 * @route   GET /api/departments
 * @access  Public / Private
 */
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ department_name: 1 }).lean();

    const enriched = await Promise.all(
      departments.map(async (d) => {
        const [student_count, faculty_count, subject_count] = await Promise.all([
          User.Model.countDocuments({ department_id: d._id, role: 'student', status: 'active' }),
          User.Model.countDocuments({ department_id: d._id, role: 'faculty', status: 'active' }),
          Subject.countDocuments({ department_id: d._id })
        ]);
        return {
          ...d,
          id: d._id.toString(),
          student_count,
          faculty_count,
          subject_count
        };
      })
    );

    return res.status(200).json({
      success: true,
      departments: enriched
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

    const code = department_code.trim().toUpperCase();
    const existing = await Department.findOne({ department_code: code });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A department with this code already exists.'
      });
    }

    const created = await Department.create({
      department_name: department_name.trim(),
      department_code: code,
      description: description ? description.trim() : null,
      head_of_department: head_of_department ? head_of_department.trim() : null
    });

    await ActivityLogService.log({
      userId: req.user.id,
      userName: req.user.full_name,
      action: 'CREATE_DEPARTMENT',
      description: `Created department "${department_name}" (${code})`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully.',
      departmentId: created._id.toString()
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
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    const { department_name, department_code, description, head_of_department } = req.body;
    const existing = await Department.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    if (department_code && department_code.trim().toUpperCase() !== existing.department_code) {
      const dup = await Department.findOne({
        department_code: department_code.trim().toUpperCase(),
        _id: { $ne: id }
      });
      if (dup) {
        return res.status(400).json({
          success: false,
          message: 'Another department already uses this code.'
        });
      }
    }

    existing.department_name = department_name ? department_name.trim() : existing.department_name;
    existing.department_code = department_code ? department_code.trim().toUpperCase() : existing.department_code;
    existing.description = description !== undefined ? description : existing.description;
    existing.head_of_department = head_of_department !== undefined ? head_of_department : existing.head_of_department;
    await existing.save();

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
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    const userCount = await User.Model.countDocuments({ department_id: id });
    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${userCount} student(s) or faculty are assigned to it.`
      });
    }

    const subCount = await Subject.countDocuments({ department_id: id });
    if (subCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department: ${subCount} academic subject(s) are associated with it.`
      });
    }

    await Department.deleteOne({ _id: id });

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
    const filter = {};
    if (department_id && mongoose.Types.ObjectId.isValid(department_id)) {
      filter.department_id = department_id;
    }
    if (semester) {
      filter.semester = Number(semester);
    }

    const subjects = await Subject.find(filter)
      .populate('department_id', 'department_name department_code')
      .populate('faculty_id', 'full_name email')
      .sort({ semester: 1, subject_code: 1 })
      .lean();

    const formatted = subjects.map(s => ({
      ...s,
      id: s._id.toString(),
      department_id: s.department_id ? s.department_id._id.toString() : null,
      department_name: s.department_id ? s.department_id.department_name : null,
      department_code: s.department_id ? s.department_id.department_code : null,
      faculty_id: s.faculty_id ? s.faculty_id._id.toString() : null,
      faculty_name: s.faculty_id ? s.faculty_id.full_name : null,
      faculty_email: s.faculty_id ? s.faculty_id.email : null
    }));

    return res.status(200).json({
      success: true,
      subjects: formatted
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
