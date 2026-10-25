const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  getFaculty,
  addFaculty,
  updateFaculty,
  deleteFaculty,
  getActivityLogs
} = require('../controllers/adminController');
const { getReports } = require('../controllers/reportController');
const { getDepartments, createDepartment } = require('../controllers/departmentController');
const { getAllEvents, createEvent, updateEvent, deleteEvent } = require('../controllers/eventController');
const { getAllAnnouncements, createAnnouncement } = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Protect all admin endpoints with Admin role authorization
router.use(protect);
router.use(authorize('admin'));

// Dashboard & Reports
router.get('/dashboard', getDashboard);
router.get('/reports', getReports);
router.get('/logs', getActivityLogs);

// Student Management
router.get('/students', getStudents);
router.post('/students', addStudent);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);

// Faculty Management
router.get('/faculty', getFaculty);
router.post('/faculty', addFaculty);
router.put('/faculty/:id', updateFaculty);
router.delete('/faculty/:id', deleteFaculty);

// Department Management shortcuts
router.get('/departments', getDepartments);
router.post('/departments', createDepartment);

// Event Management shortcuts
router.get('/events', getAllEvents);
router.post('/events', createEvent);
router.put('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);

// Announcement Management shortcuts
router.get('/announcements', getAllAnnouncements);
router.post('/announcements', createAnnouncement);

module.exports = router;
