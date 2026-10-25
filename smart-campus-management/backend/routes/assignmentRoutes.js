const express = require('express');
const router = express.Router();
const {
  upload,
  createAssignment,
  getFacultyAssignments,
  getAssignmentSubmissions,
  submitAssignment,
  reviewSubmission
} = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

// Faculty operations
router.post('/', authorize('faculty', 'admin'), createAssignment);
router.get('/faculty', authorize('faculty', 'admin'), getFacultyAssignments);
router.get('/:id/submissions', authorize('faculty', 'admin'), getAssignmentSubmissions);
router.put('/submissions/:submissionId/review', authorize('faculty', 'admin'), reviewSubmission);

// Student operations (with file upload support)
router.post('/:id/submit', authorize('student'), upload.single('file'), submitAssignment);

module.exports = router;
