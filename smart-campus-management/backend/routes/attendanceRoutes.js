const express = require('express');
const router = express.Router();
const {
  getStudentsForAttendance,
  submitAttendance,
  getAttendanceHistory
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

// Faculty & Admin can manage and record attendance
router.get('/students', authorize('faculty', 'admin'), getStudentsForAttendance);
router.post('/submit', authorize('faculty', 'admin'), submitAttendance);
router.get('/history', authorize('faculty', 'admin'), getAttendanceHistory);

module.exports = router;
