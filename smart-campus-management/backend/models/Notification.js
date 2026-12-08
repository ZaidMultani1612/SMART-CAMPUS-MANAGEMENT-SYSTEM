const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['info', 'assignment', 'attendance', 'event', 'announcement'],
    default: 'info'
  },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const NotificationModel = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

class NotificationService {
  static async create(data) {
    return await NotificationModel.create(data);
  }

  static async findByUserId(userId) {
    return await NotificationModel.find({ userId: String(userId) }).sort({ createdAt: -1 });
  }

  static async markAsRead(id, userId) {
    return await NotificationModel.updateOne({ _id: id, userId: String(userId) }, { read: true });
  }
}

module.exports = {
  NotificationModel,
  NotificationService
};
