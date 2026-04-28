// TraceForge Backend — Enhanced Entry Point v2
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const scanRoutes = require('./routes/scanRoutes');

const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/traceforge';

// Middleware
app.use(cors({ origin: ['http://localhost:3001', 'http://127.0.0.1:3000'] }));
app.use(express.json({ limit: '2mb' }));

// Routes
app.use('/api', scanRoutes);

// Health — shows DB status for judges
app.get('/', (req, res) => {
  res.json({
    app: 'TraceForge API',
    version: '2.0.0',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Connect to MongoDB then start
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected →', MONGO_URI);
    app.listen(PORT, () =>
      console.log(`🚀 TraceForge API → http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.warn('⚠️  MongoDB not available:', err.message);
    console.warn('   Running in no-DB mode — scans won\'t be persisted');
    app.listen(PORT, () =>
      console.log(`🚀 TraceForge API → http://localhost:${PORT} [no DB]`)
    );
  });
