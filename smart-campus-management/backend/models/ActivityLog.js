const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: Number,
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

const memoryLogs = [
  {
    _id: 'log-1',
    userId: 1,
    userName: 'System Administrator',
    action: 'SYSTEM_BOOT',
    description: 'Smart Campus core services initialized.',
    createdAt: new Date()
  }
];

let ActivityLogModel;
try {
  ActivityLogModel = mongoose.model('ActivityLog', activityLogSchema);
} catch (e) {
  ActivityLogModel = mongoose.models.ActivityLog;
}

class ActivityLogService {
  static async log({ userId, userName, action, description, ipAddress }) {
    try {
      if (mongoose.connection.readyState === 1) {
        return await ActivityLogModel.create({ userId, userName, action, description, ipAddress });
      } else {
        const doc = {
          _id: 'mem_log_' + Date.now(),
          userId,
          userName: userName || 'User #' + userId,
          action,
          description,
          ipAddress: ipAddress || '127.0.0.1',
          createdAt: new Date()
        };
        memoryLogs.unshift(doc);
        if (memoryLogs.length > 200) memoryLogs.pop();
        return doc;
      }
    } catch (err) {
      console.warn('Logging notice:', err.message);
    }
  }

  static async findRecent(limit = 20) {
    if (mongoose.connection.readyState === 1) {
      return await ActivityLogModel.find().sort({ createdAt: -1 }).limit(limit);
    } else {
      return memoryLogs.slice(0, limit);
    }
  }
}

module.exports = {
  ActivityLogModel,
  ActivityLogService
};
