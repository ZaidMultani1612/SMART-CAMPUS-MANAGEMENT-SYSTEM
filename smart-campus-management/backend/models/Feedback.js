const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
  studentName: { type: String, required: false },
  category: {
    type: String,
    enum: ['Faculty', 'College events', 'Campus facilities', 'General college activities'],
    required: true
  },
  subject: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  createdAt: { type: Date, default: Date.now }
});

const FeedbackModel = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);

class FeedbackService {
  static async create(data) {
    return await FeedbackModel.create(data);
  }

  static async findByStudentId(studentId) {
    return await FeedbackModel.find({ studentId: String(studentId) }).sort({ createdAt: -1 });
  }

  static async findAll() {
    return await FeedbackModel.find().sort({ createdAt: -1 });
  }
}

module.exports = {
  FeedbackModel,
  FeedbackService
};
