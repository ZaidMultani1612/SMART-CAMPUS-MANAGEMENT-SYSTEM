const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: { type: Number, required: true, index: true },
  userName: { type: String, required: false },
  action: { type: String, required: true },
  description: { type: String, required: true },
  ipAddress: { type: String, default: '127.0.0.1' },
  createdAt: { type: Date, default: Date.now }
});

const ActivityLogModel = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);

class ActivityLogService {
  static async log({ userId, userName, action, description, ipAddress }) {
    try {
      return await ActivityLogModel.create({
        userId,
        userName,
        action,
        description,
        ipAddress: ipAddress || '127.0.0.1'
      });
    } catch (err) {
      console.warn('Logging notice:', err.message);
    }
  }

  static async findRecent(limit = 20) {
    return await ActivityLogModel.find().sort({ createdAt: -1 }).limit(limit);
  }
}

module.exports = {
  ActivityLogModel,
  ActivityLogService
};
