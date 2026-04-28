// models/App.js — Schema for an individual app and its permissions
const mongoose = require('mongoose');

const AppSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  icon: {
    type: String,
    default: '📱',
  },
  // Allowed permission keys: camera, location, mic, contacts
  permissions: {
    type: [String],
    enum: ['camera', 'location', 'mic', 'contacts'],
    default: [],
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low',
  },
  reason: {
    type: String,
    default: '',
  },
}, { timestamps: true });

module.exports = mongoose.model('App', AppSchema);
