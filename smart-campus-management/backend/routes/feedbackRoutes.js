const express = require('express');
const router = express.Router();
const {
  submitFeedback,
  getMyFeedback,
  getAllFeedback
} = require('../controllers/feedbackController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.post('/', authorize('student'), submitFeedback);
router.get('/my', authorize('student'), getMyFeedback);
router.get('/all', authorize('admin'), getAllFeedback);

module.exports = router;
