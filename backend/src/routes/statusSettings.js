const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

// Get status page settings
router.get('/settings', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: ['id', 'name', 'company', 'statusPageSlug', 'statusPageCustomDomain', 'brandColor', 'customLogo', 'isWhiteLabel']
  });

  res.json({ settings: user });
}));

// Update status page settings
router.put('/settings', authenticate, asyncHandler(async (req, res) => {
  const { statusPageSlug, statusPageCustomDomain, brandColor, customLogo } = req.body;

  const user = await User.findByPk(req.user.id);

  if (statusPageSlug) {
    // Check if slug is already taken
    const existing = await User.findOne({
      where: { statusPageSlug, id: { [require('sequelize').Op.ne]: user.id } }
    });
    if (existing) {
      return res.status(400).json({ error: 'This status page URL is already taken' });
    }
    user.statusPageSlug = statusPageSlug;
  }

  if (statusPageCustomDomain !== undefined) {
    user.statusPageCustomDomain = statusPageCustomDomain;
  }

  if (brandColor) {
    user.brandColor = brandColor;
  }

  if (customLogo !== undefined) {
    user.customLogo = customLogo;
  }

  await user.save();

  res.json({ message: 'Settings updated successfully', settings: user });
}));

// Get public status page data (no auth required)
router.get('/public/:slug', asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const user = await User.findOne({
    where: { statusPageSlug: slug, isActive: true }
  });

  if (!user) {
    return res.status(404).json({ error: 'Status page not found' });
  }

  // Get all public sites for this user
  const { MonitoredSite, Incident, MaintenanceWindow } = require('../models');
  const { Op } = require('sequelize');

  const sites = await MonitoredSite.findAll({
    where: { userId: user.id, isPublic: true },
    attributes: ['id', 'name', 'url', 'status', 'uptimePercentage', 'avgResponseTime', 'lastChecked']
  });

  // Get active incidents
  const incidents = await Incident.findAll({
    where: {
      userId: user.id,
      status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
    },
    order: [['createdAt', 'DESC']],
    limit: 10
  });

  // Get upcoming maintenance
  const now = new Date();
  const maintenance = await MaintenanceWindow.findAll({
    where: {
      userId: user.id,
      isActive: true,
      endTime: { [Op.gte]: now }
    },
    order: [['startTime', 'ASC']],
    limit: 5
  });

  // Calculate overall status
  const hasDown = sites.some(s => s.status === 'down');
  const hasActiveIncidents = incidents.length > 0;

  let overallStatus = 'operational';
  if (hasDown) overallStatus = 'down';
  else if (hasActiveIncidents) overallStatus = 'degraded';

  res.json({
    company: user.company || user.name,
    slug: user.statusPageSlug,
    brandColor: user.brandColor,
    customLogo: user.customLogo,
    status: overallStatus,
    sites,
    incidents,
    maintenance,
    timestamp: new Date().toISOString()
  });
}));

module.exports = router;

