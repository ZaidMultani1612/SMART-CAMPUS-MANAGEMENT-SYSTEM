const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  getDashboard,
  getAttendance,
  getAssignments,
  getEvents,
  registerForEvent,
  cancelEventRegistration,
  getAnnouncements,
  submitFeedback,
  getMyFeedback
} = require('../controllers/studentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Protect all student routes and restrict to 'student' role
router.use(protect);
router.use(authorize('student'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/attendance', getAttendance);
router.get('/assignments', getAssignments);
router.get('/events', getEvents);
router.post('/events/:eventId/register', registerForEvent);
router.post('/events/:eventId/cancel', cancelEventRegistration);
router.get('/announcements', getAnnouncements);
router.get('/feedback', getMyFeedback);
router.post('/feedback', submitFeedback);

module.exports = router;
