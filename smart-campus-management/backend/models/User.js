const { UserModel, Department } = require('./collections');
const { nextId } = require('./Counter');
const { toPlain } = require('../utils/serialize');

const attachDepartment = async (user) => {
  if (!user) return null;
  const row = toPlain(user);
  if (row.department_id) {
    const dept = await Department.findOne({ id: row.department_id }).lean();
    row.department_name = dept ? dept.department_name : null;
    row.department_code = dept ? dept.department_code : null;
  } else {
    row.department_name = null;
    row.department_code = null;
  }
  return row;
};

class User {
  static async findById(id) {
    const user = await UserModel.findOne({ id: Number(id) })
      .select('-password_hash')
      .lean();
    return attachDepartment(user);
  }

  static async findByEmailWithPassword(email) {
    const user = await UserModel.findOne({ email: String(email).toLowerCase() }).lean();
    return attachDepartment(user);
  }

  static async findByStudentId(studentId) {
    const user = await UserModel.findOne({ student_id: studentId }).lean();
    return toPlain(user);
  }

  static async findByFacultyId(facultyId) {
    const user = await UserModel.findOne({ faculty_id: facultyId }).lean();
    return toPlain(user);
  }

  static async create({
    full_name,
    email,
    phone,
    password_hash,
    role,
    department_id = null,
    student_id = null,
    faculty_id = null,
    semester = null,
    avatar = null,
    status = 'active'
  }) {
    const id = await nextId('users');
    await UserModel.create({
      id,
      full_name,
      email: String(email).toLowerCase(),
      phone: phone || null,
      password_hash,
      role,
      department_id: department_id || null,
      student_id: student_id || null,
      faculty_id: faculty_id || null,
      semester: semester || null,
      avatar: avatar || null,
      status,
      created_at: new Date(),
      updated_at: new Date()
    });
    return id;
  }

  static async update(id, fields) {
    const allowed = ['full_name', 'phone', 'department_id', 'semester', 'avatar', 'status'];
    const updates = { updated_at: new Date() };

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates[key] = fields[key];
      }
    }

    if (Object.keys(updates).length === 1) return false;

    const result = await UserModel.updateOne({ id: Number(id) }, { $set: updates });
    return result.modifiedCount > 0 || result.matchedCount > 0;
  }

  static async updatePassword(id, password_hash) {
    const result = await UserModel.updateOne(
      { id: Number(id) },
      { $set: { password_hash, updated_at: new Date() } }
    );
    return result.modifiedCount > 0;
  }

  static async delete(id) {
    const result = await UserModel.deleteOne({ id: Number(id) });
    return result.deletedCount > 0;
  }

  static async findAll({ role, department_id, semester, search }) {
    const filter = {};
    if (role) filter.role = role;
    if (department_id) filter.department_id = Number(department_id);
    if (semester) filter.semester = Number(semester);
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { full_name: regex },
        { email: regex },
        { student_id: regex },
        { faculty_id: regex }
      ];
    }

    const users = await UserModel.find(filter)
      .select('-password_hash')
      .sort({ created_at: -1 })
      .lean();

    const deptIds = [...new Set(users.map((u) => u.department_id).filter(Boolean))];
    const depts = await Department.find({ id: { $in: deptIds } }).lean();
    const deptMap = Object.fromEntries(depts.map((d) => [d.id, d]));

    return users.map((u) => {
      const row = toPlain(u);
      const dept = deptMap[row.department_id];
      row.department_name = dept ? dept.department_name : null;
      row.department_code = dept ? dept.department_code : null;
      return row;
    });
  }
}

module.exports = User;
