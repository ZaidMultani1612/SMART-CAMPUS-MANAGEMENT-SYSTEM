const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: Number,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['info', 'assignment', 'attendance', 'event', 'announcement'],
    default: 'info'
  },
  read: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const memoryNotifications = [
  {
    _id: 'notif-1',
    userId: 7,
    title: 'Assignment Due Reminder',
    message: 'Relational Schema Normalization & ERD is due on Nov 5th.',
    type: 'assignment',
    read: false,
    createdAt: new Date()
  },
  {
    _id: 'notif-2',
    userId: 7,
    title: 'Hackathon Registration Confirmed',
    message: 'Your registration for Annual Smart Hackathon 2026 is confirmed.',
    type: 'event',
    read: true,
    createdAt: new Date(Date.now() - 86400000)
  }
];

let NotificationModel;
try {
  NotificationModel = mongoose.model('Notification', notificationSchema);
} catch (e) {
  NotificationModel = mongoose.models.Notification;
}

class NotificationService {
  static async create(data) {
    if (mongoose.connection.readyState === 1) {
      return await NotificationModel.create(data);
    } else {
      const doc = {
        _id: 'mem_' + Date.now() + Math.random().toString(36).substring(2, 6),
        ...data,
        read: false,
        createdAt: new Date()
      };
      memoryNotifications.unshift(doc);
      return doc;
    }
  }

  static async findByUserId(userId) {
    if (mongoose.connection.readyState === 1) {
      return await NotificationModel.find({ userId: Number(userId) }).sort({ createdAt: -1 });
    } else {
      return memoryNotifications.filter(n => Number(n.userId) === Number(userId));
    }
  }

  static async markAsRead(id, userId) {
    if (mongoose.connection.readyState === 1) {
      return await NotificationModel.updateOne({ _id: id, userId: Number(userId) }, { read: true });
    } else {
      const target = memoryNotifications.find(n => n._id === id && Number(n.userId) === Number(userId));
      if (target) target.read = true;
      return { modifiedCount: target ? 1 : 0 };
    }
  }
}

module.exports = {
  NotificationModel,
  NotificationService
};
