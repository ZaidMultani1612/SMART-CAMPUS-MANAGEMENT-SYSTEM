const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: null },
  event_date: { type: String, required: true },
  event_time: { type: String, required: true },
  venue: { type: String, required: true, trim: true },
  organizer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  maximum_participants: { type: Number, default: 100 },
  created_at: { type: Date, default: Date.now }
});

eventSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  }
});

const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);

module.exports = Event;
