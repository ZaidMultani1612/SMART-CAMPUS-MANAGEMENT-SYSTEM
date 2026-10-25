const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  studentId: {
    type: Number,
    required: true,
    index: true
  },
  studentName: {
    type: String,
    required: false
  },
  category: {
    type: String,
    enum: ['Faculty', 'College events', 'Campus facilities', 'General college activities'],
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Fallback in-memory storage if MongoDB server is offline
const memoryStore = [
  {
    _id: 'fb-seed-1',
    studentId: 7,
    studentName: 'Alex Johnson',
    category: 'Campus facilities',
    subject: 'High-speed Wi-Fi in Study Hall B',
    description: 'The coverage in the north corner drops during peak hours. Requesting an additional access point.',
    rating: 4,
    createdAt: new Date('2026-10-23T14:20:00Z')
  },
  {
    _id: 'fb-seed-2',
    studentId: 8,
    studentName: 'Sophia Chen',
    category: 'Faculty',
    subject: 'Interactive lab sessions for DBMS',
    description: 'The hands-on query optimization sessions helped immensely in understanding execution plans.',
    rating: 5,
    createdAt: new Date('2026-10-24T09:15:00Z')
  }
];

let FeedbackModel;
try {
  FeedbackModel = mongoose.model('Feedback', feedbackSchema);
} catch (e) {
  FeedbackModel = mongoose.models.Feedback;
}

// Wrapper that handles both MongoDB and in-memory fallback
class FeedbackService {
  static async create(data) {
    if (mongoose.connection.readyState === 1) {
      return await FeedbackModel.create(data);
    } else {
      const doc = {
        _id: 'mem_' + Date.now() + Math.random().toString(36).substring(2, 6),
        ...data,
        createdAt: new Date()
      };
      memoryStore.unshift(doc);
      return doc;
    }
  }

  static async findByStudentId(studentId) {
    if (mongoose.connection.readyState === 1) {
      return await FeedbackModel.find({ studentId: Number(studentId) }).sort({ createdAt: -1 });
    } else {
      return memoryStore.filter(f => Number(f.studentId) === Number(studentId));
    }
  }

  static async findAll() {
    if (mongoose.connection.readyState === 1) {
      return await FeedbackModel.find().sort({ createdAt: -1 });
    } else {
      return [...memoryStore];
    }
  }
}

module.exports = {
  FeedbackModel,
  FeedbackService
};
