const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  department_name: { type: String, required: true, trim: true },
  department_code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: null },
  head_of_department: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
});

departmentSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);

module.exports = Department;
