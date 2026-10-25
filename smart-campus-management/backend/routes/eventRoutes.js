const express = require('express');
const router = express.Router();
const {
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public or student viewing
router.get('/', getAllEvents);

// Authenticated management
router.use(protect);
router.post('/', authorize('admin', 'faculty'), createEvent);
router.put('/:id', authorize('admin', 'faculty'), updateEvent);
router.delete('/:id', authorize('admin', 'faculty'), deleteEvent);
router.get('/:id/registrations', authorize('admin', 'faculty'), getEventRegistrations);

module.exports = router;
