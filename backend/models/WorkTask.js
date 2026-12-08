const mongoose = require('mongoose');

const taskKinds = ['watering', 'pruning', 'fertilizing', 'maintenance', 'packing', 'counting', 'garden_visit', 'treatment', 'stock_issue'];

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  details: { type: String, trim: true, maxlength: 1000, default: '' },
  kind: { type: String, enum: taskKinds, required: true },
  day: { type: String, required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  consultation: Boolean,
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'GardenProject' },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'MaliBooking' },
  status: { type: String, enum: ['assigned', 'started', 'completed', 'cancelled', 'reported'], default: 'assigned' },
  evidence: { type: Buffer, select: false },
  hasPhoto: { type: Boolean, default: false },
  completionNote: { type: String, trim: true, maxlength: 1000, default: '' },
  history: [{
    _id: false,
    actor: { type: mongoose.Schema.Types.ObjectId, required: true },
    actorRole: { type: String, enum: ['owner', 'manager', 'staff'], required: true },
    status: { type: String, required: true },
    time: { type: Date, required: true },
  }],
}, { timestamps: true });

schema.index({ assignedTo: 1, day: 1, status: 1 });
schema.index({ day: -1, createdAt: -1 });
module.exports = { WorkTask: mongoose.model('WorkTask', schema), taskKinds };
