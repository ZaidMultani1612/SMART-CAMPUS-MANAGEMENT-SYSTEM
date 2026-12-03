const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Register a new Student or Faculty member
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const {
      full_name,
      email,
      phone,
      role,
      department_id,
      student_id,
      faculty_id,
      semester,
      password,
      confirmPassword
    } = req.body;

    // 1. Basic validation
    if (!full_name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email, role, and password.'
      });
    }

    // Role restrictions: Prevent public registration as administrator
    if (role !== 'student' && role !== 'faculty') {
      return res.status(400).json({
        success: false,
        message: 'Public registration is restricted to Student and Faculty roles only.'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.'
      });
    }

    // 2. Check for duplicate email
    const existingEmail = await User.findByEmailWithPassword(email);
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // 3. Role-specific ID check
    let cleanStudentId = null;
    let cleanFacultyId = null;
    let parsedSemester = null;

    if (role === 'student') {
      if (!student_id) {
        return res.status(400).json({
          success: false,
          message: 'Student ID is required for student registration.'
        });
      }
      const existingStudent = await User.findByStudentId(student_id);
      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message: 'A student with this Student ID already exists.'
        });
      }
      cleanStudentId = student_id.trim();
      parsedSemester = semester ? parseInt(semester, 10) : 1;
    } else if (role === 'faculty') {
      if (!faculty_id) {
        return res.status(400).json({
          success: false,
          message: 'Faculty ID is required for faculty registration.'
        });
      }
      const existingFaculty = await User.findByFacultyId(faculty_id);
      if (existingFaculty) {
        return res.status(400).json({
          success: false,
          message: 'A faculty member with this Faculty ID already exists.'
        });
      }
      cleanFacultyId = faculty_id.trim();
    }

    // 4. Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // 5. Insert user record into MongoDB
    const newUserId = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      password_hash,
      role,
      department_id: department_id ? parseInt(department_id, 10) : null,
      student_id: cleanStudentId,
      faculty_id: cleanFacultyId,
      semester: parsedSemester,
      status: 'active'
    });

    // 6. Log activity in MongoDB
    await ActivityLogService.log({
      userId: newUserId,
      userName: full_name,
      action: 'USER_REGISTER',
      description: `New ${role} registered: ${email}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! You may now log in.',
      userId: newUserId
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error occurred during registration.'
    });
  }
};

/**
 * @desc    Authenticate user & get JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    // Find user by email
    const user = await User.findByEmailWithPassword(email.trim().toLowerCase());

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact administrator.'
      });
    }

    // Compare bcrypt password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Generate JWT token
    const token = generateToken(user);

    // Log login activity in MongoDB
    await ActivityLogService.log({
      userId: user.id,
      userName: user.full_name,
      action: 'USER_LOGIN',
      description: `${user.role.toUpperCase()} logged in successfully: ${user.email}`,
      ipAddress: req.ip
    });

    // Strip sensitive fields
    const safeUser = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      department_id: user.department_id,
      department_name: user.department_name,
      department_code: user.department_code,
      student_id: user.student_id,
      faculty_id: user.faculty_id,
      semester: user.semester,
      avatar: user.avatar
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error occurred during login.'
    });
  }
};

/**
 * @desc    Get current logged in user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    return res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    console.error('GetMe Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching user profile.'
    });
  }
};

module.exports = {
  register,
  login,
  getMe
};
