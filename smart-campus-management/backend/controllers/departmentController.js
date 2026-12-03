const { Department, UserModel, Subject } = require('../models/collections');
const { nextId } = require('../models/Counter');
const { ActivityLogService } = require('../models/ActivityLog');
const { toPlain, byId } = require('../utils/serialize');

const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ department_name: 1 }).lean();
    const users = await UserModel.find({ status: 'active' }).lean();
    const subjects = await Subject.find().lean();

    const rows = departments.map((d) => ({
      ...toPlain(d),
      student_count: users.filter((u) => u.department_id === d.id && u.role === 'student').length,
      faculty_count: users.filter((u) => u.department_id === d.id && u.role === 'faculty').length,
      subject_count: subjects.filter((s) => s.department_id === d.id).length
    }));

    return res.status(200).json({
      success: true,
      departments: rows
    });
  } catch (error) {
    console.error('getDepartments error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createDepartment = async (req, res) => {
  try {
    const { department_name, department_code, description, head_of_department } = req.body;

    if (!department_name || !department_code) {
      return res.status(400).json({
        success: false,
        message: 'Department name and department code are required.'
      });
    }

    const existing = await Department.findOne({
      department_code: department_code.trim().toUpperCase()
    }).lean();
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A department with this code already exists.'
      });
    }

    const departmentId = await nextId('departments');
    await Department.create({
      id: departmentId,
      department_name: department_name.trim(),
      department_code: department_code.trim().toUpperCase(),
      description: description ? description.trim() : null,
      head_of_department: head_of_department ? head_of_department.trim() : null
    });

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
      departmentId
    });
  } catch (error) {
    console.error('createDepartment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateDepartment = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { department_name, department_code, description, head_of_department } = req.body;

    const existing = await Department.findOne({ id }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    if (department_code && department_code.trim().toUpperCase() !== existing.department_code) {
      const dup = await Department.findOne({
        department_code: department_code.trim().toUpperCase(),
        id: { $ne: id }
      }).lean();
      if (dup) {
        return res.status(400).json({
          success: false,
          message: 'Another department already uses this code.'
        });
      }
    }

    await Department.updateOne(
      { id },
      {
        $set: {
          department_name: department_name ? department_name.trim() : existing.department_name,
          department_code: department_code
            ? department_code.trim().toUpperCase()
            : existing.department_code,
          description: description !== undefined ? description : existing.description,
          head_of_department:
            head_of_department !== undefined ? head_of_department : existing.head_of_department
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Department updated successfully.'
    });
  } catch (error) {
    console.error('updateDepartment error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteDepartment = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const userCount = await UserModel.countDocuments({ department_id: id });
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

    await Department.deleteOne({ id });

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

const getSubjects = async (req, res) => {
  try {
    const { department_id, semester } = req.query;
    const filter = {};
    if (department_id) filter.department_id = Number(department_id);
    if (semester) filter.semester = Number(semester);

    const subjects = await Subject.find(filter)
      .sort({ department_id: 1, semester: 1, subject_code: 1 })
      .lean();
    const depts = await Department.find({ id: { $in: subjects.map((s) => s.department_id) } }).lean();
    const faculty = await UserModel.find({ id: { $in: subjects.map((s) => s.faculty_id).filter(Boolean) } })
      .select('id full_name email')
      .lean();
    const dMap = byId(depts);
    const fMap = byId(faculty);

    const rows = subjects.map((s) => ({
      ...toPlain(s),
      department_name: dMap[s.department_id] ? dMap[s.department_id].department_name : null,
      department_code: dMap[s.department_id] ? dMap[s.department_id].department_code : null,
      faculty_name: s.faculty_id && fMap[s.faculty_id] ? fMap[s.faculty_id].full_name : null,
      faculty_email: s.faculty_id && fMap[s.faculty_id] ? fMap[s.faculty_id].email : null
    }));

    return res.status(200).json({
      success: true,
      subjects: rows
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
