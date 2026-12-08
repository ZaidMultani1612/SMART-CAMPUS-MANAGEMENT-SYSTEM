const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    index: true
  },
  userName: {
    type: String,
    required: false
  },
  action: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const ActivityLogModel = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);

class ActivityLogService {
  static async log({ userId, userName, action, description, ipAddress }) {
    try {
      if (mongoose.connection.readyState === 1) {
        return await ActivityLogModel.create({
          userId: userId ? String(userId) : 'system',
          userName,
          action,
          description,
          ipAddress: ipAddress || '127.0.0.1'
        });
      }
    } catch (err) {
      console.warn('Logging notice:', err.message);
    }
  }

  static async findRecent(limit = 20) {
    if (mongoose.connection.readyState === 1) {
      return await ActivityLogModel.find().sort({ createdAt: -1 }).limit(limit);
    }
    return [];
  }
}

module.exports = {
  ActivityLogModel,
  ActivityLogService
};
