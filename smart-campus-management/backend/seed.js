const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

const { FeedbackModel } = require('./models/Feedback');
const { NotificationModel } = require('./models/Notification');
const { ActivityLogModel } = require('./models/ActivityLog');

const runSeed = async () => {
  console.log('🌱 Starting Smart Campus Full Seed Process...');

  // 1. Setup MySQL
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const port = parseInt(process.env.DB_PORT, 10) || 3306;
  const dbName = process.env.DB_NAME || 'smart_campus_db';

  let rootConn;
  try {
    rootConn = await mysql.createConnection({ host, user, password, port });
    console.log(`Connected to MySQL Server at ${host}:${port}`);
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    console.log(`Database \`${dbName}\` ensured.`);
    await rootConn.end();
  } catch (err) {
    console.warn(`Could not connect to MySQL server with current credentials: ${err.message}`);
    console.warn('Please make sure MySQL is running and DB_PASSWORD in backend/.env is correct.');
    process.exit(1);
  }

  const db = await mysql.createConnection({ host, user, password, port, database: dbName });

  try {
    console.log('Creating MySQL tables...');

    // Drop and recreate in clean relational sequence
    await db.query('SET FOREIGN_KEY_CHECKS = 0');
    await db.query('DROP TABLE IF EXISTS event_registrations');
    await db.query('DROP TABLE IF EXISTS assignment_submissions');
    await db.query('DROP TABLE IF EXISTS attendance');
    await db.query('DROP TABLE IF EXISTS announcements');
    await db.query('DROP TABLE IF EXISTS assignments');
    await db.query('DROP TABLE IF EXISTS events');
    await db.query('DROP TABLE IF EXISTS subjects');
    await db.query('DROP TABLE IF EXISTS users');
    await db.query('DROP TABLE IF EXISTS departments');
    await db.query('SET FOREIGN_KEY_CHECKS = 1');

    // 1. departments
    await db.query(`
      CREATE TABLE departments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        department_name VARCHAR(100) NOT NULL,
        department_code VARCHAR(20) NOT NULL UNIQUE,
        description TEXT,
        head_of_department VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 2. users
    await db.query(`
      CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        phone VARCHAR(20),
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('student', 'faculty', 'admin') NOT NULL,
        department_id INT NULL,
        student_id VARCHAR(50) UNIQUE NULL,
        faculty_id VARCHAR(50) UNIQUE NULL,
        semester INT NULL,
        avatar VARCHAR(255) NULL,
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_users_department FOREIGN KEY (department_id) 
            REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 3. subjects
    await db.query(`
      CREATE TABLE subjects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        subject_name VARCHAR(100) NOT NULL,
        subject_code VARCHAR(20) NOT NULL UNIQUE,
        department_id INT NOT NULL,
        semester INT NOT NULL,
        faculty_id INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_subjects_department FOREIGN KEY (department_id) 
            REFERENCES departments(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_subjects_faculty FOREIGN KEY (faculty_id) 
            REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 4. attendance
    await db.query(`
      CREATE TABLE attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        subject_id INT NOT NULL,
        faculty_id INT NOT NULL,
        attendance_date DATE NOT NULL,
        status ENUM('Present', 'Absent', 'Late') NOT NULL DEFAULT 'Present',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_attendance_subject FOREIGN KEY (subject_id) 
            REFERENCES subjects(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_attendance_faculty FOREIGN KEY (faculty_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT uq_student_subject_date UNIQUE (student_id, subject_id, attendance_date)
      ) ENGINE=InnoDB;
    `);

    // 5. assignments
    await db.query(`
      CREATE TABLE assignments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        subject_id INT NOT NULL,
        faculty_id INT NOT NULL,
        department_id INT NOT NULL,
        due_date DATETIME NOT NULL,
        status ENUM('Active', 'Closed') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_assignments_subject FOREIGN KEY (subject_id) 
            REFERENCES subjects(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_assignments_faculty FOREIGN KEY (faculty_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_assignments_department FOREIGN KEY (department_id) 
            REFERENCES departments(id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 6. assignment_submissions
    await db.query(`
      CREATE TABLE assignment_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        assignment_id INT NOT NULL,
        student_id INT NOT NULL,
        file_path VARCHAR(255) NULL,
        file_name VARCHAR(255) NULL,
        submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('Pending', 'Submitted', 'Reviewed') DEFAULT 'Submitted',
        marks INT NULL,
        faculty_feedback TEXT,
        CONSTRAINT fk_submissions_assignment FOREIGN KEY (assignment_id) 
            REFERENCES assignments(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_submissions_student FOREIGN KEY (student_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT uq_assignment_student UNIQUE (assignment_id, student_id)
      ) ENGINE=InnoDB;
    `);

    // 7. events
    await db.query(`
      CREATE TABLE events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        event_date DATE NOT NULL,
        event_time TIME NOT NULL,
        venue VARCHAR(150) NOT NULL,
        organizer_id INT NOT NULL,
        department_id INT NULL,
        maximum_participants INT DEFAULT 100,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_events_department FOREIGN KEY (department_id) 
            REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 8. event_registrations
    await db.query(`
      CREATE TABLE event_registrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        student_id INT NOT NULL,
        registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('Registered', 'Cancelled') DEFAULT 'Registered',
        CONSTRAINT fk_reg_event FOREIGN KEY (event_id) 
            REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_reg_student FOREIGN KEY (student_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT uq_event_student UNIQUE (event_id, student_id)
      ) ENGINE=InnoDB;
    `);

    // 9. announcements
    await db.query(`
      CREATE TABLE announcements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        author_id INT NOT NULL,
        department_id INT NULL,
        priority ENUM('Normal', 'Important', 'Urgent') DEFAULT 'Normal',
        published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_announcements_author FOREIGN KEY (author_id) 
            REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_announcements_department FOREIGN KEY (department_id) 
            REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    console.log('Tables created. Generating encrypted password hash for "password123"...');
    const salt = await bcrypt.genSalt(10);
    const passHash = await bcrypt.hash('password123', salt);

    // Insert Departments
    console.log('Inserting Departments...');
    await db.query(`
      INSERT INTO departments (id, department_name, department_code, description, head_of_department) VALUES
      (1, 'Computer Engineering', 'CS', 'Department of Computer Engineering and Data Systems', 'Dr. Sarah Mitchell'),
      (2, 'Information Technology', 'IT', 'Department of Information Technology & Cloud Computing', 'Dr. Arvind Rao'),
      (3, 'Mechanical Engineering', 'ME', 'Department of Mechanical Engineering and Robotics', 'Dr. Robert Jenkins');
    `);

    // Insert Users
    console.log('Inserting Users (Admin, 5 Faculty, 10 Students)...');
    await db.query(`
      INSERT INTO users (id, full_name, email, phone, password_hash, role, department_id, student_id, faculty_id, semester, status) VALUES
      (1, 'System Administrator', 'admin@smartcampus.edu', '+1 (555) 019-2831', ?, 'admin', NULL, NULL, NULL, NULL, 'active'),
      (2, 'Dr. Sarah Mitchell', 'sarah.mitchell@smartcampus.edu', '+1 (555) 234-5678', ?, 'faculty', 1, NULL, 'FAC-CS-001', NULL, 'active'),
      (3, 'Prof. Alan Vance', 'alan.vance@smartcampus.edu', '+1 (555) 345-6789', ?, 'faculty', 1, NULL, 'FAC-CS-002', NULL, 'active'),
      (4, 'Dr. Arvind Rao', 'arvind.rao@smartcampus.edu', '+1 (555) 456-7890', ?, 'faculty', 2, NULL, 'FAC-IT-001', NULL, 'active'),
      (5, 'Prof. Elena Rostova', 'elena.rostova@smartcampus.edu', '+1 (555) 567-8901', ?, 'faculty', 2, NULL, 'FAC-IT-002', NULL, 'active'),
      (6, 'Dr. Robert Jenkins', 'robert.jenkins@smartcampus.edu', '+1 (555) 678-9012', ?, 'faculty', 3, NULL, 'FAC-ME-001', NULL, 'active'),
      (7, 'Alex Johnson', 'alex.johnson@student.smartcampus.edu', '+1 (555) 111-2233', ?, 'student', 1, 'STU2024001', NULL, 6, 'active'),
      (8, 'Sophia Chen', 'sophia.chen@student.smartcampus.edu', '+1 (555) 222-3344', ?, 'student', 1, 'STU2024002', NULL, 6, 'active'),
      (9, 'Marcus Williams', 'marcus.williams@student.smartcampus.edu', '+1 (555) 333-4455', ?, 'student', 1, 'STU2024003', NULL, 6, 'active'),
      (10, 'Emily Davis', 'emily.davis@student.smartcampus.edu', '+1 (555) 444-5566', ?, 'student', 1, 'STU2024004', NULL, 4, 'active'),
      (11, 'Ryan Patel', 'ryan.patel@student.smartcampus.edu', '+1 (555) 555-6677', ?, 'student', 2, 'STU2024005', NULL, 6, 'active'),
      (12, 'Olivia Taylor', 'olivia.taylor@student.smartcampus.edu', '+1 (555) 666-7788', ?, 'student', 2, 'STU2024006', NULL, 6, 'active'),
      (13, 'Daniel Martinez', 'daniel.martinez@student.smartcampus.edu', '+1 (555) 777-8899', ?, 'student', 2, 'STU2024007', NULL, 4, 'active'),
      (14, 'Chloe Miller', 'chloe.miller@student.smartcampus.edu', '+1 (555) 888-9900', ?, 'student', 3, 'STU2024008', NULL, 6, 'active'),
      (15, 'Liam Brown', 'liam.brown@student.smartcampus.edu', '+1 (555) 999-0011', ?, 'student', 3, 'STU2024009', NULL, 4, 'active'),
      (16, 'Grace Wilson', 'grace.wilson@student.smartcampus.edu', '+1 (555) 123-9876', ?, 'student', 1, 'STU2024010', NULL, 6, 'active')
    `, Array(16).fill(passHash));

    // Insert Subjects (8 subjects)
    console.log('Inserting Subjects (8)...');
    await db.query(`
      INSERT INTO subjects (id, subject_name, subject_code, department_id, semester, faculty_id) VALUES
      (1, 'Database Management Systems', 'CS-601', 1, 6, 2),
      (2, 'Software Engineering & Agile', 'CS-602', 1, 6, 3),
      (3, 'Computer Networks & Security', 'CS-603', 1, 6, 2),
      (4, 'Data Structures & Algorithms', 'CS-401', 1, 4, 3),
      (5, 'Cloud Computing Architecture', 'IT-601', 2, 6, 4),
      (6, 'Full-Stack Web Development', 'IT-602', 2, 6, 5),
      (7, 'Cybersecurity Fundamentals', 'IT-401', 2, 4, 4),
      (8, 'Thermodynamics & Fluid Power', 'ME-601', 3, 6, 6);
    `);

    // Insert Attendance
    console.log('Inserting Attendance records...');
    await db.query(`
      INSERT INTO attendance (student_id, subject_id, faculty_id, attendance_date, status) VALUES
      (7, 1, 2, '2026-10-20', 'Present'),
      (7, 1, 2, '2026-10-21', 'Present'),
      (7, 1, 2, '2026-10-22', 'Present'),
      (7, 1, 2, '2026-10-23', 'Absent'),
      (7, 1, 2, '2026-10-24', 'Present'),
      (7, 2, 3, '2026-10-20', 'Present'),
      (7, 2, 3, '2026-10-21', 'Present'),
      (7, 2, 3, '2026-10-23', 'Present'),
      (7, 3, 2, '2026-10-21', 'Present'),
      (7, 3, 2, '2026-10-22', 'Present'),
      (8, 1, 2, '2026-10-20', 'Present'),
      (8, 1, 2, '2026-10-21', 'Present'),
      (8, 1, 2, '2026-10-22', 'Present'),
      (8, 1, 2, '2026-10-23', 'Present'),
      (9, 1, 2, '2026-10-20', 'Absent'),
      (9, 1, 2, '2026-10-21', 'Present'),
      (9, 1, 2, '2026-10-22', 'Present'),
      (11, 5, 4, '2026-10-20', 'Present'),
      (11, 5, 4, '2026-10-21', 'Present'),
      (11, 6, 5, '2026-10-20', 'Present');
    `);

    // Insert Assignments (5)
    console.log('Inserting Assignments (5)...');
    await db.query(`
      INSERT INTO assignments (id, title, description, subject_id, faculty_id, department_id, due_date, status) VALUES
      (1, 'Relational Schema Normalization & ERD', 'Design and submit a 3NF normalized schema along with relational diagrams for an e-commerce platform.', 1, 2, 1, '2026-11-05 23:59:00', 'Active'),
      (2, 'Agile Sprint Planning & User Stories', 'Create a complete sprint backlog, user stories with acceptance criteria, and burn-down chart estimation.', 2, 3, 1, '2026-11-08 23:59:00', 'Active'),
      (3, 'Socket Programming in Node.js', 'Implement client-server socket communication for packet loss detection and live telemetry.', 3, 2, 1, '2026-11-12 23:59:00', 'Active'),
      (4, 'Serverless Cloud Functions Deployment', 'Deploy an AWS Lambda / GCP Cloud Function integrated with API Gateway and document latency benchmarks.', 5, 4, 2, '2026-11-10 23:59:00', 'Active'),
      (5, 'Full Stack Authentication Implementation', 'Build JWT authentication with refresh tokens and role-based access control middleware in Express.', 6, 5, 2, '2026-11-15 23:59:00', 'Active');
    `);

    // Insert Submissions
    await db.query(`
      INSERT INTO assignment_submissions (assignment_id, student_id, file_path, file_name, submission_date, status, marks, faculty_feedback) VALUES
      (1, 7, 'uploads/alex_normalization_v1.pdf', 'alex_normalization_v1.pdf', '2026-10-22 14:30:00', 'Reviewed', 92, 'Excellent schema decomposition and proper foreign key integrity constraints applied.'),
      (2, 7, 'uploads/alex_agile_sprint.pdf', 'alex_agile_sprint.pdf', '2026-10-24 16:15:00', 'Submitted', NULL, NULL),
      (1, 8, 'uploads/sophia_erd_3nf.pdf', 'sophia_erd_3nf.pdf', '2026-10-21 11:00:00', 'Reviewed', 95, 'Flawless BCNF analysis and clean notation diagram.');
    `);

    // Insert Events (5)
    console.log('Inserting Events (5)...');
    await db.query(`
      INSERT INTO events (id, title, description, event_date, event_time, venue, organizer_id, department_id, maximum_participants) VALUES
      (1, 'Annual Smart Hackathon 2026', '48-hour continuous coding marathon solving real-world smart city and AI automation challenges.', '2026-11-15', '09:00:00', 'Main Innovation Center, Block B', 1, 1, 150),
      (2, 'Cloud & DevOps Tech Symposium', 'Keynotes and workshops from senior cloud architects on Kubernetes, Terraform, and CI/CD.', '2026-11-20', '10:30:00', 'University Auditorium A', 4, 2, 200),
      (3, 'Robotics & Automation Expo', 'Showcase of autonomous rovers, robotic arms, and IoT edge hardware developed by students.', '2026-11-25', '11:00:00', 'Mechanical Eng. Arena', 6, 3, 120),
      (4, 'Cybersecurity Capture The Flag (CTF)', 'High-stakes ethical hacking contest featuring reverse engineering, web exploits, and cryptography.', '2026-12-02', '14:00:00', 'Computer Lab 304', 3, 1, 80),
      (5, 'Alumni Career Mentorship Summit', 'Connect with engineering alumni leaders from top tech firms for mock interviews and networking.', '2026-12-10', '15:00:00', 'Conference Hall 1', 1, NULL, 250);
    `);

    // Insert Event Registrations
    await db.query(`
      INSERT INTO event_registrations (event_id, student_id, registration_date, status) VALUES
      (1, 7, '2026-10-21 10:00:00', 'Registered'),
      (2, 7, '2026-10-22 11:30:00', 'Registered'),
      (1, 8, '2026-10-21 10:15:00', 'Registered'),
      (4, 8, '2026-10-23 09:40:00', 'Registered'),
      (1, 9, '2026-10-21 12:00:00', 'Registered');
    `);

    // Insert Announcements (5)
    console.log('Inserting Announcements (5)...');
    await db.query(`
      INSERT INTO announcements (id, title, description, author_id, department_id, priority, published_at) VALUES
      (1, 'Mid-Semester Examinations Schedule Released', 'The comprehensive timetable for the Fall 2026 Mid-Semester examinations has been published on the notice board and portal. Check your respective course slots.', 1, NULL, 'Urgent', '2026-10-20 08:30:00'),
      (2, 'Smart Hackathon Team Registrations Open', 'Registrations are now live for the 48-hour Smart Hackathon. Teams can consist of 3-4 students across departments. Subsidized meals and prizes sponsored by tech partners.', 1, 1, 'Important', '2026-10-22 11:00:00'),
      (3, 'DBMS Project Checkpoint 1 Submissions', 'Students enrolled in CS-601 must submit their normalized schema and ER diagram by the deadline. Viva will commence next Monday in Lab 201.', 2, 1, 'Normal', '2026-10-23 14:00:00'),
      (4, 'AWS Certification Voucher Distribution', 'Final year IT students can apply for sponsored AWS Cloud Practitioner and Solutions Architect certification exam vouchers starting this Friday.', 4, 2, 'Important', '2026-10-24 10:00:00'),
      (5, 'Campus Central Library Extended Evening Hours', 'The central library and digital resource labs will remain open until 10:00 PM on weekdays to facilitate exam preparation and collaborative project work.', 1, NULL, 'Normal', '2026-10-24 16:30:00');
    `);

    console.log('✅ MySQL seeding completed successfully!');
  } catch (err) {
    console.error('MySQL seeding error:', err);
  } finally {
    await db.end();
  }

  // 2. Setup MongoDB
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_campus_mongo';
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
    console.log('Connected to MongoDB for seeding...');

    await FeedbackModel.deleteMany({});
    await NotificationModel.deleteMany({});
    await ActivityLogModel.deleteMany({});

    await FeedbackModel.insertMany([
      {
        studentId: 7,
        studentName: 'Alex Johnson',
        category: 'Campus facilities',
        subject: 'High-speed Wi-Fi in Study Hall B',
        description: 'The coverage in the north corner drops during peak hours. Requesting an additional access point.',
        rating: 4,
        createdAt: new Date('2026-10-23T14:20:00Z')
      },
      {
        studentId: 8,
        studentName: 'Sophia Chen',
        category: 'Faculty',
        subject: 'Interactive lab sessions for DBMS',
        description: 'The hands-on query optimization sessions helped immensely in understanding execution plans.',
        rating: 5,
        createdAt: new Date('2026-10-24T09:15:00Z')
      },
      {
        studentId: 9,
        studentName: 'Marcus Williams',
        category: 'College events',
        subject: 'Hackathon Workshop Material',
        description: 'The pre-hackathon mentor session was extremely valuable. Thank you to the organizing committee.',
        rating: 5,
        createdAt: new Date('2026-10-24T18:00:00Z')
      }
    ]);

    await NotificationModel.insertMany([
      {
        userId: 7,
        title: 'Assignment Due Reminder',
        message: 'Relational Schema Normalization & ERD is due on Nov 5th.',
        type: 'assignment',
        read: false,
        createdAt: new Date()
      },
      {
        userId: 7,
        title: 'Hackathon Registration Confirmed',
        message: 'Your registration for Annual Smart Hackathon 2026 is confirmed.',
        type: 'event',
        read: true,
        createdAt: new Date(Date.now() - 86400000)
      }
    ]);

    await ActivityLogModel.insertMany([
      {
        userId: 1,
        userName: 'System Administrator',
        action: 'DATABASE_SEED',
        description: 'Initial Smart Campus database tables and mock records populated.',
        ipAddress: '127.0.0.1',
        createdAt: new Date()
      }
    ]);

    console.log('✅ MongoDB seeding completed successfully!');
    await mongoose.disconnect();
  } catch (mongoErr) {
    console.warn(`MongoDB notice during seed: ${mongoErr.message}`);
    console.warn('Backend in-memory fallback will automatically supply sample feedback and activity logs.');
  }

  console.log('\n🎉 SMART CAMPUS DATABASE SEED COMPLETED!');
  console.log('----------------------------------------------------');
  console.log('Default Seeded Accounts (Password for all: password123)');
  console.log('1. Admin:   admin@smartcampus.edu');
  console.log('2. Faculty: sarah.mitchell@smartcampus.edu');
  console.log('3. Student: alex.johnson@student.smartcampus.edu');
  console.log('----------------------------------------------------');
  process.exit(0);
};

runSeed();
