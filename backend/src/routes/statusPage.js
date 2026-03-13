const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { User, MonitoredSite, UptimeLog, Incident, IncidentUpdate, MaintenanceWindow } = require('../models');
const { optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

// Public status page - by user slug
router.get('/:slug', asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const user = await User.findOne({
    where: { statusPageSlug: slug, isActive: true }
  });

  if (!user) {
    return res.status(404).json({ error: 'Status page not found' });
  }

  // Get public sites
  const sites = await MonitoredSite.findAll({
    where: { userId: user.id, isPublic: true },
    attributes: ['id', 'name', 'url', 'status', 'uptimePercentage', 'lastChecked']
  });

  // Get active incidents
  const incidents = await Incident.findAll({
    where: {
      userId: user.id,
      status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
    },
    include: [
      { model: IncidentUpdate, as: 'updates', order: [['createdAt', 'DESC']], limit: 1 }
    ],
    order: [['createdAt', 'DESC']]
  });

  // Get upcoming maintenance
  const now = new Date();
  const maintenance = await MaintenanceWindow.findAll({
    where: {
      userId: user.id,
      isActive: true,
      startTime: { [Op.gte]: now }
    },
    include: [{ model: MonitoredSite, as: 'site', attributes: ['id', 'name'] }],
    order: [['startTime', 'ASC']],
    limit: 5
  });

  // Calculate overall status
  const allSitesUp = sites.every(s => s.status === 'up');
  const hasActiveIncidents = incidents.length > 0;
  const overallStatus = !allSitesUp || hasActiveIncidents ? 'degraded' : 'operational';

  res.json({
    status: overallStatus,
    user: {
      name: user.company || user.name,
      slug: user.statusPageSlug,
      brandColor: user.brandColor,
      customLogo: user.customLogo
    },
    sites,
    incidents,
    maintenance,
    timestamp: new Date().toISOString()
  });
}));

// Get site-specific status
router.get('/:slug/:siteId', asyncHandler(async (req, res) => {
  const { slug, siteId } = req.params;

  const user = await User.findOne({
    where: { statusPageSlug: slug, isActive: true }
  });

  if (!user) {
    return res.status(404).json({ error: 'Status page not found' });
  }

  const site = await MonitoredSite.findOne({
    where: { id: siteId, userId: user.id, isPublic: true }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  // Get recent incidents
  const incidents = await Incident.findAll({
    where: { siteId: site.id },
    include: [{ model: IncidentUpdate, as: 'updates' }],
    order: [['createdAt', 'DESC']],
    limit: 10
  });

  // Get uptime stats
  const logs = await UptimeLog.findAll({
    where: { siteId: site.id },
    order: [['checkedAt', 'DESC']],
    limit: 1000
  });

  const uptime24h = logs.slice(0, 1440).filter(l => l.status === 'up').length;
  const uptimePercentage = uptime24h / Math.min(logs.length, 1440) * 100;

  res.json({
    site: {
      ...site.toJSON(),
      incidents,
      uptimePercentage: parseFloat(uptimePercentage.toFixed(2))
    }
  });
}));

module.exports = router;

