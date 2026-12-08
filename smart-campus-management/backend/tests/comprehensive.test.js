const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const express = require('express');
const fs = require('fs');
const path = require('path');

// Load all models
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

// Load middleware & routes
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { notFound, errorHandler } = require('../middleware/errorMiddleware');
const generateToken = require('../utils/generateToken');

const authRoutes = require('../routes/authRoutes');
const studentRoutes = require('../routes/studentRoutes');
const facultyRoutes = require('../routes/facultyRoutes');
const attendanceRoutes = require('../routes/attendanceRoutes');
const assignmentRoutes = require('../routes/assignmentRoutes');
const eventRoutes = require('../routes/eventRoutes');
const announcementRoutes = require('../routes/announcementRoutes');
const departmentRoutes = require('../routes/departmentRoutes');
const feedbackRoutes = require('../routes/feedbackRoutes');
const reportRoutes = require('../routes/reportRoutes');
const adminRoutes = require('../routes/adminRoutes');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name} -> ${err.message}`);
    failed++;
  }
}

function makeRequest(port, method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers
        }
      },
      res => {
        let data = '';
        res.on('data', chunk => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('\n🧪 Running Comprehensive Smart Campus Test Suite...\n');

  // 1. Schema & Model Validation Tests
  console.log('--- 1. Mongoose Schema & ObjectId Validation Tests ---');

  await test('Department schema validates valid department & rejects missing code', async () => {
    const validDept = new Department({
      department_name: 'Electrical Engineering',
      department_code: 'EE',
      head_of_department: 'Dr. Tesla'
    });
    await validDept.validate();
    assert.strictEqual(validDept.department_code, 'EE');

    const invalidDept = new Department({ department_name: 'Missing Code' });
    await assert.rejects(() => invalidDept.validate());
  });

  await test('User schema accepts valid ObjectId for department_id & rejects integer/invalid ObjectId', async () => {
    const deptId = new mongoose.Types.ObjectId();
    const validUser = new User.Model({
      full_name: 'Test Student',
      email: 'test@student.edu',
      password_hash: 'hashed123',
      role: 'student',
      department_id: deptId,
      student_id: 'STU999',
      semester: 1
    });
    await validUser.validate();

    const invalidUser = new User.Model({
      full_name: 'Bad Dept',
      email: 'bad@student.edu',
      password_hash: 'hashed123',
      role: 'student',
      department_id: 6
    });
    await assert.rejects(() => invalidUser.validate(), /Cast to ObjectId failed/);
  });

  await test('User schema omits the unused role-specific ID to satisfy sparse unique indexes', async () => {
    const student = new User.Model({
      full_name: 'Test Student',
      email: 'student@example.edu',
      password_hash: 'hashed123',
      role: 'student',
      student_id: 'STU100'
    });
    const faculty = new User.Model({
      full_name: 'Test Faculty',
      email: 'faculty@example.edu',
      password_hash: 'hashed123',
      role: 'faculty',
      faculty_id: 'FAC100'
    });

    assert.strictEqual(student.faculty_id, undefined);
    assert.strictEqual(Object.hasOwn(student.toObject(), 'faculty_id'), false);
    assert.strictEqual(faculty.student_id, undefined);
    assert.strictEqual(Object.hasOwn(faculty.toObject(), 'student_id'), false);
  });

  await test('User schema has no stale "id" field in schema paths', async () => {
    assert.strictEqual(User.Model.schema.path('id'), undefined);
    assert.strictEqual(Department.schema.path('id'), undefined);
    assert.strictEqual(Subject.schema.path('id'), undefined);
  });

  await test('Subject, Attendance, Assignment, Submission, Event, Registration, Announcement schemas validate cleanly', async () => {
    const oid = () => new mongoose.Types.ObjectId();
    await new Subject({ subject_name: 'AI', subject_code: 'CS-701', department_id: oid(), semester: 7 }).validate();
    await new Attendance({ student_id: oid(), subject_id: oid(), faculty_id: oid(), attendance_date: '2026-12-08', status: 'Present' }).validate();
    await new Assignment({ title: 'HW1', subject_id: oid(), faculty_id: oid(), department_id: oid(), due_date: new Date() }).validate();
    await new AssignmentSubmission({ assignment_id: oid(), student_id: oid(), file_path: 'uploads/test.pdf' }).validate();
    await new Event({ title: 'Tech Fest', event_date: '2026-12-20', event_time: '10:00:00', venue: 'Hall', organizer_id: oid() }).validate();
    await new EventRegistration({ event_id: oid(), student_id: oid() }).validate();
    await new Announcement({ title: 'Notice', description: 'Test notice', author_id: oid(), priority: 'Important' }).validate();
    await new FeedbackModel({ studentId: oid().toString(), category: 'Faculty', subject: 'Great', description: 'Nice', rating: 5 }).validate();
    await new NotificationModel({ userId: oid().toString(), title: 'Alert', message: 'Check' }).validate();
    await new ActivityLogModel({ userId: oid().toString(), action: 'TEST', description: 'Run test' }).validate();
  });

  // 2. Security & Auth Tests
  console.log('\n--- 2. JWT & Role Middleware Tests ---');

  await test('generateToken creates valid JWT containing ObjectId string', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    const token = generateToken({
      id,
      email: 'admin@smartcampus.edu',
      role: 'admin',
      department_id: null,
      full_name: 'Admin'
    });
    assert.strictEqual(typeof token, 'string');
    assert(token.split('.').length === 3);
  });

  await test('authorize middleware blocks unauthorized roles with 403', async () => {
    let statusCalled = null;
    let nextCalled = false;
    const req = { user: { role: 'student' } };
    const res = {
      status: code => {
        statusCalled = code;
        return { json: () => {} };
      }
    };
    authorize('admin')(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(statusCalled, 403);
    assert.strictEqual(nextCalled, false);
  });

  await test('authorize middleware allows matching role', async () => {
    let nextCalled = false;
    const req = { user: { role: 'admin' } };
    const res = { status: () => ({ json: () => {} }) };
    authorize('admin', 'faculty')(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true);
  });

  // 3. Static Code Safety Audit
  console.log('\n--- 3. Static Code Safety Audit (No parseInt on ObjectIds) ---');

  await test('No parseInt(req.params...) in backend controllers', async () => {
    const ctrlDir = path.join(__dirname, '../controllers');
    const files = fs.readdirSync(ctrlDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const content = fs.readFileSync(path.join(ctrlDir, file), 'utf8');
      assert(!/parseInt\s*\(\s*req\.params\./.test(content), `Found parseInt(req.params) in ${file}`);
    }
  });

  await test('No parseInt on department_id or subject_id in frontend src', async () => {
    const srcDir = path.join(__dirname, '../../frontend/src');
    function walk(dir) {
      let results = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results = results.concat(walk(full));
        else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) results.push(full);
      }
      return results;
    }
    for (const file of walk(srcDir)) {
      const content = fs.readFileSync(file, 'utf8');
      assert(!/parseInt\s*\(\s*(departmentId|subjectId|selectedSubjectId)/.test(content), `Found parseInt on ObjectId in ${file}`);
    }
  });

  // 4. Express HTTP Route & Error Handling Tests
  console.log('\n--- 4. Express HTTP Endpoint & Security Tests ---');

  const app = express();
  app.use(express.json());
  app.get('/api/health', (req, res) => res.status(200).json({ status: 'online' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/faculty', facultyRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);
  app.use(notFound);
  app.use(errorHandler);

  const server = app.listen(0);
  const { port } = server.address();

  try {
    await test('GET /api/health returns 200 online', async () => {
      const res = await makeRequest(port, 'GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.status, 'online');
    });

    await test('POST /api/auth/register rejects admin role signup with 400', async () => {
      const res = await makeRequest(port, 'POST', '/api/auth/register', {
        full_name: 'Hacker',
        email: 'hacker@test.com',
        password: 'password123',
        role: 'admin'
      });
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });

    await test('POST /api/auth/register rejects short password with 400', async () => {
      const res = await makeRequest(port, 'POST', '/api/auth/register', {
        full_name: 'Student',
        email: 'student@test.com',
        password: '123',
        role: 'student'
      });
      assert.strictEqual(res.status, 400);
    });

    await test('POST /api/auth/login rejects missing credentials with 400', async () => {
      const res = await makeRequest(port, 'POST', '/api/auth/login', { email: '' });
      assert.strictEqual(res.status, 400);
    });

    await test('Protected routes reject unauthenticated requests with 401', async () => {
      const endpoints = [
        ['GET', '/api/students/dashboard'],
        ['GET', '/api/faculty/dashboard'],
        ['GET', '/api/admin/dashboard'],
        ['POST', '/api/departments'],
        ['POST', '/api/events'],
        ['POST', '/api/announcements'],
        ['POST', '/api/attendance/submit'],
        ['GET', '/api/admin/reports']
      ];
      for (const [method, url] of endpoints) {
        const res = await makeRequest(port, method, url, {});
        assert.strictEqual(res.status, 401, `${method} ${url} should return 401 without token`);
      }
    });

    await test('Unknown route returns 404 JSON', async () => {
      const res = await makeRequest(port, 'GET', '/api/nonexistent-endpoint');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  } finally {
    server.close();
  }

  console.log(`\n📊 Test Summary: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
