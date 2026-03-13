const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { User, MonitoredSite, UptimeLog, Incident, Plan } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

// Get dashboard stats
router.get('/dashboard', authenticate, asyncHandler(async (req, res) => {
  const userId = req.userId;

  // Get total sites
  const totalSites = await MonitoredSite.count({ where: { userId } });

  // Get sites by status
  const sitesUp = await MonitoredSite.count({ 
    where: { userId, status: 'up' } 
  });
  const sitesDown = await MonitoredSite.count({ 
    where: { userId, status: 'down' } 
  });
  const sitesPaused = await MonitoredSite.count({ 
    where: { userId, isPaused: true } 
  });

  // Get average uptime
  const sites = await MonitoredSite.findAll({ 
    where: { userId },
    attributes: ['uptimePercentage']
  });
  const avgUptime = sites.length > 0
    ? sites.reduce((sum, s) => sum + (s.uptimePercentage || 0), 0) / sites.length
    : 100;

  // Get average response time
  const sitesWithResponseTime = await MonitoredSite.findAll({ 
    where: { userId },
    attributes: ['avgResponseTime']
  });
  const avgResponseTime = sitesWithResponseTime.length > 0
    ? sitesWithResponseTime.reduce((sum, s) => sum + (s.avgResponseTime || 0), 0) / sitesWithResponseTime.length
    : 0;

  // Get recent incidents
  const recentIncidents = await Incident.findAll({
    where: { userId },
    include: [{ model: MonitoredSite, as: 'site', attributes: ['id', 'name', 'url'] }],
    order: [['createdAt', 'DESC']],
    limit: 5
  });

  // Get user plan
  const user = await User.findByPk(userId, {
    include: [{ model: Plan, as: 'plan' }]
  });

  res.json({
    stats: {
      totalSites,
      sitesUp,
      sitesDown,
      sitesPaused,
      avgUptime: parseFloat(avgUptime.toFixed(2)),
      avgResponseTime: Math.round(avgResponseTime),
      recentIncidents
    },
    plan: user.plan
  });
}));

// Get overall stats
router.get('/overview', authenticate, asyncHandler(async (req, res) => {
  const userId = req.userId;

  // Sites count
  const totalSites = await MonitoredSite.count({ where: { userId } });
  const activeSites = await MonitoredSite.count({ where: { userId, isPaused: false } });
  const pausedSites = await MonitoredSite.count({ where: { userId, isPaused: true } });

  // Incidents
  const totalIncidents = await Incident.count({ where: { userId } });
  const activeIncidents = await Incident.count({ 
    where: { 
      userId,
      status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
    } 
  });
  const resolvedIncidents = await Incident.count({ 
    where: { userId, status: 'resolved' } 
  });

  // Uptime stats
  const sites = await MonitoredSite.findAll({ 
    where: { userId },
    attributes: ['uptimePercentage', 'avgResponseTime', 'totalChecks', 'successfulChecks']
  });

  const totalChecks = sites.reduce((sum, s) => sum + (s.totalChecks || 0), 0);
  const successfulChecks = sites.reduce((sum, s) => sum + (s.successfulChecks || 0), 0);
  const overallUptime = totalChecks > 0 
    ? (successfulChecks / totalChecks) * 100 
    : 100;

  res.json({
    sites: {
      total: totalSites,
      active: activeSites,
      paused: pausedSites
    },
    incidents: {
      total: totalIncidents,
      active: activeIncidents,
      resolved: resolvedIncidents
    },
    uptime: {
      percentage: parseFloat(overallUptime.toFixed(2)),
      totalChecks,
      successfulChecks
    }
  });
}));

// Get uptime history
router.get('/history', authenticate, asyncHandler(async (req, res) => {
  const { siteId, period = '24h' } = req.query;

  if (!siteId) {
    return res.status(400).json({ error: 'Site ID is required' });
  }

  // Verify ownership
  const site = await MonitoredSite.findOne({
    where: { id: siteId, userId: req.userId }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  // Calculate time range
  let from;
  const now = new Date();
  switch (period) {
    case '24h':
      from = new Date(now - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      from = new Date(now - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      from = new Date(now - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      from = new Date(now - 90 * 24 * 60 * 60 * 1000);
      break;
    default:
      from = new Date(now - 24 * 60 * 60 * 1000);
  }

  const logs = await UptimeLog.findAll({
    where: {
      siteId,
      checkedAt: { [Op.gte]: from }
    },
    order: [['checkedAt', 'ASC']]
  });

  // Group by interval
  const intervalMs = period === '24h' ? 60 * 60 * 1000 : // 1 hour for 24h
                    period === '7d' ? 6 * 60 * 60 * 1000 : // 6 hours for 7d
                    24 * 60 * 60 * 1000; // 1 day for longer

  const grouped = {};
  logs.forEach(log => {
    const interval = Math.floor(new Date(log.checkedAt).getTime() / intervalMs) * intervalMs;
    if (!grouped[interval]) {
      grouped[interval] = { up: 0, down: 0, total: 0, responseTimes: [] };
    }
    grouped[interval].total++;
    if (log.status === 'up') grouped[interval].up++;
    else grouped[interval].down++;
    if (log.responseTime) grouped[interval].responseTimes.push(log.responseTime);
  });

  const history = Object.entries(grouped).map(([timestamp, data]) => ({
    timestamp: new Date(parseInt(timestamp)).toISOString(),
    uptime: data.total > 0 ? (data.up / data.total) * 100 : 0,
    avgResponseTime: data.responseTimes.length > 0 
      ? data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length 
      : 0,
    checks: data.total
  }));

  res.json({
    site: { id: site.id, name: site.name },
    period,
    history
  });
}));

module.exports = router;

