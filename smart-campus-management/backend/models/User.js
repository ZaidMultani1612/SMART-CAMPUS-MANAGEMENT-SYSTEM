const { query } = require('../config/mysql');

/**
 * User Model - Relational SQL interface for users table
 */
class User {
  // Find user by primary ID
  static async findById(id) {
    const sql = `
      SELECT u.id, u.full_name, u.email, u.phone, u.role, u.department_id,
             u.student_id, u.faculty_id, u.semester, u.avatar, u.status, u.created_at,
             d.department_name, d.department_code
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.id = ?
    `;
    const rows = await query(sql, [id]);
    return rows[0] || null;
  }

  // Find user by email (including password_hash for authentication)
  static async findByEmailWithPassword(email) {
    const sql = `
      SELECT u.*, d.department_name, d.department_code
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE LOWER(u.email) = LOWER(?)
    `;
    const rows = await query(sql, [email]);
    return rows[0] || null;
  }

  // Find user by student ID
  static async findByStudentId(studentId) {
    const sql = `SELECT * FROM users WHERE student_id = ?`;
    const rows = await query(sql, [studentId]);
    return rows[0] || null;
  }

  // Find user by faculty ID
  static async findByFacultyId(facultyId) {
    const sql = `SELECT * FROM users WHERE faculty_id = ?`;
    const rows = await query(sql, [facultyId]);
    return rows[0] || null;
  }

  // Create new user (Student or Faculty)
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
    const sql = `
      INSERT INTO users 
      (full_name, email, phone, password_hash, role, department_id, student_id, faculty_id, semester, avatar, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await query(sql, [
      full_name,
      email,
      phone || null,
      password_hash,
      role,
      department_id || null,
      student_id || null,
      faculty_id || null,
      semester || null,
      avatar || null,
      status
    ]);
    return result.insertId;
  }

  // Update user profile or details
  static async update(id, fields) {
    const allowed = [
      'full_name', 'phone', 'department_id', 'semester', 'avatar', 'status'
    ];
    const updates = [];
    const values = [];

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length === 0) return false;

    values.push(id);
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    const result = await query(sql, values);
    return result.affectedRows > 0;
  }

  // Update password
  static async updatePassword(id, password_hash) {
    const sql = `UPDATE users SET password_hash = ? WHERE id = ?`;
    const result = await query(sql, [password_hash, id]);
    return result.affectedRows > 0;
  }

  // Delete user
  static async delete(id) {
    const sql = `DELETE FROM users WHERE id = ?`;
    const result = await query(sql, [id]);
    return result.affectedRows > 0;
  }

  // List users with filters (search, role, department, semester)
  static async findAll({ role, department_id, semester, search }) {
    let sql = `
      SELECT u.id, u.full_name, u.email, u.phone, u.role, u.department_id,
             u.student_id, u.faculty_id, u.semester, u.avatar, u.status, u.created_at,
             d.department_name, d.department_code
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE 1=1
    `;
    const values = [];

    if (role) {
      sql += ` AND u.role = ?`;
      values.push(role);
    }
    if (department_id) {
      sql += ` AND u.department_id = ?`;
      values.push(department_id);
    }
    if (semester) {
      sql += ` AND u.semester = ?`;
      values.push(semester);
    }
    if (search) {
      sql += ` AND (u.full_name LIKE ? OR u.email LIKE ? OR u.student_id LIKE ? OR u.faculty_id LIKE ?)`;
      const s = `%${search}%`;
      values.push(s, s, s, s);
    }

    sql += ` ORDER BY u.created_at DESC`;
    return await query(sql, values);
  }
}

module.exports = User;
