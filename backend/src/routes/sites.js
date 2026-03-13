const express = require('express');
const router = express.Router();
const isDevelopment = process.env.NODE_ENV === 'development';
const { Op } = require('sequelize');
const { body, query, array, validationResult } = require('express-validator');
const { MonitoredSite, UptimeLog, User, Plan, TeamMember } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

/**
 * @swagger
 * tags:
 *  name: Sites
 *  description: Manage monitored websites
 */

/**
 * Get user's plan limits
 */
const getPlanLimits = async (userId) => {
  console.log("=== DEV OVERRIDE DEBUG (getPlanLimits) ===");
  console.log("NODE_ENV:", process.env.NODE_ENV);
  console.log("isDevelopment:", isDevelopment);
  
  const user = await User.findByPk(userId, {
    include: [{ model: Plan, as: 'plan' }]
  });

  const plan = user.plan || await Plan.findOne({ where: { slug: 'free' } });

  console.log("Plan found:", plan ? plan.slug : 'none', "maxWebsites:", plan ? plan.maxWebsites : 'N/A');
  console.log("=== END getPlanLimits ===");

  return {
    maxWebsites: isDevelopment ? 100 : (plan ? plan.maxWebsites : 3),
    checkIntervalSeconds: plan.checkInterval,
    canPublicStatusPage: plan.publicStatusPage,
    canWhiteLabel: plan.whiteLabel,
    canCustomDomain: plan.customDomain,
    canApiAccess: plan.apiAccess,
    canSmsNotifications: plan.smsNotifications,
    canSlackNotifications: plan.slackNotifications,
    canTelegramNotifications: plan.telegramNotifications
  };
};

/**
 * @swagger
 * /api/sites:
 *   get:
 *     summary: Get all monitored sites
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [up, down]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of sites
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sites:
 *                   type: array
 *                 pagination:
 *                   type: object
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, search } = req.query;
  const offset = (page - 1) * limit;

  const where = { userId: req.userId };

  if (status) {
    where.lastStatus = status;
  }

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { url: { [Op.iLike]: `%${search}%` } }
    ];
  }

  const { count, rows: sites } = await MonitoredSite.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit),
    offset: parseInt(offset)
  });

  res.json({
    sites,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit)
    }
  });
}));

/**
 * @swagger
 * /api/sites/{id}:
 *   get:
 *     summary: Get single monitored site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Site details
 *       404:
 *         description: Site not found
 */
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const site = await MonitoredSite.findOne({
    where: { id: req.params.id, userId: req.userId },
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'email'] }
    ]
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  res.json({ site });
}));

/**
 * @swagger
 * /api/sites:
 *   post:
 *     summary: Create new monitored site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - url
 *             properties:
 *               name:
 *                 type: string
 *               url:
 *                 type: string
 *               checkIntervalSeconds:
 *                 type: integer
 *                 minimum: 15
 *               expectedStatus:
 *                 type: integer
 *               timeout:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Site created
 *       403:
 *         description: Plan limits reached or permissions denied
 */
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('url').isURL().withMessage('Valid URL is required'),
  body('checkIntervalSeconds').optional().isInt({ min: 15 }).withMessage('Check interval must be at least 15 seconds'),
  body('expectedStatus').optional().isInt({ min: 100, max: 599 }),
  body('timeout').optional().isInt({ min: 1000, max: 60000 }),
  body('isPublic').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const limits = await getPlanLimits(req.userId);
  const siteCount = await MonitoredSite.count({ where: { userId: req.userId } });
  
  console.log("=== POST /api/sites DEBUG ===");
  console.log("DEV PLAN LIMIT:", limits.maxWebsites, "CURRENT COUNT:", siteCount);
  console.log("=============================");

  if (siteCount >= limits.maxWebsites) {
    return res.status(403).json({ 
      error: `Maximum number of sites (${limits.maxWebsites}) reached. Upgrade your plan.`
    });
  }

  const {
    name,
    url,
    method = 'GET',
    expectedStatus = 200,
    timeout = 10000,
    checkIntervalSeconds,
    isPublic = false,
    emailNotification = true,
    telegramNotification = false,
    slackNotification = false,
    smsNotification = false
  } = req.body;

  if (telegramNotification && !limits.canTelegramNotifications) {
    return res.status(403).json({ error: 'Telegram notifications not available in your plan' });
  }
  if (slackNotification && !limits.canSlackNotifications) {
    return res.status(403).json({ error: 'Slack notifications not available in your plan' });
  }
  if (smsNotification && !limits.canSmsNotifications) {
    return res.status(403).json({ error: 'SMS notifications not available in your plan' });
  }
  if (isPublic && !limits.canPublicStatusPage) {
    return res.status(403).json({ error: 'Public status page not available in your plan' });
  }

  const site = await MonitoredSite.create({
    userId: req.userId,
    name,
    url,
    method,
    expectedStatus,
    timeout,
    checkInterval: checkIntervalSeconds || limits.checkIntervalSeconds,
    isPublic,
    emailNotification,
    telegramNotification,
    slackNotification,
    smsNotification,
    isPaused: false
  });

  res.status(201).json({
    message: 'Site added successfully',
    site
  });
}));

/**
 * @swagger
 * /api/sites/bulk:
 *   post:
 *     summary: Create multiple monitored sites in bulk
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               type: object
 *               required:
 *                 - name
 *                 - url
 *               properties:
 *                 name:
 *                   type: string
 *                 url:
 *                   type: string
 *                 checkIntervalSeconds:
 *                   type: integer
 *                   minimum: 15
 *                 expectedStatus:
 *                   type: integer
 *                 timeout:
 *                   type: integer
 *     responses:
 *       201:
 *         description: Bulk sites created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 created:
 *                   type: array
 *                 failed:
 *                   type: array
 *       403:
 *         description: Plan limits reached
 */
router.post('/bulk', authenticate, [
  body().isArray({ min: 1, max: 100 }).withMessage('Sites array required, max 100'),
  body('*').isObject().withMessage('Each site must be an object'),
  body('*.name').trim().notEmpty().withMessage('Name is required for each site'),
  body('*.url').isURL().withMessage('Valid URL required for each site'),
  body('*.checkIntervalSeconds').optional().isInt({ min: 15 }).withMessage('Check interval min 15s'),
], asyncHandler(async (req, res) => {
  const limits = await getPlanLimits(req.userId);
  const sitesArray = req.body;
  
  const currentSiteCount = await MonitoredSite.count({ where: { userId: req.userId } });
  const availableSlots = limits.maxWebsites - currentSiteCount;
  
  console.log("=== POST /api/sites/bulk DEBUG ===");
  console.log("DEV PLAN LIMIT:", limits.maxWebsites, "CURRENT COUNT:", currentSiteCount, "AVAILABLE SLOTS:", availableSlots);
  console.log("===================================");
  
  if (sitesArray.length > availableSlots) {
    return res.status(403).json({ 
      error: `Only ${availableSlots} slots available. Plan limit: ${limits.maxWebsites}` 
    });
  }

  const created = [];
  const failed = [];
  
  const transaction = await MonitoredSite.sequelize.transaction();
  
  try {
    for (const siteData of sitesArray) {
      try {
        const validationErrors = validationResult({ body: siteData });
        if (!validationErrors.isEmpty()) {
          failed.push({
            data: siteData,
            errors: validationErrors.array()
          });
          continue;
        }

        const site = await MonitoredSite.create({
          userId: req.userId,
          name: siteData.name,
          url: siteData.url,
          method: siteData.method || 'GET',
          expectedStatus: siteData.expectedStatus || 200,
          timeout: siteData.timeout || 10000,
          checkInterval: siteData.checkIntervalSeconds || limits.checkIntervalSeconds,
          isPublic: siteData.isPublic || false,
          emailNotification: siteData.emailNotification !== false, // default true
          telegramNotification: siteData.telegramNotification || false,
          slackNotification: siteData.slackNotification || false,
          smsNotification: siteData.smsNotification || false,
          isPaused: false
        });

        created.push(site);
      } catch (siteError) {
        failed.push({
          data: siteData,
          error: siteError.message
        });
      }
    }

    await transaction.commit();

    res.status(201).json({
      message: `Created ${created.length} sites${failed.length ? `, failed ${failed.length}` : ''}`,
      created,
      failed
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: 'Bulk creation failed', details: error.message });
  }
}));

/**
 * @swagger
 * /api/sites/{id}/uptime:
 *   get:
 *     summary: Get site uptime statistics (last 24h)
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Uptime data and recent logs
 */
router.get('/:id/uptime', authenticate, asyncHandler(async (req, res) => {
  const site = await MonitoredSite.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  const { limit = 50 } = req.query;
  const from24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const logs = await UptimeLog.findAll({
    where: {
      siteId: req.params.id,
      checkedAt: { [Op.gte]: from24h }
    },
    order: [['checkedAt', 'DESC']],
    limit: parseInt(limit)
  });

  const total = logs.length;
  const upCount = logs.filter(log => log.status === 'up').length;
  const uptimePercentage = total > 0 ? (upCount / total * 100) : 100;

  res.json({
    logs,
    uptimePercentage: parseFloat(uptimePercentage.toFixed(2)),
    totalLogs24h: total
  });
}));

/**
 * @swagger
 * /api/sites/{id}/pause:
 *   post:
 *     summary: Pause monitoring for site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Site paused
 */
router.post('/:id/pause', authenticate, asyncHandler(async (req, res) => {
  const site = await MonitoredSite.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  await site.update({ isPaused: true });

  res.json({ message: 'Site monitoring paused', site });
}));

/**
 * @swagger
 * /api/sites/{id}/resume:
 *   post:
 *     summary: Resume monitoring for site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Site resumed
 */
router.post('/:id/resume', authenticate, asyncHandler(async (req, res) => {
  const site = await MonitoredSite.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  await site.update({ isPaused: false });

  res.json({ message: 'Site monitoring resumed', site });
}));

module.exports = router;
