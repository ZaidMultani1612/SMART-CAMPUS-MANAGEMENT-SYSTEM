const { FeedbackService } = require('../models/Feedback');
const { ActivityLogService } = require('../models/ActivityLog');

/**
 * @desc    Submit student feedback (MongoDB)
 * @route   POST /api/feedback
 * @access  Private (Student)
 */
const submitFeedback = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { category, subject, description, rating } = req.body;

    if (!category || !subject || !description || !rating) {
      return res.status(400).json({
        success: false,
        message: 'All fields (category, subject, description, rating 1-5) are required.'
      });
    }

    const doc = await FeedbackService.create({
      studentId,
      studentName: req.user.full_name,
      category,
      subject: subject.trim(),
      description: description.trim(),
      rating: Number(rating)
    });

    await ActivityLogService.log({
      userId: studentId,
      userName: req.user.full_name,
      action: 'FEEDBACK_SUBMISSION',
      description: `Submitted feedback regarding ${category}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully.',
      feedback: doc
    });
  } catch (error) {
    console.error('submitFeedback error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get user's own feedback (Student)
 * @route   GET /api/feedback/my
 * @access  Private (Student)
 */
const getMyFeedback = async (req, res) => {
  try {
    const list = await FeedbackService.findByStudentId(req.user.id);
    return res.status(200).json({
      success: true,
      feedback: list
    });
  } catch (error) {
    console.error('getMyFeedback error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all feedback across college (Admin)
 * @route   GET /api/feedback/all
 * @access  Private (Admin)
 */
const getAllFeedback = async (req, res) => {
  try {
    const list = await FeedbackService.findAll();
    return res.status(200).json({
      success: true,
      feedback: list
    });
  } catch (error) {
    console.error('getAllFeedback error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  submitFeedback,
  getMyFeedback,
  getAllFeedback
};
