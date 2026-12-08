const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  full_name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: null },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['student', 'faculty', 'admin'], required: true },
  department_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  student_id: { type: String, unique: true, sparse: true },
  faculty_id: { type: String, unique: true, sparse: true },
  semester: { type: Number, default: null },
  avatar: { type: String, default: null },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

userSchema.pre('save', function (next) {
  this.updated_at = new Date();
  next();
});

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);

function formatUser(doc, includePassword = false) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const dept = obj.department_id && typeof obj.department_id === 'object' && obj.department_id._id
    ? obj.department_id
    : null;

  const formatted = {
    id: obj._id.toString(),
    _id: obj._id.toString(),
    full_name: obj.full_name,
    email: obj.email,
    phone: obj.phone || null,
    role: obj.role,
    department_id: dept ? dept._id.toString() : (obj.department_id ? obj.department_id.toString() : null),
    department_name: dept ? dept.department_name : null,
    department_code: dept ? dept.department_code : null,
    student_id: obj.student_id || null,
    faculty_id: obj.faculty_id || null,
    semester: obj.semester ?? null,
    avatar: obj.avatar || null,
    status: obj.status || 'active',
    created_at: obj.created_at
  };

  if (includePassword) {
    formatted.password_hash = obj.password_hash;
  }
  return formatted;
}

class User {
  static get Model() {
    return UserModel;
  }

  static async findById(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findById(id).populate('department_id', 'department_name department_code');
    return formatUser(doc, false);
  }

  static async findByEmailWithPassword(email) {
    const doc = await UserModel.findOne({ email: email.trim().toLowerCase() })
      .populate('department_id', 'department_name department_code');
    return formatUser(doc, true);
  }

  static async findByStudentId(studentId) {
    const doc = await UserModel.findOne({ student_id: studentId.trim() });
    return formatUser(doc, false);
  }

  static async findByFacultyId(facultyId) {
    const doc = await UserModel.findOne({ faculty_id: facultyId.trim() });
    return formatUser(doc, false);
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
    const doc = await UserModel.create({
      full_name,
      email: email.trim().toLowerCase(),
      phone: phone || null,
      password_hash,
      role,
      department_id: department_id || null,
      student_id: student_id || undefined,
      faculty_id: faculty_id || undefined,
      semester: semester || null,
      avatar: avatar || null,
      status
    });
    return doc._id.toString();
  }

  static async update(id, fields) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const allowed = ['full_name', 'phone', 'department_id', 'semester', 'avatar', 'status'];
    const updateData = { updated_at: new Date() };
    let hasUpdate = false;

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updateData[key] = fields[key];
        hasUpdate = true;
      }
    }
    if (!hasUpdate) return false;

    const result = await UserModel.updateOne({ _id: id }, { $set: updateData });
    return result.matchedCount > 0;
  }

  static async updatePassword(id, password_hash) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const result = await UserModel.updateOne({ _id: id }, { $set: { password_hash, updated_at: new Date() } });
    return result.matchedCount > 0;
  }

  static async delete(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const result = await UserModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  static async findAll({ role, department_id, semester, search }) {
    const filter = {};
    if (role) filter.role = role;
    if (department_id && mongoose.Types.ObjectId.isValid(department_id)) {
      filter.department_id = department_id;
    }
    if (semester) filter.semester = Number(semester);
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { full_name: regex },
        { email: regex },
        { student_id: regex },
        { faculty_id: regex }
      ];
    }

    const docs = await UserModel.find(filter)
      .populate('department_id', 'department_name department_code')
      .sort({ created_at: -1 });

    return docs.map(d => formatUser(d, false));
  }
}

module.exports = User;
