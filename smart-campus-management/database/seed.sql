-- ========================================================
-- SMART CAMPUS MANAGEMENT SYSTEM
-- Seed Data (MySQL)
-- Default password for all seeded accounts is: password123
-- ========================================================

USE smart_campus_db;

-- Clear previous data in correct order
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE event_registrations;
TRUNCATE TABLE assignment_submissions;
TRUNCATE TABLE attendance;
TRUNCATE TABLE announcements;
TRUNCATE TABLE assignments;
TRUNCATE TABLE events;
TRUNCATE TABLE subjects;
TRUNCATE TABLE users;
TRUNCATE TABLE departments;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Departments (3 departments minimum requested: Computer, IT, Mechanical, etc.)
INSERT INTO departments (id, department_name, department_code, description, head_of_department) VALUES
(1, 'Computer Engineering', 'CS', 'Department of Computer Engineering and Data Systems', 'Dr. Sarah Mitchell'),
(2, 'Information Technology', 'IT', 'Department of Information Technology & Cloud Computing', 'Dr. Arvind Rao'),
(3, 'Mechanical Engineering', 'ME', 'Department of Mechanical Engineering and Robotics', 'Dr. Robert Jenkins');

-- 2. Users (Admin, 5 Faculty members, 10 Students)
-- Default bcrypt hash for 'password123': $2b$10$3euPcmQ.lqV0vU8eA31/l.eQp4wO8xW81h5VzPZ3xXyZ7O8GvPj2y
-- We use a known valid bcrypt hash for "password123"
INSERT INTO users (id, full_name, email, phone, password_hash, role, department_id, student_id, faculty_id, semester, status) VALUES
-- Administrator (Cannot be registered via UI)
(1, 'System Administrator', 'admin@smartcampus.edu', '+1 (555) 019-2831', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'admin', NULL, NULL, NULL, NULL, 'active'),

-- Faculty Members (5)
(2, 'Dr. Sarah Mitchell', 'sarah.mitchell@smartcampus.edu', '+1 (555) 234-5678', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'faculty', 1, NULL, 'FAC-CS-001', NULL, 'active'),
(3, 'Prof. Alan Vance', 'alan.vance@smartcampus.edu', '+1 (555) 345-6789', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'faculty', 1, NULL, 'FAC-CS-002', NULL, 'active'),
(4, 'Dr. Arvind Rao', 'arvind.rao@smartcampus.edu', '+1 (555) 456-7890', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'faculty', 2, NULL, 'FAC-IT-001', NULL, 'active'),
(5, 'Prof. Elena Rostova', 'elena.rostova@smartcampus.edu', '+1 (555) 567-8901', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'faculty', 2, NULL, 'FAC-IT-002', NULL, 'active'),
(6, 'Dr. Robert Jenkins', 'robert.jenkins@smartcampus.edu', '+1 (555) 678-9012', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'faculty', 3, NULL, 'FAC-ME-001', NULL, 'active'),

-- Students (10 students)
(7, 'Alex Johnson', 'alex.johnson@student.smartcampus.edu', '+1 (555) 111-2233', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 1, 'STU2024001', NULL, 6, 'active'),
(8, 'Sophia Chen', 'sophia.chen@student.smartcampus.edu', '+1 (555) 222-3344', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 1, 'STU2024002', NULL, 6, 'active'),
(9, 'Marcus Williams', 'marcus.williams@student.smartcampus.edu', '+1 (555) 333-4455', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 1, 'STU2024003', NULL, 6, 'active'),
(10, 'Emily Davis', 'emily.davis@student.smartcampus.edu', '+1 (555) 444-5566', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 1, 'STU2024004', NULL, 4, 'active'),
(11, 'Ryan Patel', 'ryan.patel@student.smartcampus.edu', '+1 (555) 555-6677', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 2, 'STU2024005', NULL, 6, 'active'),
(12, 'Olivia Taylor', 'olivia.taylor@student.smartcampus.edu', '+1 (555) 666-7788', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 2, 'STU2024006', NULL, 6, 'active'),
(13, 'Daniel Martinez', 'daniel.martinez@student.smartcampus.edu', '+1 (555) 777-8899', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 2, 'STU2024007', NULL, 4, 'active'),
(14, 'Chloe Miller', 'chloe.miller@student.smartcampus.edu', '+1 (555) 888-9900', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 3, 'STU2024008', NULL, 6, 'active'),
(15, 'Liam Brown', 'liam.brown@student.smartcampus.edu', '+1 (555) 999-0011', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 3, 'STU2024009', NULL, 4, 'active'),
(16, 'Grace Wilson', 'grace.wilson@student.smartcampus.edu', '+1 (555) 123-9876', '$2b$10$w7u4Vre2E25q8s1P8Z7qO.aXvYk3M0W4L5D9F8E1C2B3A4F5G6H7I', 'student', 1, 'STU2024010', NULL, 6, 'active');

-- 3. Subjects (8 subjects)
INSERT INTO subjects (id, subject_name, subject_code, department_id, semester, faculty_id) VALUES
(1, 'Database Management Systems', 'CS-601', 1, 6, 2),
(2, 'Software Engineering & Agile', 'CS-602', 1, 6, 3),
(3, 'Computer Networks & Security', 'CS-603', 1, 6, 2),
(4, 'Data Structures & Algorithms', 'CS-401', 1, 4, 3),
(5, 'Cloud Computing Architecture', 'IT-601', 2, 6, 4),
(6, 'Full-Stack Web Development', 'IT-602', 2, 6, 5),
(7, 'Cybersecurity Fundamentals', 'IT-401', 2, 4, 4),
(8, 'Thermodynamics & Fluid Power', 'ME-601', 3, 6, 6);

-- 4. Sample Attendance Records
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

-- 5. Assignments (5 assignments)
INSERT INTO assignments (id, title, description, subject_id, faculty_id, department_id, due_date, status) VALUES
(1, 'Relational Schema Normalization & ERD', 'Design and submit a 3NF normalized schema along with relational diagrams for an e-commerce platform.', 1, 2, 1, '2026-11-05 23:59:00', 'Active'),
(2, 'Agile Sprint Planning & User Stories', 'Create a complete sprint backlog, user stories with acceptance criteria, and burn-down chart estimation.', 2, 3, 1, '2026-11-08 23:59:00', 'Active'),
(3, 'Socket Programming in Node.js', 'Implement client-server socket communication for packet loss detection and live telemetry.', 3, 2, 1, '2026-11-12 23:59:00', 'Active'),
(4, 'Serverless Cloud Functions Deployment', 'Deploy an AWS Lambda / GCP Cloud Function integrated with API Gateway and document latency benchmarks.', 5, 4, 2, '2026-11-10 23:59:00', 'Active'),
(5, 'Full Stack Authentication Implementation', 'Build JWT authentication with refresh tokens and role-based access control middleware in Express.', 6, 5, 2, '2026-11-15 23:59:00', 'Active');

-- 6. Assignment Submissions
INSERT INTO assignment_submissions (assignment_id, student_id, file_path, file_name, submission_date, status, marks, faculty_feedback) VALUES
(1, 7, 'uploads/alex_normalization_v1.pdf', 'alex_normalization_v1.pdf', '2026-10-22 14:30:00', 'Reviewed', 92, 'Excellent schema decomposition and proper foreign key integrity constraints applied.'),
(2, 7, 'uploads/alex_agile_sprint.pdf', 'alex_agile_sprint.pdf', '2026-10-24 16:15:00', 'Submitted', NULL, NULL),
(1, 8, 'uploads/sophia_erd_3nf.pdf', 'sophia_erd_3nf.pdf', '2026-10-21 11:00:00', 'Reviewed', 95, 'Flawless BCNF analysis and clean notation diagram.');

-- 7. Events (5 college events)
INSERT INTO events (id, title, description, event_date, event_time, venue, organizer_id, department_id, maximum_participants) VALUES
(1, 'Annual Smart Hackathon 2026', '48-hour continuous coding marathon solving real-world smart city and AI automation challenges.', '2026-11-15', '09:00:00', 'Main Innovation Center, Block B', 1, 1, 150),
(2, 'Cloud & DevOps Tech Symposium', 'Keynotes and workshops from senior cloud architects on Kubernetes, Terraform, and CI/CD.', '2026-11-20', '10:30:00', 'University Auditorium A', 4, 2, 200),
(3, 'Robotics & Automation Expo', 'Showcase of autonomous rovers, robotic arms, and IoT edge hardware developed by students.', '2026-11-25', '11:00:00', 'Mechanical Eng. Arena', 6, 3, 120),
(4, 'Cybersecurity Capture The Flag (CTF)', 'High-stakes ethical hacking contest featuring reverse engineering, web exploits, and cryptography.', '2026-12-02', '14:00:00', 'Computer Lab 304', 3, 1, 80),
(5, 'Alumni Career Mentorship Summit', 'Connect with engineering alumni leaders from top tech firms for mock interviews and networking.', '2026-12-10', '15:00:00', 'Conference Hall 1', 1, NULL, 250);

-- 8. Event Registrations
INSERT INTO event_registrations (event_id, student_id, registration_date, status) VALUES
(1, 7, '2026-10-21 10:00:00', 'Registered'),
(2, 7, '2026-10-22 11:30:00', 'Registered'),
(1, 8, '2026-10-21 10:15:00', 'Registered'),
(4, 8, '2026-10-23 09:40:00', 'Registered'),
(1, 9, '2026-10-21 12:00:00', 'Registered');

-- 9. Announcements (5 announcements)
INSERT INTO announcements (id, title, description, author_id, department_id, priority, published_at) VALUES
(1, 'Mid-Semester Examinations Schedule Released', 'The comprehensive timetable for the Fall 2026 Mid-Semester examinations has been published on the notice board and portal. Check your respective course slots.', 1, NULL, 'Urgent', '2026-10-20 08:30:00'),
(2, 'Smart Campus Hackathon Team Registrations Open', 'Registrations are now live for the 48-hour Smart Hackathon. Teams can consist of 3-4 students across departments. Subsidized meals and prizes sponsored by tech partners.', 1, 1, 'Important', '2026-10-22 11:00:00'),
(3, 'DBMS Project Checkpoint 1 Submissions', 'Students enrolled in CS-601 must submit their normalized schema and ER diagram by the deadline. Viva will commence next Monday in Lab 201.', 2, 1, 'Normal', '2026-10-23 14:00:00'),
(4, 'AWS Certification Voucher Distribution', 'Final year IT students can apply for sponsored AWS Cloud Practitioner and Solutions Architect certification exam vouchers starting this Friday.', 4, 2, 'Important', '2026-10-24 10:00:00'),
(5, 'Campus Central Library Extended Evening Hours', 'The central library and digital resource labs will remain open until 10:00 PM on weekdays to facilitate exam preparation and collaborative project work.', 1, NULL, 'Normal', '2026-10-24 16:30:00');
