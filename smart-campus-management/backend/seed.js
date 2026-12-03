const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

const { setSeq } = require('./models/Counter');
const {
  Department,
  UserModel,
  Subject,
  Attendance,
  Assignment,
  AssignmentSubmission,
  Event,
  EventRegistration,
  Announcement
} = require('./models/collections');
const { FeedbackModel } = require('./models/Feedback');
const { NotificationModel } = require('./models/Notification');
const { ActivityLogModel } = require('./models/ActivityLog');

const runSeed = async () => {
  console.log('🌱 Starting Smart Campus MongoDB seed...');

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_campus_mongo';

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log(`Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error(`Could not connect to MongoDB: ${err.message}`);
    console.error('Start MongoDB on port 27017 or set MONGO_URI in backend/.env');
    process.exit(1);
  }

  try {
    await Promise.all([
      Department.deleteMany({}),
      UserModel.deleteMany({}),
      Subject.deleteMany({}),
      Attendance.deleteMany({}),
      Assignment.deleteMany({}),
      AssignmentSubmission.deleteMany({}),
      Event.deleteMany({}),
      EventRegistration.deleteMany({}),
      Announcement.deleteMany({}),
      FeedbackModel.deleteMany({}),
      NotificationModel.deleteMany({}),
      ActivityLogModel.deleteMany({})
    ]);

    console.log('Generating password hash for "password123"...');
    const salt = await bcrypt.genSalt(10);
    const passHash = await bcrypt.hash('password123', salt);

    console.log('Inserting departments...');
    await Department.insertMany([
      { id: 1, department_name: 'Computer Engineering', department_code: 'CS', description: 'Department of Computer Engineering and Data Systems', head_of_department: 'Dr. Sarah Mitchell' },
      { id: 2, department_name: 'Information Technology', department_code: 'IT', description: 'Department of Information Technology & Cloud Computing', head_of_department: 'Dr. Arvind Rao' },
      { id: 3, department_name: 'Mechanical Engineering', department_code: 'ME', description: 'Department of Mechanical Engineering and Robotics', head_of_department: 'Dr. Robert Jenkins' }
    ]);

    console.log('Inserting users...');
    await UserModel.insertMany([
      { id: 1, full_name: 'System Administrator', email: 'admin@smartcampus.edu', phone: '+1 (555) 019-2831', password_hash: passHash, role: 'admin', department_id: null, student_id: null, faculty_id: null, semester: null, status: 'active' },
      { id: 2, full_name: 'Dr. Sarah Mitchell', email: 'sarah.mitchell@smartcampus.edu', phone: '+1 (555) 234-5678', password_hash: passHash, role: 'faculty', department_id: 1, student_id: null, faculty_id: 'FAC-CS-001', semester: null, status: 'active' },
      { id: 3, full_name: 'Prof. Alan Vance', email: 'alan.vance@smartcampus.edu', phone: '+1 (555) 345-6789', password_hash: passHash, role: 'faculty', department_id: 1, student_id: null, faculty_id: 'FAC-CS-002', semester: null, status: 'active' },
      { id: 4, full_name: 'Dr. Arvind Rao', email: 'arvind.rao@smartcampus.edu', phone: '+1 (555) 456-7890', password_hash: passHash, role: 'faculty', department_id: 2, student_id: null, faculty_id: 'FAC-IT-001', semester: null, status: 'active' },
      { id: 5, full_name: 'Prof. Elena Rostova', email: 'elena.rostova@smartcampus.edu', phone: '+1 (555) 567-8901', password_hash: passHash, role: 'faculty', department_id: 2, student_id: null, faculty_id: 'FAC-IT-002', semester: null, status: 'active' },
      { id: 6, full_name: 'Dr. Robert Jenkins', email: 'robert.jenkins@smartcampus.edu', phone: '+1 (555) 678-9012', password_hash: passHash, role: 'faculty', department_id: 3, student_id: null, faculty_id: 'FAC-ME-001', semester: null, status: 'active' },
      { id: 7, full_name: 'Alex Johnson', email: 'alex.johnson@student.smartcampus.edu', phone: '+1 (555) 111-2233', password_hash: passHash, role: 'student', department_id: 1, student_id: 'STU2024001', faculty_id: null, semester: 6, status: 'active' },
      { id: 8, full_name: 'Sophia Chen', email: 'sophia.chen@student.smartcampus.edu', phone: '+1 (555) 222-3344', password_hash: passHash, role: 'student', department_id: 1, student_id: 'STU2024002', faculty_id: null, semester: 6, status: 'active' },
      { id: 9, full_name: 'Marcus Williams', email: 'marcus.williams@student.smartcampus.edu', phone: '+1 (555) 333-4455', password_hash: passHash, role: 'student', department_id: 1, student_id: 'STU2024003', faculty_id: null, semester: 6, status: 'active' },
      { id: 10, full_name: 'Emily Davis', email: 'emily.davis@student.smartcampus.edu', phone: '+1 (555) 444-5566', password_hash: passHash, role: 'student', department_id: 1, student_id: 'STU2024004', faculty_id: null, semester: 4, status: 'active' },
      { id: 11, full_name: 'Ryan Patel', email: 'ryan.patel@student.smartcampus.edu', phone: '+1 (555) 555-6677', password_hash: passHash, role: 'student', department_id: 2, student_id: 'STU2024005', faculty_id: null, semester: 6, status: 'active' },
      { id: 12, full_name: 'Olivia Taylor', email: 'olivia.taylor@student.smartcampus.edu', phone: '+1 (555) 666-7788', password_hash: passHash, role: 'student', department_id: 2, student_id: 'STU2024006', faculty_id: null, semester: 6, status: 'active' },
      { id: 13, full_name: 'Daniel Martinez', email: 'daniel.martinez@student.smartcampus.edu', phone: '+1 (555) 777-8899', password_hash: passHash, role: 'student', department_id: 2, student_id: 'STU2024007', faculty_id: null, semester: 4, status: 'active' },
      { id: 14, full_name: 'Chloe Miller', email: 'chloe.miller@student.smartcampus.edu', phone: '+1 (555) 888-9900', password_hash: passHash, role: 'student', department_id: 3, student_id: 'STU2024008', faculty_id: null, semester: 6, status: 'active' },
      { id: 15, full_name: 'Liam Brown', email: 'liam.brown@student.smartcampus.edu', phone: '+1 (555) 999-0011', password_hash: passHash, role: 'student', department_id: 3, student_id: 'STU2024009', faculty_id: null, semester: 4, status: 'active' },
      { id: 16, full_name: 'Grace Wilson', email: 'grace.wilson@student.smartcampus.edu', phone: '+1 (555) 123-9876', password_hash: passHash, role: 'student', department_id: 1, student_id: 'STU2024010', faculty_id: null, semester: 6, status: 'active' }
    ]);

    console.log('Inserting subjects...');
    await Subject.insertMany([
      { id: 1, subject_name: 'Database Management Systems', subject_code: 'CS-601', department_id: 1, semester: 6, faculty_id: 2 },
      { id: 2, subject_name: 'Software Engineering & Agile', subject_code: 'CS-602', department_id: 1, semester: 6, faculty_id: 3 },
      { id: 3, subject_name: 'Computer Networks & Security', subject_code: 'CS-603', department_id: 1, semester: 6, faculty_id: 2 },
      { id: 4, subject_name: 'Data Structures & Algorithms', subject_code: 'CS-401', department_id: 1, semester: 4, faculty_id: 3 },
      { id: 5, subject_name: 'Cloud Computing Architecture', subject_code: 'IT-601', department_id: 2, semester: 6, faculty_id: 4 },
      { id: 6, subject_name: 'Full-Stack Web Development', subject_code: 'IT-602', department_id: 2, semester: 6, faculty_id: 5 },
      { id: 7, subject_name: 'Cybersecurity Fundamentals', subject_code: 'IT-401', department_id: 2, semester: 4, faculty_id: 4 },
      { id: 8, subject_name: 'Thermodynamics & Fluid Power', subject_code: 'ME-601', department_id: 3, semester: 6, faculty_id: 6 }
    ]);

    console.log('Inserting attendance...');
    const attendanceSeed = [
      [7, 1, 2, '2026-10-20', 'Present'],
      [7, 1, 2, '2026-10-21', 'Present'],
      [7, 1, 2, '2026-10-22', 'Present'],
      [7, 1, 2, '2026-10-23', 'Absent'],
      [7, 1, 2, '2026-10-24', 'Present'],
      [7, 2, 3, '2026-10-20', 'Present'],
      [7, 2, 3, '2026-10-21', 'Present'],
      [7, 2, 3, '2026-10-23', 'Present'],
      [7, 3, 2, '2026-10-21', 'Present'],
      [7, 3, 2, '2026-10-22', 'Present'],
      [8, 1, 2, '2026-10-20', 'Present'],
      [8, 1, 2, '2026-10-21', 'Present'],
      [8, 1, 2, '2026-10-22', 'Present'],
      [8, 1, 2, '2026-10-23', 'Present'],
      [9, 1, 2, '2026-10-20', 'Absent'],
      [9, 1, 2, '2026-10-21', 'Present'],
      [9, 1, 2, '2026-10-22', 'Present'],
      [11, 5, 4, '2026-10-20', 'Present'],
      [11, 5, 4, '2026-10-21', 'Present'],
      [11, 6, 5, '2026-10-20', 'Present']
    ];
    await Attendance.insertMany(
      attendanceSeed.map((row, i) => ({
        id: i + 1,
        student_id: row[0],
        subject_id: row[1],
        faculty_id: row[2],
        attendance_date: row[3],
        status: row[4]
      }))
    );

    console.log('Inserting assignments...');
    await Assignment.insertMany([
      { id: 1, title: 'Relational Schema Normalization & ERD', description: 'Design and submit a 3NF normalized schema along with relational diagrams for an e-commerce platform.', subject_id: 1, faculty_id: 2, department_id: 1, due_date: new Date('2026-11-05T23:59:00Z'), status: 'Active' },
      { id: 2, title: 'Agile Sprint Planning & User Stories', description: 'Create a complete sprint backlog, user stories with acceptance criteria, and burn-down chart estimation.', subject_id: 2, faculty_id: 3, department_id: 1, due_date: new Date('2026-11-08T23:59:00Z'), status: 'Active' },
      { id: 3, title: 'Socket Programming in Node.js', description: 'Implement client-server socket communication for packet loss detection and live telemetry.', subject_id: 3, faculty_id: 2, department_id: 1, due_date: new Date('2026-11-12T23:59:00Z'), status: 'Active' },
      { id: 4, title: 'Serverless Cloud Functions Deployment', description: 'Deploy an AWS Lambda / GCP Cloud Function integrated with API Gateway and document latency benchmarks.', subject_id: 5, faculty_id: 4, department_id: 2, due_date: new Date('2026-11-10T23:59:00Z'), status: 'Active' },
      { id: 5, title: 'Full Stack Authentication Implementation', description: 'Build JWT authentication with refresh tokens and role-based access control middleware in Express.', subject_id: 6, faculty_id: 5, department_id: 2, due_date: new Date('2026-11-15T23:59:00Z'), status: 'Active' }
    ]);

    await AssignmentSubmission.insertMany([
      { id: 1, assignment_id: 1, student_id: 7, file_path: 'uploads/alex_normalization_v1.pdf', file_name: 'alex_normalization_v1.pdf', submission_date: new Date('2026-10-22T14:30:00Z'), status: 'Reviewed', marks: 92, faculty_feedback: 'Excellent schema decomposition and proper foreign key integrity constraints applied.' },
      { id: 2, assignment_id: 2, student_id: 7, file_path: 'uploads/alex_agile_sprint.pdf', file_name: 'alex_agile_sprint.pdf', submission_date: new Date('2026-10-24T16:15:00Z'), status: 'Submitted', marks: null, faculty_feedback: null },
      { id: 3, assignment_id: 1, student_id: 8, file_path: 'uploads/sophia_erd_3nf.pdf', file_name: 'sophia_erd_3nf.pdf', submission_date: new Date('2026-10-21T11:00:00Z'), status: 'Reviewed', marks: 95, faculty_feedback: 'Flawless BCNF analysis and clean notation diagram.' }
    ]);

    console.log('Inserting events...');
    await Event.insertMany([
      { id: 1, title: 'Annual Smart Hackathon 2026', description: '48-hour continuous coding marathon solving real-world smart city and AI automation challenges.', event_date: '2026-11-15', event_time: '09:00:00', venue: 'Main Innovation Center, Block B', organizer_id: 1, department_id: 1, maximum_participants: 150 },
      { id: 2, title: 'Cloud & DevOps Tech Symposium', description: 'Keynotes and workshops from senior cloud architects on Kubernetes, Terraform, and CI/CD.', event_date: '2026-11-20', event_time: '10:30:00', venue: 'University Auditorium A', organizer_id: 4, department_id: 2, maximum_participants: 200 },
      { id: 3, title: 'Robotics & Automation Expo', description: 'Showcase of autonomous rovers, robotic arms, and IoT edge hardware developed by students.', event_date: '2026-11-25', event_time: '11:00:00', venue: 'Mechanical Eng. Arena', organizer_id: 6, department_id: 3, maximum_participants: 120 },
      { id: 4, title: 'Cybersecurity Capture The Flag (CTF)', description: 'High-stakes ethical hacking contest featuring reverse engineering, web exploits, and cryptography.', event_date: '2026-12-02', event_time: '14:00:00', venue: 'Computer Lab 304', organizer_id: 3, department_id: 1, maximum_participants: 80 },
      { id: 5, title: 'Alumni Career Mentorship Summit', description: 'Connect with engineering alumni leaders from top tech firms for mock interviews and networking.', event_date: '2026-12-10', event_time: '15:00:00', venue: 'Conference Hall 1', organizer_id: 1, department_id: null, maximum_participants: 250 }
    ]);

    await EventRegistration.insertMany([
      { id: 1, event_id: 1, student_id: 7, registration_date: new Date('2026-10-21T10:00:00Z'), status: 'Registered' },
      { id: 2, event_id: 2, student_id: 7, registration_date: new Date('2026-10-22T11:30:00Z'), status: 'Registered' },
      { id: 3, event_id: 1, student_id: 8, registration_date: new Date('2026-10-21T10:15:00Z'), status: 'Registered' },
      { id: 4, event_id: 4, student_id: 8, registration_date: new Date('2026-10-23T09:40:00Z'), status: 'Registered' },
      { id: 5, event_id: 1, student_id: 9, registration_date: new Date('2026-10-21T12:00:00Z'), status: 'Registered' }
    ]);

    console.log('Inserting announcements...');
    await Announcement.insertMany([
      { id: 1, title: 'Mid-Semester Examinations Schedule Released', description: 'The comprehensive timetable for the Fall 2026 Mid-Semester examinations has been published on the notice board and portal. Check your respective course slots.', author_id: 1, department_id: null, priority: 'Urgent', published_at: new Date('2026-10-20T08:30:00Z') },
      { id: 2, title: 'Smart Hackathon Team Registrations Open', description: 'Registrations are now live for the 48-hour Smart Hackathon. Teams can consist of 3-4 students across departments. Subsidized meals and prizes sponsored by tech partners.', author_id: 1, department_id: 1, priority: 'Important', published_at: new Date('2026-10-22T11:00:00Z') },
      { id: 3, title: 'DBMS Project Checkpoint 1 Submissions', description: 'Students enrolled in CS-601 must submit their normalized schema and ER diagram by the deadline. Viva will commence next Monday in Lab 201.', author_id: 2, department_id: 1, priority: 'Normal', published_at: new Date('2026-10-23T14:00:00Z') },
      { id: 4, title: 'AWS Certification Voucher Distribution', description: 'Final year IT students can apply for sponsored AWS Cloud Practitioner and Solutions Architect certification exam vouchers starting this Friday.', author_id: 4, department_id: 2, priority: 'Important', published_at: new Date('2026-10-24T10:00:00Z') },
      { id: 5, title: 'Campus Central Library Extended Evening Hours', description: 'The central library and digital resource labs will remain open until 10:00 PM on weekdays to facilitate exam preparation and collaborative project work.', author_id: 1, department_id: null, priority: 'Normal', published_at: new Date('2026-10-24T16:30:00Z') }
    ]);

    await FeedbackModel.insertMany([
      { studentId: 7, studentName: 'Alex Johnson', category: 'Campus facilities', subject: 'High-speed Wi-Fi in Study Hall B', description: 'The coverage in the north corner drops during peak hours. Requesting an additional access point.', rating: 4, createdAt: new Date('2026-10-23T14:20:00Z') },
      { studentId: 8, studentName: 'Sophia Chen', category: 'Faculty', subject: 'Interactive lab sessions for DBMS', description: 'The hands-on query optimization sessions helped immensely in understanding execution plans.', rating: 5, createdAt: new Date('2026-10-24T09:15:00Z') },
      { studentId: 9, studentName: 'Marcus Williams', category: 'College events', subject: 'Hackathon Workshop Material', description: 'The pre-hackathon mentor session was extremely valuable. Thank you to the organizing committee.', rating: 5, createdAt: new Date('2026-10-24T18:00:00Z') }
    ]);

    await NotificationModel.insertMany([
      { userId: 7, title: 'Assignment Due Reminder', message: 'Relational Schema Normalization & ERD is due on Nov 5th.', type: 'assignment', read: false, createdAt: new Date() },
      { userId: 7, title: 'Hackathon Registration Confirmed', message: 'Your registration for Annual Smart Hackathon 2026 is confirmed.', type: 'event', read: true, createdAt: new Date(Date.now() - 86400000) }
    ]);

    await ActivityLogModel.insertMany([
      { userId: 1, userName: 'System Administrator', action: 'DATABASE_SEED', description: 'Initial Smart Campus MongoDB collections populated.', ipAddress: '127.0.0.1', createdAt: new Date() }
    ]);

    await setSeq('departments', 3);
    await setSeq('users', 16);
    await setSeq('subjects', 8);
    await setSeq('attendance', 20);
    await setSeq('assignments', 5);
    await setSeq('assignment_submissions', 3);
    await setSeq('events', 5);
    await setSeq('event_registrations', 5);
    await setSeq('announcements', 5);

    console.log('✅ MongoDB seeding completed successfully!');
  } catch (err) {
    console.error('MongoDB seeding error:', err);
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.disconnect();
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
