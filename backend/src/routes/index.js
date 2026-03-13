const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth');
const siteRoutes = require('./sites');
const incidentRoutes = require('./incidents');
const teamRoutes = require('./teams');
const notificationRoutes = require('./notifications');
const webhookRoutes = require('./webhooks');
const apiKeyRoutes = require('./apiKeys');
const planRoutes = require('./plans');
const statusPageRoutes = require('./statusPage');
const statusSettingsRoutes = require('./statusSettings');
const statsRoutes = require('./stats');

// Public routes
router.use('/auth', authRoutes);
router.use('/plans', planRoutes);
router.use('/status', statusPageRoutes);
router.use('/public/status', statusPageRoutes);

// Protected routes
router.use('/sites', siteRoutes);
router.use('/incidents', incidentRoutes);
router.use('/teams', teamRoutes);
router.use('/notifications', notificationRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/stats', statsRoutes);
router.use('/status-page', statusSettingsRoutes);

// API health check
router.get('/ping', (req, res) => {
  res.json({ message: 'pong', timestamp: new Date().toISOString() });
});

module.exports = router;

