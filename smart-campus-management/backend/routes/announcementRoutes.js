const express = require('express');
const router = express.Router();
const {
  getAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
} = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', getAllAnnouncements);

router.use(protect);
router.post('/', authorize('admin', 'faculty'), createAnnouncement);
router.put('/:id', authorize('admin', 'faculty'), updateAnnouncement);
router.delete('/:id', authorize('admin', 'faculty'), deleteAnnouncement);

module.exports = router;
