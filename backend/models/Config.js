const mongoose = require('mongoose');

const configSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  classConfig: {
    academicYear: String,
    configurations: [{
      department: String,
      year: Number,
      sections: Number,
      rooms: [String]
    }]
  },
  teachers: [{
    name: String,
    subject: String,
    department: String,
    year: Number,
    sections: [String]
  }],
  scheduleConfig: {
    workingDays: [String],
    startTime: String,
    endTime: String,
    periodDuration: Number,
    breaks: [{
      name: String,
      startTime: String,
      duration: Number
    }]
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Config', configSchema);
