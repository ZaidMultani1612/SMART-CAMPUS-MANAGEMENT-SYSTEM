const bcrypt = require('bcryptjs');
const Department = require('../models/Department');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Announcement = require('../models/Announcement');
const { FeedbackModel } = require('../models/Feedback');
const { NotificationModel } = require('../models/Notification');
const { ActivityLogModel } = require('../models/ActivityLog');

/**
 * Automatically seeds all demo data into MongoDB on server startup.
 * Checks each collection/demo entity independently so missing demo data
 * (Departments, Admin/Faculty/Student users, Subjects, etc.) is always populated.
 */
const seedMongoOnStartup = async (forceReset = false) => {
  try {
    // Drop any stale `id_1` unique index left over from earlier schema/imports
    const collections = [
      Department.collection,
      User.Model.collection,
      Subject.collection,
      Attendance.collection,
      Assignment.collection,
      AssignmentSubmission.collection,
      Event.collection,
      EventRegistration.collection,
      Announcement.collection,
      FeedbackModel.collection,
      NotificationModel.collection,
      ActivityLogModel.collection
    ];
    for (const col of collections) {
      try {
        const indexes = await col.indexes();
        if (indexes.some(idx => idx.name === 'id_1')) {
          await col.dropIndex('id_1');
          console.log(`🧹 Dropped stale id_1 index from ${col.collectionName}`);
        }
      } catch (_) {
        // Collection may not exist yet
      }
    }

    if (forceReset) {
      await Promise.all([
        EventRegistration.deleteMany({}),
        AssignmentSubmission.deleteMany({}),
        Attendance.deleteMany({}),
        Announcement.deleteMany({}),
        Assignment.deleteMany({}),
        Event.deleteMany({}),
        Subject.deleteMany({}),
        User.Model.deleteMany({}),
        Department.deleteMany({}),
        FeedbackModel.deleteMany({}),
        NotificationModel.deleteMany({}),
        ActivityLogModel.deleteMany({})
      ]);
    }

    // 1. PRIORITY FIRST: Departments
    let departments = await Department.find().lean();
    if (departments.length === 0) {
      departments = await Department.insertMany([
        {
          department_name: 'Computer Engineering',
          department_code: 'CS',
          description: 'Department of Computer Engineering and Data Systems',
          head_of_department: 'Dr. Sarah Mitchell'
        },
        {
          department_name: 'Information Technology',
          department_code: 'IT',
          description: 'Department of Information Technology & Cloud Computing',
          head_of_department: 'Dr. Arvind Rao'
        },
        {
          department_name: 'Mechanical Engineering',
          department_code: 'ME',
          description: 'Department of Mechanical Engineering and Robotics',
          head_of_department: 'Dr. Robert Jenkins'
        }
      ]);
      console.log('🌱 Seeded Departments (3)');
    }

    const csDept = departments.find(d => d.department_code === 'CS') || departments[0];
    const itDept = departments.find(d => d.department_code === 'IT') || departments[1] || departments[0];
    const meDept = departments.find(d => d.department_code === 'ME') || departments[2] || departments[0];

    // 2. Users (Admin + Faculty + Students) - ensure demo accounts exist
    const adminExists = await User.Model.findOne({ email: 'admin@smartcampus.edu' }).lean();
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const passHash = await bcrypt.hash('password123', salt);

      const demoUsers = [
        {
          full_name: 'System Administrator',
          email: 'admin@smartcampus.edu',
          phone: '+1 (555) 019-2831',
          password_hash: passHash,
          role: 'admin',
          department_id: null,
          status: 'active'
        },
        {
          full_name: 'Dr. Sarah Mitchell',
          email: 'sarah.mitchell@smartcampus.edu',
          phone: '+1 (555) 234-5678',
          password_hash: passHash,
          role: 'faculty',
          department_id: csDept._id,
          faculty_id: 'FAC-CS-001',
          status: 'active'
        },
        {
          full_name: 'Prof. Alan Vance',
          email: 'alan.vance@smartcampus.edu',
          phone: '+1 (555) 345-6789',
          password_hash: passHash,
          role: 'faculty',
          department_id: csDept._id,
          faculty_id: 'FAC-CS-002',
          status: 'active'
        },
        {
          full_name: 'Dr. Arvind Rao',
          email: 'arvind.rao@smartcampus.edu',
          phone: '+1 (555) 456-7890',
          password_hash: passHash,
          role: 'faculty',
          department_id: itDept._id,
          faculty_id: 'FAC-IT-001',
          status: 'active'
        },
        {
          full_name: 'Prof. Elena Rostova',
          email: 'elena.rostova@smartcampus.edu',
          phone: '+1 (555) 567-8901',
          password_hash: passHash,
          role: 'faculty',
          department_id: itDept._id,
          faculty_id: 'FAC-IT-002',
          status: 'active'
        },
        {
          full_name: 'Dr. Robert Jenkins',
          email: 'robert.jenkins@smartcampus.edu',
          phone: '+1 (555) 678-9012',
          password_hash: passHash,
          role: 'faculty',
          department_id: meDept._id,
          faculty_id: 'FAC-ME-001',
          status: 'active'
        },
        {
          full_name: 'Alex Johnson',
          email: 'alex.johnson@student.smartcampus.edu',
          phone: '+1 (555) 111-2233',
          password_hash: passHash,
          role: 'student',
          department_id: csDept._id,
          student_id: 'STU2024001',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Sophia Chen',
          email: 'sophia.chen@student.smartcampus.edu',
          phone: '+1 (555) 222-3344',
          password_hash: passHash,
          role: 'student',
          department_id: csDept._id,
          student_id: 'STU2024002',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Marcus Williams',
          email: 'marcus.williams@student.smartcampus.edu',
          phone: '+1 (555) 333-4455',
          password_hash: passHash,
          role: 'student',
          department_id: csDept._id,
          student_id: 'STU2024003',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Emily Davis',
          email: 'emily.davis@student.smartcampus.edu',
          phone: '+1 (555) 444-5566',
          password_hash: passHash,
          role: 'student',
          department_id: csDept._id,
          student_id: 'STU2024004',
          semester: 4,
          status: 'active'
        },
        {
          full_name: 'Ryan Patel',
          email: 'ryan.patel@student.smartcampus.edu',
          phone: '+1 (555) 555-6677',
          password_hash: passHash,
          role: 'student',
          department_id: itDept._id,
          student_id: 'STU2024005',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Olivia Taylor',
          email: 'olivia.taylor@student.smartcampus.edu',
          phone: '+1 (555) 666-7788',
          password_hash: passHash,
          role: 'student',
          department_id: itDept._id,
          student_id: 'STU2024006',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Daniel Martinez',
          email: 'daniel.martinez@student.smartcampus.edu',
          phone: '+1 (555) 777-8899',
          password_hash: passHash,
          role: 'student',
          department_id: itDept._id,
          student_id: 'STU2024007',
          semester: 4,
          status: 'active'
        },
        {
          full_name: 'Chloe Miller',
          email: 'chloe.miller@student.smartcampus.edu',
          phone: '+1 (555) 888-9900',
          password_hash: passHash,
          role: 'student',
          department_id: meDept._id,
          student_id: 'STU2024008',
          semester: 6,
          status: 'active'
        },
        {
          full_name: 'Liam Brown',
          email: 'liam.brown@student.smartcampus.edu',
          phone: '+1 (555) 999-0011',
          password_hash: passHash,
          role: 'student',
          department_id: meDept._id,
          student_id: 'STU2024009',
          semester: 4,
          status: 'active'
        },
        {
          full_name: 'Grace Wilson',
          email: 'grace.wilson@student.smartcampus.edu',
          phone: '+1 (555) 123-9876',
          password_hash: passHash,
          role: 'student',
          department_id: csDept._id,
          student_id: 'STU2024010',
          semester: 6,
          status: 'active'
        }
      ];

      for (const u of demoUsers) {
        const exists = await User.Model.findOne({ email: u.email }).lean();
        if (!exists) {
          await User.Model.create(u);
        }
      }
      console.log('🌱 Seeded Demo Users (Admin, Faculty, Students)');
    }

    const admin = await User.Model.findOne({ email: 'admin@smartcampus.edu' }).lean();
    const sarah = await User.Model.findOne({ email: 'sarah.mitchell@smartcampus.edu' }).lean();
    const alan = await User.Model.findOne({ email: 'alan.vance@smartcampus.edu' }).lean();
    const arvind = await User.Model.findOne({ email: 'arvind.rao@smartcampus.edu' }).lean();
    const elena = await User.Model.findOne({ email: 'elena.rostova@smartcampus.edu' }).lean();
    const robert = await User.Model.findOne({ email: 'robert.jenkins@smartcampus.edu' }).lean();
    const alex = await User.Model.findOne({ email: 'alex.johnson@student.smartcampus.edu' }).lean();
    const sophia = await User.Model.findOne({ email: 'sophia.chen@student.smartcampus.edu' }).lean();
    const marcus = await User.Model.findOne({ email: 'marcus.williams@student.smartcampus.edu' }).lean();
    const ryan = await User.Model.findOne({ email: 'ryan.patel@student.smartcampus.edu' }).lean();

    // 3. Subjects (8)
    let subjects = await Subject.find().lean();
    if (subjects.length === 0 && sarah && alan && arvind && elena && robert) {
      subjects = await Subject.insertMany([
        { subject_name: 'Database Management Systems', subject_code: 'CS-601', department_id: csDept._id, semester: 6, faculty_id: sarah._id },
        { subject_name: 'Software Engineering & Agile', subject_code: 'CS-602', department_id: csDept._id, semester: 6, faculty_id: alan._id },
        { subject_name: 'Computer Networks & Security', subject_code: 'CS-603', department_id: csDept._id, semester: 6, faculty_id: sarah._id },
        { subject_name: 'Data Structures & Algorithms', subject_code: 'CS-401', department_id: csDept._id, semester: 4, faculty_id: alan._id },
        { subject_name: 'Cloud Computing Architecture', subject_code: 'IT-601', department_id: itDept._id, semester: 6, faculty_id: arvind._id },
        { subject_name: 'Full-Stack Web Development', subject_code: 'IT-602', department_id: itDept._id, semester: 6, faculty_id: elena._id },
        { subject_name: 'Cybersecurity Fundamentals', subject_code: 'IT-401', department_id: itDept._id, semester: 4, faculty_id: arvind._id },
        { subject_name: 'Thermodynamics & Fluid Power', subject_code: 'ME-601', department_id: meDept._id, semester: 6, faculty_id: robert._id }
      ]);
      console.log('🌱 Seeded Subjects (8)');
    }

    const cs601 = subjects.find(s => s.subject_code === 'CS-601') || subjects[0];
    const cs602 = subjects.find(s => s.subject_code === 'CS-602') || subjects[1];
    const cs603 = subjects.find(s => s.subject_code === 'CS-603') || subjects[2];
    const it601 = subjects.find(s => s.subject_code === 'IT-601') || subjects[4];
    const it602 = subjects.find(s => s.subject_code === 'IT-602') || subjects[5];

    // 4. Attendance
    if ((await Attendance.countDocuments()) === 0 && alex && sophia && marcus && ryan && cs601) {
      await Attendance.insertMany([
        { student_id: alex._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-20', status: 'Present' },
        { student_id: alex._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: alex._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-22', status: 'Present' },
        { student_id: alex._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-23', status: 'Absent' },
        { student_id: alex._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-24', status: 'Present' },
        { student_id: alex._id, subject_id: cs602._id, faculty_id: alan._id, attendance_date: '2026-10-20', status: 'Present' },
        { student_id: alex._id, subject_id: cs602._id, faculty_id: alan._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: alex._id, subject_id: cs602._id, faculty_id: alan._id, attendance_date: '2026-10-23', status: 'Present' },
        { student_id: alex._id, subject_id: cs603._id, faculty_id: sarah._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: alex._id, subject_id: cs603._id, faculty_id: sarah._id, attendance_date: '2026-10-22', status: 'Present' },
        { student_id: sophia._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-20', status: 'Present' },
        { student_id: sophia._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: sophia._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-22', status: 'Present' },
        { student_id: sophia._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-23', status: 'Present' },
        { student_id: marcus._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-20', status: 'Absent' },
        { student_id: marcus._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: marcus._id, subject_id: cs601._id, faculty_id: sarah._id, attendance_date: '2026-10-22', status: 'Present' },
        { student_id: ryan._id, subject_id: it601._id, faculty_id: arvind._id, attendance_date: '2026-10-20', status: 'Present' },
        { student_id: ryan._id, subject_id: it601._id, faculty_id: arvind._id, attendance_date: '2026-10-21', status: 'Present' },
        { student_id: ryan._id, subject_id: it602._id, faculty_id: elena._id, attendance_date: '2026-10-20', status: 'Present' }
      ]);
      console.log('🌱 Seeded Attendance records');
    }

    // 5. Assignments & Submissions
    if ((await Assignment.countDocuments()) === 0 && cs601 && alex && sophia) {
      const assignments = await Assignment.insertMany([
        {
          title: 'Relational Schema Normalization & ERD',
          description: 'Design and submit a 3NF normalized schema along with relational diagrams for an e-commerce platform.',
          subject_id: cs601._id,
          faculty_id: sarah._id,
          department_id: csDept._id,
          due_date: new Date('2026-12-25T23:59:00Z'),
          status: 'Active'
        },
        {
          title: 'Agile Sprint Planning & User Stories',
          description: 'Create a complete sprint backlog, user stories with acceptance criteria, and burn-down chart estimation.',
          subject_id: cs602._id,
          faculty_id: alan._id,
          department_id: csDept._id,
          due_date: new Date('2026-12-28T23:59:00Z'),
          status: 'Active'
        },
        {
          title: 'Socket Programming in Node.js',
          description: 'Implement client-server socket communication for packet loss detection and live telemetry.',
          subject_id: cs603._id,
          faculty_id: sarah._id,
          department_id: csDept._id,
          due_date: new Date('2026-12-30T23:59:00Z'),
          status: 'Active'
        },
        {
          title: 'Serverless Cloud Functions Deployment',
          description: 'Deploy an AWS Lambda / GCP Cloud Function integrated with API Gateway and document latency benchmarks.',
          subject_id: it601._id,
          faculty_id: arvind._id,
          department_id: itDept._id,
          due_date: new Date('2026-12-27T23:59:00Z'),
          status: 'Active'
        },
        {
          title: 'Full Stack Authentication Implementation',
          description: 'Build JWT authentication with refresh tokens and role-based access control middleware in Express.',
          subject_id: it602._id,
          faculty_id: elena._id,
          department_id: itDept._id,
          due_date: new Date('2027-01-05T23:59:00Z'),
          status: 'Active'
        }
      ]);

      await AssignmentSubmission.insertMany([
        {
          assignment_id: assignments[0]._id,
          student_id: alex._id,
          file_path: 'uploads/alex_normalization_v1.pdf',
          file_name: 'alex_normalization_v1.pdf',
          submission_date: new Date('2026-10-22T14:30:00Z'),
          status: 'Reviewed',
          marks: 92,
          faculty_feedback: 'Excellent schema decomposition and proper integrity constraints applied.'
        },
        {
          assignment_id: assignments[1]._id,
          student_id: alex._id,
          file_path: 'uploads/alex_agile_sprint.pdf',
          file_name: 'alex_agile_sprint.pdf',
          submission_date: new Date('2026-10-24T16:15:00Z'),
          status: 'Submitted'
        },
        {
          assignment_id: assignments[0]._id,
          student_id: sophia._id,
          file_path: 'uploads/sophia_erd_3nf.pdf',
          file_name: 'sophia_erd_3nf.pdf',
          submission_date: new Date('2026-10-21T11:00:00Z'),
          status: 'Reviewed',
          marks: 95,
          faculty_feedback: 'Flawless BCNF analysis and clean notation diagram.'
        }
      ]);
      console.log('🌱 Seeded Assignments & Submissions');
    }

    // 6. Events & Registrations
    if ((await Event.countDocuments()) === 0 && admin && alex && sophia && marcus) {
      const events = await Event.insertMany([
        {
          title: 'Annual Smart Hackathon 2026',
          description: '48-hour continuous coding marathon solving real-world smart city and AI automation challenges.',
          event_date: '2026-12-20',
          event_time: '09:00:00',
          venue: 'Main Innovation Center, Block B',
          organizer_id: admin._id,
          department_id: csDept._id,
          maximum_participants: 150
        },
        {
          title: 'Cloud & DevOps Tech Symposium',
          description: 'Keynotes and workshops from senior cloud architects on Kubernetes, Terraform, and CI/CD.',
          event_date: '2026-12-24',
          event_time: '10:30:00',
          venue: 'University Auditorium A',
          organizer_id: arvind._id,
          department_id: itDept._id,
          maximum_participants: 200
        },
        {
          title: 'Robotics & Automation Expo',
          description: 'Showcase of autonomous rovers, robotic arms, and IoT edge hardware developed by students.',
          event_date: '2026-12-28',
          event_time: '11:00:00',
          venue: 'Mechanical Eng. Arena',
          organizer_id: robert._id,
          department_id: meDept._id,
          maximum_participants: 120
        },
        {
          title: 'Cybersecurity Capture The Flag (CTF)',
          description: 'High-stakes ethical hacking contest featuring reverse engineering, web exploits, and cryptography.',
          event_date: '2027-01-05',
          event_time: '14:00:00',
          venue: 'Computer Lab 304',
          organizer_id: alan._id,
          department_id: csDept._id,
          maximum_participants: 80
        },
        {
          title: 'Alumni Career Mentorship Summit',
          description: 'Connect with engineering alumni leaders from top tech firms for mock interviews and networking.',
          event_date: '2027-01-12',
          event_time: '15:00:00',
          venue: 'Conference Hall 1',
          organizer_id: admin._id,
          department_id: null,
          maximum_participants: 250
        }
      ]);

      await EventRegistration.insertMany([
        { event_id: events[0]._id, student_id: alex._id, status: 'Registered' },
        { event_id: events[1]._id, student_id: alex._id, status: 'Registered' },
        { event_id: events[0]._id, student_id: sophia._id, status: 'Registered' },
        { event_id: events[3]._id, student_id: sophia._id, status: 'Registered' },
        { event_id: events[0]._id, student_id: marcus._id, status: 'Registered' }
      ]);
      console.log('🌱 Seeded Events & Registrations');
    }

    // 7. Announcements
    if ((await Announcement.countDocuments()) === 0 && admin && sarah && arvind) {
      await Announcement.insertMany([
        {
          title: 'Mid-Semester Examinations Schedule Released',
          description: 'The comprehensive timetable for the Fall 2026 Mid-Semester examinations has been published on the notice board and portal. Check your respective course slots.',
          author_id: admin._id,
          department_id: null,
          priority: 'Urgent',
          published_at: new Date('2026-10-20T08:30:00Z')
        },
        {
          title: 'Smart Hackathon Team Registrations Open',
          description: 'Registrations are now live for the 48-hour Smart Hackathon. Teams can consist of 3-4 students across departments. Subsidized meals and prizes sponsored by tech partners.',
          author_id: admin._id,
          department_id: csDept._id,
          priority: 'Important',
          published_at: new Date('2026-10-22T11:00:00Z')
        },
        {
          title: 'DBMS Project Checkpoint 1 Submissions',
          description: 'Students enrolled in CS-601 must submit their normalized schema and ER diagram by the deadline. Viva will commence next Monday in Lab 201.',
          author_id: sarah._id,
          department_id: csDept._id,
          priority: 'Normal',
          published_at: new Date('2026-10-23T14:00:00Z')
        },
        {
          title: 'AWS Certification Voucher Distribution',
          description: 'Final year IT students can apply for sponsored AWS Cloud Practitioner and Solutions Architect certification exam vouchers starting this Friday.',
          author_id: arvind._id,
          department_id: itDept._id,
          priority: 'Important',
          published_at: new Date('2026-10-24T10:00:00Z')
        },
        {
          title: 'Campus Central Library Extended Evening Hours',
          description: 'The central library and digital resource labs will remain open until 10:00 PM on weekdays to facilitate exam preparation and collaborative project work.',
          author_id: admin._id,
          department_id: null,
          priority: 'Normal',
          published_at: new Date('2026-10-24T16:30:00Z')
        }
      ]);
      console.log('🌱 Seeded Announcements');
    }

    // 8. Feedback, Notifications, ActivityLogs
    if ((await FeedbackModel.countDocuments()) === 0 && alex && sophia && marcus) {
      await FeedbackModel.insertMany([
        {
          studentId: alex._id.toString(),
          studentName: 'Alex Johnson',
          category: 'Campus facilities',
          subject: 'High-speed Wi-Fi in Study Hall B',
          description: 'The coverage in the north corner drops during peak hours. Requesting an additional access point.',
          rating: 4,
          createdAt: new Date('2026-10-23T14:20:00Z')
        },
        {
          studentId: sophia._id.toString(),
          studentName: 'Sophia Chen',
          category: 'Faculty',
          subject: 'Interactive lab sessions for DBMS',
          description: 'The hands-on query optimization sessions helped immensely in understanding execution plans.',
          rating: 5,
          createdAt: new Date('2026-10-24T09:15:00Z')
        },
        {
          studentId: marcus._id.toString(),
          studentName: 'Marcus Williams',
          category: 'College events',
          subject: 'Hackathon Workshop Material',
          description: 'The pre-hackathon mentor session was extremely valuable. Thank you to the organizing committee.',
          rating: 5,
          createdAt: new Date('2026-10-24T18:00:00Z')
        }
      ]);
    }

    if ((await NotificationModel.countDocuments()) === 0 && alex) {
      await NotificationModel.insertMany([
        {
          userId: alex._id.toString(),
          title: 'Assignment Due Reminder',
          message: 'Relational Schema Normalization & ERD is due soon.',
          type: 'assignment',
          read: false,
          createdAt: new Date()
        },
        {
          userId: alex._id.toString(),
          title: 'Hackathon Registration Confirmed',
          message: 'Your registration for Annual Smart Hackathon 2026 is confirmed.',
          type: 'event',
          read: true,
          createdAt: new Date(Date.now() - 86400000)
        }
      ]);
    }

    if ((await ActivityLogModel.countDocuments()) === 0 && admin) {
      await ActivityLogModel.insertMany([
        {
          userId: admin._id.toString(),
          userName: 'System Administrator',
          action: 'DATABASE_SEED',
          description: 'Initial Smart Campus MongoDB collections and demo records populated automatically.',
          ipAddress: '127.0.0.1',
          createdAt: new Date()
        }
      ]);
    }
  } catch (error) {
    console.warn('⚠️  MongoDB auto-seed notice:', error.message);
  }
};

module.exports = { seedMongoOnStartup };
