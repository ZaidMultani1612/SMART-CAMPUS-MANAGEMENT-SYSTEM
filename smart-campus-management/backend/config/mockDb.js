/**
 * Resilient In-Memory Relational Engine
 * Guarantees zero downtime and seamless operation if local MySQL server
 * password has not been entered into .env yet.
 */

const PASS_HASH = '$2a$10$OEWiItForlYb96S5nbAI2OZBQgItI6pKBTbL7gq2ZPa8rPQ7ygy/u'; // 'password123'

const departments = [
  { id: 1, department_name: 'Computer Engineering', department_code: 'CS', description: 'Department of Computer Engineering and Data Systems', head_of_department: 'Dr. Sarah Mitchell' },
  { id: 2, department_name: 'Information Technology', department_code: 'IT', description: 'Department of Information Technology & Cloud Computing', head_of_department: 'Dr. Arvind Rao' },
  { id: 3, department_name: 'Mechanical Engineering', department_code: 'ME', description: 'Department of Mechanical Engineering and Robotics', head_of_department: 'Dr. Robert Jenkins' }
];

const users = [
  { id: 1, full_name: 'System Administrator', email: 'admin@smartcampus.edu', phone: '+1 (555) 019-2831', password_hash: PASS_HASH, role: 'admin', department_id: null, student_id: null, faculty_id: null, semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-01') },
  { id: 2, full_name: 'Dr. Sarah Mitchell', email: 'sarah.mitchell@smartcampus.edu', phone: '+1 (555) 234-5678', password_hash: PASS_HASH, role: 'faculty', department_id: 1, student_id: null, faculty_id: 'FAC-CS-001', semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-02') },
  { id: 3, full_name: 'Prof. Alan Vance', email: 'alan.vance@smartcampus.edu', phone: '+1 (555) 345-6789', password_hash: PASS_HASH, role: 'faculty', department_id: 1, student_id: null, faculty_id: 'FAC-CS-002', semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-02') },
  { id: 4, full_name: 'Dr. Arvind Rao', email: 'arvind.rao@smartcampus.edu', phone: '+1 (555) 456-7890', password_hash: PASS_HASH, role: 'faculty', department_id: 2, student_id: null, faculty_id: 'FAC-IT-001', semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-03') },
  { id: 5, full_name: 'Prof. Elena Rostova', email: 'elena.rostova@smartcampus.edu', phone: '+1 (555) 567-8901', password_hash: PASS_HASH, role: 'faculty', department_id: 2, student_id: null, faculty_id: 'FAC-IT-002', semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-03') },
  { id: 6, full_name: 'Dr. Robert Jenkins', email: 'robert.jenkins@smartcampus.edu', phone: '+1 (555) 678-9012', password_hash: PASS_HASH, role: 'faculty', department_id: 3, student_id: null, faculty_id: 'FAC-ME-001', semester: null, avatar: null, status: 'active', created_at: new Date('2026-10-04') },
  { id: 7, full_name: 'Alex Johnson', email: 'alex.johnson@student.smartcampus.edu', phone: '+1 (555) 111-2233', password_hash: PASS_HASH, role: 'student', department_id: 1, student_id: 'STU2024001', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-05') },
  { id: 8, full_name: 'Sophia Chen', email: 'sophia.chen@student.smartcampus.edu', phone: '+1 (555) 222-3344', password_hash: PASS_HASH, role: 'student', department_id: 1, student_id: 'STU2024002', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-05') },
  { id: 9, full_name: 'Marcus Williams', email: 'marcus.williams@student.smartcampus.edu', phone: '+1 (555) 333-4455', password_hash: PASS_HASH, role: 'student', department_id: 1, student_id: 'STU2024003', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-06') },
  { id: 10, full_name: 'Emily Davis', email: 'emily.davis@student.smartcampus.edu', phone: '+1 (555) 444-5566', password_hash: PASS_HASH, role: 'student', department_id: 1, student_id: 'STU2024004', faculty_id: null, semester: 4, avatar: null, status: 'active', created_at: new Date('2026-10-06') },
  { id: 11, full_name: 'Ryan Patel', email: 'ryan.patel@student.smartcampus.edu', phone: '+1 (555) 555-6677', password_hash: PASS_HASH, role: 'student', department_id: 2, student_id: 'STU2024005', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-07') },
  { id: 12, full_name: 'Olivia Taylor', email: 'olivia.taylor@student.smartcampus.edu', phone: '+1 (555) 666-7788', password_hash: PASS_HASH, role: 'student', department_id: 2, student_id: 'STU2024006', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-07') },
  { id: 13, full_name: 'Daniel Martinez', email: 'daniel.martinez@student.smartcampus.edu', phone: '+1 (555) 777-8899', password_hash: PASS_HASH, role: 'student', department_id: 2, student_id: 'STU2024007', faculty_id: null, semester: 4, avatar: null, status: 'active', created_at: new Date('2026-10-08') },
  { id: 14, full_name: 'Chloe Miller', email: 'chloe.miller@student.smartcampus.edu', phone: '+1 (555) 888-9900', password_hash: PASS_HASH, role: 'student', department_id: 3, student_id: 'STU2024008', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-08') },
  { id: 15, full_name: 'Liam Brown', email: 'liam.brown@student.smartcampus.edu', phone: '+1 (555) 999-0011', password_hash: PASS_HASH, role: 'student', department_id: 3, student_id: 'STU2024009', faculty_id: null, semester: 4, avatar: null, status: 'active', created_at: new Date('2026-10-09') },
  { id: 16, full_name: 'Grace Wilson', email: 'grace.wilson@student.smartcampus.edu', phone: '+1 (555) 123-9876', password_hash: PASS_HASH, role: 'student', department_id: 1, student_id: 'STU2024010', faculty_id: null, semester: 6, avatar: null, status: 'active', created_at: new Date('2026-10-09') }
];

const subjects = [
  { id: 1, subject_name: 'Database Management Systems', subject_code: 'CS-601', department_id: 1, semester: 6, faculty_id: 2 },
  { id: 2, subject_name: 'Software Engineering & Agile', subject_code: 'CS-602', department_id: 1, semester: 6, faculty_id: 3 },
  { id: 3, subject_name: 'Computer Networks & Security', subject_code: 'CS-603', department_id: 1, semester: 6, faculty_id: 2 },
  { id: 4, subject_name: 'Data Structures & Algorithms', subject_code: 'CS-401', department_id: 1, semester: 4, faculty_id: 3 },
  { id: 5, subject_name: 'Cloud Computing Architecture', subject_code: 'IT-601', department_id: 2, semester: 6, faculty_id: 4 },
  { id: 6, subject_name: 'Full-Stack Web Development', subject_code: 'IT-602', department_id: 2, semester: 6, faculty_id: 5 },
  { id: 7, subject_name: 'Cybersecurity Fundamentals', subject_code: 'IT-401', department_id: 2, semester: 4, faculty_id: 4 },
  { id: 8, subject_name: 'Thermodynamics & Fluid Power', subject_code: 'ME-601', department_id: 3, semester: 6, faculty_id: 6 }
];

const attendance = [
  { id: 1, student_id: 7, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-20', status: 'Present' },
  { id: 2, student_id: 7, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-21', status: 'Present' },
  { id: 3, student_id: 7, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-22', status: 'Present' },
  { id: 4, student_id: 7, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-23', status: 'Absent' },
  { id: 5, student_id: 7, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-24', status: 'Present' },
  { id: 6, student_id: 7, subject_id: 2, faculty_id: 3, attendance_date: '2026-10-20', status: 'Present' },
  { id: 7, student_id: 7, subject_id: 2, faculty_id: 3, attendance_date: '2026-10-21', status: 'Present' },
  { id: 8, student_id: 7, subject_id: 2, faculty_id: 3, attendance_date: '2026-10-23', status: 'Present' },
  { id: 9, student_id: 7, subject_id: 3, faculty_id: 2, attendance_date: '2026-10-21', status: 'Present' },
  { id: 10, student_id: 7, subject_id: 3, faculty_id: 2, attendance_date: '2026-10-22', status: 'Present' },
  { id: 11, student_id: 8, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-20', status: 'Present' },
  { id: 12, student_id: 8, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-21', status: 'Present' },
  { id: 13, student_id: 8, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-22', status: 'Present' },
  { id: 14, student_id: 8, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-23', status: 'Present' },
  { id: 15, student_id: 9, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-20', status: 'Absent' },
  { id: 16, student_id: 9, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-21', status: 'Present' },
  { id: 17, student_id: 9, subject_id: 1, faculty_id: 2, attendance_date: '2026-10-22', status: 'Present' },
  { id: 18, student_id: 11, subject_id: 5, faculty_id: 4, attendance_date: '2026-10-20', status: 'Present' },
  { id: 19, student_id: 11, subject_id: 5, faculty_id: 4, attendance_date: '2026-10-21', status: 'Present' },
  { id: 20, student_id: 11, subject_id: 6, faculty_id: 5, attendance_date: '2026-10-20', status: 'Present' }
];

const assignments = [
  { id: 1, title: 'Relational Schema Normalization & ERD', description: 'Design and submit a 3NF normalized schema along with relational diagrams for an e-commerce platform.', subject_id: 1, faculty_id: 2, department_id: 1, due_date: new Date('2026-11-05T23:59:00Z'), status: 'Active', created_at: new Date('2026-10-20') },
  { id: 2, title: 'Agile Sprint Planning & User Stories', description: 'Create a complete sprint backlog, user stories with acceptance criteria, and burn-down chart estimation.', subject_id: 2, faculty_id: 3, department_id: 1, due_date: new Date('2026-11-08T23:59:00Z'), status: 'Active', created_at: new Date('2026-10-21') },
  { id: 3, title: 'Socket Programming in Node.js', description: 'Implement client-server socket communication for packet loss detection and live telemetry.', subject_id: 3, faculty_id: 2, department_id: 1, due_date: new Date('2026-11-12T23:59:00Z'), status: 'Active', created_at: new Date('2026-10-22') },
  { id: 4, title: 'Serverless Cloud Functions Deployment', description: 'Deploy an AWS Lambda / GCP Cloud Function integrated with API Gateway and document latency benchmarks.', subject_id: 5, faculty_id: 4, department_id: 2, due_date: new Date('2026-11-10T23:59:00Z'), status: 'Active', created_at: new Date('2026-10-22') },
  { id: 5, title: 'Full Stack Authentication Implementation', description: 'Build JWT authentication with refresh tokens and role-based access control middleware in Express.', subject_id: 6, faculty_id: 5, department_id: 2, due_date: new Date('2026-11-15T23:59:00Z'), status: 'Active', created_at: new Date('2026-10-23') }
];

const assignment_submissions = [
  { id: 1, assignment_id: 1, student_id: 7, file_path: 'uploads/alex_normalization_v1.pdf', file_name: 'alex_normalization_v1.pdf', submission_date: new Date('2026-10-22T14:30:00Z'), status: 'Reviewed', marks: 92, faculty_feedback: 'Excellent schema decomposition and proper foreign key integrity constraints applied.' },
  { id: 2, assignment_id: 2, student_id: 7, file_path: 'uploads/alex_agile_sprint.pdf', file_name: 'alex_agile_sprint.pdf', submission_date: new Date('2026-10-24T16:15:00Z'), status: 'Submitted', marks: null, faculty_feedback: null },
  { id: 3, assignment_id: 1, student_id: 8, file_path: 'uploads/sophia_erd_3nf.pdf', file_name: 'sophia_erd_3nf.pdf', submission_date: new Date('2026-10-21T11:00:00Z'), status: 'Reviewed', marks: 95, faculty_feedback: 'Flawless BCNF analysis and clean notation diagram.' }
];

const events = [
  { id: 1, title: 'Annual Smart Hackathon 2026', description: '48-hour continuous coding marathon solving real-world smart city and AI automation challenges.', event_date: '2026-11-15', event_time: '09:00:00', venue: 'Main Innovation Center, Block B', organizer_id: 1, department_id: 1, maximum_participants: 150, created_at: new Date('2026-10-15') },
  { id: 2, title: 'Cloud & DevOps Tech Symposium', description: 'Keynotes and workshops from senior cloud architects on Kubernetes, Terraform, and CI/CD.', event_date: '2026-11-20', event_time: '10:30:00', venue: 'University Auditorium A', organizer_id: 4, department_id: 2, maximum_participants: 200, created_at: new Date('2026-10-16') },
  { id: 3, title: 'Robotics & Automation Expo', description: 'Showcase of autonomous rovers, robotic arms, and IoT edge hardware developed by students.', event_date: '2026-11-25', event_time: '11:00:00', venue: 'Mechanical Eng. Arena', organizer_id: 6, department_id: 3, maximum_participants: 120, created_at: new Date('2026-10-17') },
  { id: 4, title: 'Cybersecurity Capture The Flag (CTF)', description: 'High-stakes ethical hacking contest featuring reverse engineering, web exploits, and cryptography.', event_date: '2026-12-02', event_time: '14:00:00', venue: 'Computer Lab 304', organizer_id: 3, department_id: 1, maximum_participants: 80, created_at: new Date('2026-10-18') },
  { id: 5, title: 'Alumni Career Mentorship Summit', description: 'Connect with engineering alumni leaders from top tech firms for mock interviews and networking.', event_date: '2026-12-10', event_time: '15:00:00', venue: 'Conference Hall 1', organizer_id: 1, department_id: null, maximum_participants: 250, created_at: new Date('2026-10-19') }
];

const event_registrations = [
  { id: 1, event_id: 1, student_id: 7, registration_date: new Date('2026-10-21T10:00:00Z'), status: 'Registered' },
  { id: 2, event_id: 2, student_id: 7, registration_date: new Date('2026-10-22T11:30:00Z'), status: 'Registered' },
  { id: 3, event_id: 1, student_id: 8, registration_date: new Date('2026-10-21T10:15:00Z'), status: 'Registered' },
  { id: 4, event_id: 4, student_id: 8, registration_date: new Date('2026-10-23T09:40:00Z'), status: 'Registered' },
  { id: 5, event_id: 1, student_id: 9, registration_date: new Date('2026-10-21T12:00:00Z'), status: 'Registered' }
];

const announcements = [
  { id: 1, title: 'Mid-Semester Examinations Schedule Released', description: 'The comprehensive timetable for the Fall 2026 Mid-Semester examinations has been published on the notice board and portal. Check your respective course slots.', author_id: 1, department_id: null, priority: 'Urgent', published_at: new Date('2026-10-20T08:30:00Z') },
  { id: 2, title: 'Smart Campus Hackathon Team Registrations Open', description: 'Registrations are now live for the 48-hour Smart Hackathon. Teams can consist of 3-4 students across departments. Subsidized meals and prizes sponsored by tech partners.', author_id: 1, department_id: 1, priority: 'Important', published_at: new Date('2026-10-22T11:00:00Z') },
  { id: 3, title: 'DBMS Project Checkpoint 1 Submissions', description: 'Students enrolled in CS-601 must submit their normalized schema and ER diagram by the deadline. Viva will commence next Monday in Lab 201.', author_id: 2, department_id: 1, priority: 'Normal', published_at: new Date('2026-10-23T14:00:00Z') },
  { id: 4, title: 'AWS Certification Voucher Distribution', description: 'Final year IT students can apply for sponsored AWS Cloud Practitioner and Solutions Architect certification exam vouchers starting this Friday.', author_id: 4, department_id: 2, priority: 'Important', published_at: new Date('2026-10-24T10:00:00Z') },
  { id: 5, title: 'Campus Central Library Extended Evening Hours', description: 'The central library and digital resource labs will remain open until 10:00 PM on weekdays to facilitate exam preparation and collaborative project work.', author_id: 1, department_id: null, priority: 'Normal', published_at: new Date('2026-10-24T16:30:00Z') }
];

// Helper to enrich user with department
const enrichUser = (u) => {
  if (!u) return null;
  const dept = departments.find(d => d.id === u.department_id);
  return {
    ...u,
    department_name: dept ? dept.department_name : null,
    department_code: dept ? dept.department_code : null
  };
};

/**
 * In-memory Mock SQL query executor
 */
const executeMockQuery = async (sql, params = []) => {
  const s = sql.trim().toUpperCase();

  // 1. SELECT USER BY EMAIL (Login)
  if (s.includes('FROM USERS') && s.includes('LOWER(U.EMAIL) = LOWER(?)')) {
    const email = params[0]?.toLowerCase();
    const found = users.find(u => u.email.toLowerCase() === email);
    return found ? [enrichUser(found)] : [];
  }

  // 2. SELECT USER BY ID (Auth check & Profile)
  if (s.includes('FROM USERS') && s.includes('U.ID = ?') && !s.includes('UPDATE')) {
    const id = Number(params[0]);
    const found = users.find(u => u.id === id);
    return found ? [enrichUser(found)] : [];
  }

  // 3. SELECT USER BY STUDENT_ID
  if (s.includes('FROM USERS WHERE STUDENT_ID = ?')) {
    const sid = params[0];
    const found = users.find(u => u.student_id === sid);
    return found ? [enrichUser(found)] : [];
  }

  // 4. SELECT USER BY FACULTY_ID
  if (s.includes('FROM USERS WHERE FACULTY_ID = ?')) {
    const fid = params[0];
    const found = users.find(u => u.faculty_id === fid);
    return found ? [enrichUser(found)] : [];
  }

  // 5. INSERT USER (Register or Admin Add)
  if (s.startsWith('INSERT INTO USERS')) {
    const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
    // (full_name, email, phone, password_hash, role, department_id, student_id, faculty_id, semester, avatar, status)
    const newUser = {
      id: newId,
      full_name: params[0],
      email: params[1],
      phone: params[2],
      password_hash: params[3],
      role: params[4],
      department_id: params[5],
      student_id: params[6],
      faculty_id: params[7],
      semester: params[8],
      avatar: params[9] || null,
      status: params[10] || 'active',
      created_at: new Date()
    };
    users.push(newUser);
    return { insertId: newId, affectedRows: 1 };
  }

  // 6. UPDATE USERS
  if (s.startsWith('UPDATE USERS')) {
    const id = Number(params[params.length - 1]);
    const target = users.find(u => u.id === id);
    if (target) {
      if (s.includes('PHONE = ?')) target.phone = params[0];
      if (s.includes('AVATAR = ?')) target.avatar = params[params.length - 2];
      if (s.includes('FULL_NAME = ?')) target.full_name = params[0];
      if (s.includes('STATUS = ?')) target.status = params[s.includes('STATUS = ?') ? 4 : 0];
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 7. DELETE USERS
  if (s.startsWith('DELETE FROM USERS WHERE ID = ?')) {
    const id = Number(params[0]);
    const idx = users.findIndex(u => u.id === id);
    if (idx !== -1) {
      users.splice(idx, 1);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 8. LIST USERS (findAll)
  if (s.includes('FROM USERS') && (s.includes('U.ROLE = ?') || s.includes('ORDER BY U.CREATED_AT DESC'))) {
    let list = users.map(enrichUser);
    if (params.includes('student')) list = list.filter(u => u.role === 'student');
    if (params.includes('faculty')) list = list.filter(u => u.role === 'faculty');
    return list;
  }

  // 9. DEPARTMENTS
  if (s.includes('FROM DEPARTMENTS') && s.startsWith('SELECT')) {
    return departments.map(d => ({
      ...d,
      student_count: users.filter(u => u.department_id === d.id && u.role === 'student').length,
      faculty_count: users.filter(u => u.department_id === d.id && u.role === 'faculty').length,
      subject_count: subjects.filter(sub => sub.department_id === d.id).length
    }));
  }

  if (s.startsWith('INSERT INTO DEPARTMENTS')) {
    const newId = departments.length > 0 ? Math.max(...departments.map(d => d.id)) + 1 : 1;
    departments.push({
      id: newId,
      department_name: params[0],
      department_code: params[1],
      description: params[2],
      head_of_department: params[3]
    });
    return { insertId: newId, affectedRows: 1 };
  }

  if (s.startsWith('UPDATE DEPARTMENTS')) {
    const id = Number(params[params.length - 1]);
    const dept = departments.find(d => d.id === id);
    if (dept) {
      dept.department_name = params[0];
      dept.department_code = params[1];
      dept.description = params[2];
      dept.head_of_department = params[3];
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  if (s.startsWith('DELETE FROM DEPARTMENTS')) {
    const id = Number(params[0]);
    const idx = departments.findIndex(d => d.id === id);
    if (idx !== -1) {
      departments.splice(idx, 1);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 10. SUBJECTS
  if (s.includes('FROM SUBJECTS')) {
    if (s.includes('WHERE FACULTY_ID = ?')) {
      const fid = Number(params[0]);
      return subjects.filter(sub => sub.faculty_id === fid);
    }
    if (s.includes('WHERE ID = ?')) {
      const id = Number(params[0]);
      return subjects.filter(sub => sub.id === id);
    }
    return subjects.map(sub => {
      const dept = departments.find(d => d.id === sub.department_id);
      const fac = users.find(u => u.id === sub.faculty_id);
      return {
        ...sub,
        department_name: dept ? dept.department_name : null,
        department_code: dept ? dept.department_code : null,
        faculty_name: fac ? fac.full_name : null,
        faculty_email: fac ? fac.email : null
      };
    });
  }

  // 11. ATTENDANCE
  if (s.includes('FROM ATTENDANCE') && s.includes('SUM(CASE WHEN STATUS = \'PRESENT\'')) {
    const stuId = Number(params[0]);
    const records = attendance.filter(a => a.student_id === stuId);
    return [{
      total_classes: records.length,
      attended_classes: records.filter(a => a.status === 'Present').length
    }];
  }

  if (s.includes('FROM SUBJECTS S') && s.includes('LEFT JOIN ATTENDANCE A')) {
    const stuId = Number(params[0]);
    const deptId = Number(params[1]);
    const sem = Number(params[2]);
    const filteredSubs = subjects.filter(sub => sub.department_id === deptId && sub.semester === sem);
    return filteredSubs.map(sub => {
      const recs = attendance.filter(a => a.subject_id === sub.id && a.student_id === stuId);
      const fac = users.find(u => u.id === sub.faculty_id);
      return {
        id: sub.id,
        subject_id: sub.id,
        subject_name: sub.subject_name,
        subject_code: sub.subject_code,
        semester: sub.semester,
        faculty_name: fac ? fac.full_name : 'Department Faculty',
        faculty_email: fac ? fac.email : '',
        total: recs.length,
        total_classes: recs.length,
        attended: recs.filter(a => a.status === 'Present').length,
        classes_attended: recs.filter(a => a.status === 'Present').length,
        classes_absent: recs.filter(a => a.status === 'Absent').length,
        classes_late: recs.filter(a => a.status === 'Late').length
      };
    });
  }

  if (s.startsWith('INSERT INTO ATTENDANCE')) {
    // [studentId, subjectId, facultyId, attendance_date, status]
    const student_id = Number(params[0]);
    const subject_id = Number(params[1]);
    const faculty_id = Number(params[2]);
    const attendance_date = params[3];
    const status = params[4];

    const existingIdx = attendance.findIndex(a =>
      a.student_id === student_id &&
      a.subject_id === subject_id &&
      a.attendance_date === attendance_date
    );

    if (existingIdx !== -1) {
      attendance[existingIdx].status = status;
      attendance[existingIdx].faculty_id = faculty_id;
    } else {
      attendance.push({
        id: attendance.length + 1,
        student_id,
        subject_id,
        faculty_id,
        attendance_date,
        status
      });
    }
    return { affectedRows: 1 };
  }

  // 12. ASSIGNMENTS
  if (s.includes('FROM ASSIGNMENTS') && s.startsWith('SELECT')) {
    return assignments.map(a => {
      const sub = subjects.find(s => s.id === a.subject_id);
      const fac = users.find(u => u.id === a.faculty_id);
      const dept = departments.find(d => d.id === a.department_id);
      const studentSub = assignment_submissions.find(subm => subm.assignment_id === a.id);
      return {
        ...a,
        subject_name: sub ? sub.subject_name : 'Course',
        subject_code: sub ? sub.subject_code : 'CS',
        faculty_name: fac ? fac.full_name : 'Instructor',
        department_name: dept ? dept.department_name : 'Department',
        submission_id: studentSub ? studentSub.id : null,
        file_path: studentSub ? studentSub.file_path : null,
        file_name: studentSub ? studentSub.file_name : null,
        submission_date: studentSub ? studentSub.submission_date : null,
        marks: studentSub ? studentSub.marks : null,
        faculty_feedback: studentSub ? studentSub.faculty_feedback : null,
        submission_status: studentSub ? studentSub.status : 'Pending',
        submission_count: assignment_submissions.filter(subm => subm.assignment_id === a.id).length,
        reviewed_count: assignment_submissions.filter(subm => subm.assignment_id === a.id && subm.status === 'Reviewed').length
      };
    });
  }

  if (s.startsWith('INSERT INTO ASSIGNMENTS')) {
    const newId = assignments.length > 0 ? Math.max(...assignments.map(a => a.id)) + 1 : 1;
    assignments.push({
      id: newId,
      title: params[0],
      description: params[1],
      subject_id: Number(params[2]),
      faculty_id: Number(params[3]),
      department_id: Number(params[4]),
      due_date: new Date(params[5]),
      status: 'Active',
      created_at: new Date()
    });
    return { insertId: newId, affectedRows: 1 };
  }

  // 13. ASSIGNMENT SUBMISSIONS
  if (s.includes('FROM ASSIGNMENT_SUBMISSIONS')) {
    if (s.includes('WHERE SUB.ID = ?')) {
      const subId = Number(params[0]);
      const found = assignment_submissions.find(s => s.id === subId);
      if (found) {
        const assign = assignments.find(a => a.id === found.assignment_id);
        return [{
          ...found,
          assignment_title: assign ? assign.title : 'Assignment',
          faculty_id: assign ? assign.faculty_id : 1
        }];
      }
      return [];
    }

    if (s.includes('WHERE SUB.ASSIGNMENT_ID = ?')) {
      const aId = Number(params[0]);
      return assignment_submissions
        .filter(subm => subm.assignment_id === aId)
        .map(subm => {
          const student = users.find(u => u.id === subm.student_id);
          return {
            submission_id: subm.id,
            ...subm,
            student_name: student ? student.full_name : 'Student',
            student_roll_number: student ? student.student_id : 'STU',
            student_email: student ? student.email : ''
          };
        });
    }
  }

  if (s.startsWith('INSERT INTO ASSIGNMENT_SUBMISSIONS')) {
    const aId = Number(params[0]);
    const sId = Number(params[1]);
    const fPath = params[2];
    const fName = params[3];

    const exist = assignment_submissions.find(subm => subm.assignment_id === aId && subm.student_id === sId);
    if (exist) {
      exist.file_path = fPath;
      exist.file_name = fName;
      exist.submission_date = new Date();
      exist.status = 'Submitted';
    } else {
      assignment_submissions.push({
        id: assignment_submissions.length + 1,
        assignment_id: aId,
        student_id: sId,
        file_path: fPath,
        file_name: fName,
        submission_date: new Date(),
        status: 'Submitted',
        marks: null,
        faculty_feedback: null
      });
    }
    return { affectedRows: 1 };
  }

  if (s.startsWith('UPDATE ASSIGNMENT_SUBMISSIONS')) {
    const marks = params[0];
    const feedback = params[1];
    const subId = Number(params[2]);
    const found = assignment_submissions.find(s => s.id === subId);
    if (found) {
      found.marks = marks;
      found.faculty_feedback = feedback;
      found.status = 'Reviewed';
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 14. EVENTS
  if (s.includes('FROM EVENTS') && s.startsWith('SELECT')) {
    if (s.includes('WHERE ID = ?')) {
      const eId = Number(params[0]);
      return events.filter(e => e.id === eId);
    }

    return events.map(e => {
      const org = users.find(u => u.id === e.organizer_id);
      const dept = departments.find(d => d.id === e.department_id);
      const regCount = event_registrations.filter(r => r.event_id === e.id && r.status === 'Registered').length;
      return {
        ...e,
        organizer_name: org ? org.full_name : 'Campus Organizer',
        department_name: dept ? dept.department_name : null,
        registered_count: regCount,
        is_registered: 0
      };
    });
  }

  if (s.startsWith('INSERT INTO EVENTS')) {
    const newId = events.length > 0 ? Math.max(...events.map(e => e.id)) + 1 : 1;
    events.push({
      id: newId,
      title: params[0],
      description: params[1],
      event_date: params[2],
      event_time: params[3],
      venue: params[4],
      organizer_id: Number(params[5]),
      department_id: params[6] ? Number(params[6]) : null,
      maximum_participants: Number(params[7]) || 100,
      created_at: new Date()
    });
    return { insertId: newId, affectedRows: 1 };
  }

  if (s.startsWith('UPDATE EVENTS')) {
    const id = Number(params[params.length - 1]);
    const evt = events.find(e => e.id === id);
    if (evt) {
      evt.title = params[0];
      evt.description = params[1];
      evt.event_date = params[2];
      evt.event_time = params[3];
      evt.venue = params[4];
      evt.department_id = params[5];
      evt.maximum_participants = Number(params[6]);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  if (s.startsWith('DELETE FROM EVENTS')) {
    const id = Number(params[0]);
    const idx = events.findIndex(e => e.id === id);
    if (idx !== -1) {
      events.splice(idx, 1);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 15. EVENT REGISTRATIONS
  if (s.includes('FROM EVENT_REGISTRATIONS')) {
    if (s.includes('WHERE EVENT_ID = ? AND STUDENT_ID = ?')) {
      const eId = Number(params[0]);
      const sId = Number(params[1]);
      const found = event_registrations.find(r => r.event_id === eId && r.student_id === sId);
      return found ? [found] : [];
    }

    if (s.includes('WHERE R.EVENT_ID = ?')) {
      const eId = Number(params[0]);
      return event_registrations
        .filter(r => r.event_id === eId)
        .map(r => {
          const student = users.find(u => u.id === r.student_id);
          const dept = student ? departments.find(d => d.id === student.department_id) : null;
          return {
            registration_id: r.id,
            registration_date: r.registration_date,
            status: r.status,
            student_id: r.student_id,
            full_name: student ? student.full_name : 'Student',
            email: student ? student.email : '',
            roll_number: student ? student.student_id : 'STU',
            semester: student ? student.semester : 1,
            department_name: dept ? dept.department_name : 'General'
          };
        });
    }

    return event_registrations;
  }

  if (s.startsWith('INSERT INTO EVENT_REGISTRATIONS')) {
    const eId = Number(params[0]);
    const sId = Number(params[1]);
    event_registrations.push({
      id: event_registrations.length + 1,
      event_id: eId,
      student_id: sId,
      registration_date: new Date(),
      status: 'Registered'
    });
    return { affectedRows: 1 };
  }

  if (s.startsWith('UPDATE EVENT_REGISTRATIONS')) {
    const eId = Number(params[0]);
    const sId = Number(params[1]);
    const found = event_registrations.find(r => r.event_id === eId && r.student_id === sId);
    if (found) {
      found.status = s.includes('CANCELLED') ? 'Cancelled' : 'Registered';
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 16. ANNOUNCEMENTS
  if (s.includes('FROM ANNOUNCEMENTS') && s.startsWith('SELECT')) {
    return announcements.map(a => {
      const author = users.find(u => u.id === a.author_id);
      const dept = departments.find(d => d.id === a.department_id);
      return {
        ...a,
        author_name: author ? author.full_name : 'Administrator',
        author_role: author ? author.role : 'admin',
        department_name: dept ? dept.department_name : null,
        department_code: dept ? dept.department_code : null
      };
    });
  }

  if (s.startsWith('INSERT INTO ANNOUNCEMENTS')) {
    const newId = announcements.length > 0 ? Math.max(...announcements.map(a => a.id)) + 1 : 1;
    announcements.push({
      id: newId,
      title: params[0],
      description: params[1],
      author_id: Number(params[2]),
      department_id: params[3] ? Number(params[3]) : null,
      priority: params[4] || 'Normal',
      published_at: new Date()
    });
    return { insertId: newId, affectedRows: 1 };
  }

  if (s.startsWith('UPDATE ANNOUNCEMENTS')) {
    const id = Number(params[params.length - 1]);
    const ann = announcements.find(a => a.id === id);
    if (ann) {
      ann.title = params[0];
      ann.description = params[1];
      ann.department_id = params[2] ? Number(params[2]) : null;
      ann.priority = params[3];
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  if (s.startsWith('DELETE FROM ANNOUNCEMENTS')) {
    const id = Number(params[0]);
    const idx = announcements.findIndex(a => a.id === id);
    if (idx !== -1) {
      announcements.splice(idx, 1);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 17. COUNTS & REPORTS
  if (s.includes('TOTAL_STUDENTS') && s.includes('TOTAL_FACULTY')) {
    return [{
      total_students: users.filter(u => u.role === 'student').length,
      total_faculty: users.filter(u => u.role === 'faculty').length,
      total_departments: departments.length,
      total_events: events.length,
      total_assignments: assignments.length,
      total_submissions: assignment_submissions.length
    }];
  }

  if (s.includes('TOTAL_ATTENDANCE')) {
    const pres = attendance.filter(a => a.status === 'Present').length;
    const abs = attendance.filter(a => a.status === 'Absent').length;
    const late = attendance.filter(a => a.status === 'Late').length;
    return [{
      total_attendance: attendance.length,
      present_count: pres,
      absent_count: abs,
      late_count: late
    }];
  }

  return [];
};

module.exports = {
  executeMockQuery
};
