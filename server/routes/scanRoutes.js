// routes/scanRoutes.js — v2
const express = require('express');
const router  = express.Router();
const {
  scanApps, lookupApp, getDemo, getScanHistory, clearHistory
} = require('../controllers/scanController');

router.post('/scan',       scanApps);       // Submit real/custom scan
router.post('/lookup',     lookupApp);      // Look up single app by name
router.get('/demo',        getDemo);        // Pre-loaded demo scan
router.get('/history',     getScanHistory); // All saved scans
router.delete('/history',  clearHistory);   // Clear history (demo reset)

module.exports = router;
