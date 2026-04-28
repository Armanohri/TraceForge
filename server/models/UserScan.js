// models/UserScan.js — v2: includes deviceInfo from browser fingerprint
const mongoose = require('mongoose');

const UserScanSchema = new mongoose.Schema({
  totalExposureScore: { type: Number, required: true, min: 0, max: 100 },
  appList: [{
    name:        String,
    icon:        String,
    permissions: [String],
    riskLevel:   String,
    reason:      String,
    source:      String, // 'known-db' | 'client-reported' | 'demo'
  }],
  breakdown: {
    cameraRisk:   { type: Number, default: 0 },
    locationRisk: { type: Number, default: 0 },
    micRisk:      { type: Number, default: 0 },
    contactsRisk: { type: Number, default: 0 },
  },
  // Real browser/device info collected during scan
  deviceInfo: {
    platform:  String, // e.g. "MacIntel"
    browser:   String, // e.g. "Chrome 124"
    os:        String, // e.g. "macOS"
    language:  String,
    screenRes:  String, // e.g. "1920x1080"
    timezone:  String,
    online:    Boolean,
    cookiesEnabled: Boolean,
    doNotTrack: String,
    hardwareConcurrency: Number,
  },
}, { timestamps: true });

module.exports = mongoose.model('UserScan', UserScanSchema);
