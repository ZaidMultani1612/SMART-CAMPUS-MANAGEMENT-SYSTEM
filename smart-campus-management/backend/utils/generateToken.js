const jwt = require('jsonwebtoken');

const generateToken = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    department_id: user.department_id,
    student_id: user.student_id,
    faculty_id: user.faculty_id,
    full_name: user.full_name
  };

  const secret = process.env.JWT_SECRET || 'smart_campus_super_secure_jwt_secret_key_2026_academic';
  const expiresIn = process.env.JWT_EXPIRE || '7d';

  return jwt.sign(payload, secret, { expiresIn });
};

module.exports = generateToken;
