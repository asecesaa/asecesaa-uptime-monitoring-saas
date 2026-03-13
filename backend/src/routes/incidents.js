const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { body } = require('express-validator');
const { Incident, IncidentUpdate, MonitoredSite, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

// Get all incidents
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, siteId } = req.query;
  const offset = (page - 1) * limit;

  const where = { userId: req.userId };
  
  if (status) {
    where.status = status;
  }
  
  if (siteId) {
    where.siteId = siteId;
  }

  const { count, rows: incidents } = await Incident.findAndCountAll({
    where,
    include: [
      { model: MonitoredSite, as: 'site', attributes: ['id', 'name', 'url'] }
    ],
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit),
    offset: parseInt(offset)
  });

  res.json({
    incidents,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit)
    }
  });
}));

// Get active incidents
router.get('/active', authenticate, asyncHandler(async (req, res) => {
  const incidents = await Incident.findAll({
    where: {
      userId: req.userId,
      status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
    },
    include: [
      { model: MonitoredSite, as: 'site', attributes: ['id', 'name', 'url'] }
    ],
    order: [['createdAt', 'DESC']]
  });

  res.json({ incidents });
}));

// Get single incident
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    where: { id: req.params.id, userId: req.userId },
    include: [
      { model: MonitoredSite, as: 'site', attributes: ['id', 'name', 'url'] },
      { model: IncidentUpdate, as: 'updates', order: [['createdAt', 'ASC']] }
    ]
  });

  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  res.json({ incident });
}));

// Create incident
router.post('/', authenticate, [
  body('siteId').isUUID().withMessage('Valid site ID is required'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').optional().trim(),
  body('severity').optional().isIn(['critical', 'high', 'medium', 'low']),
  body('isPublic').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const { siteId, title, description, severity = 'high', isPublic = false } = req.body;

  // Verify site belongs to user
  const site = await MonitoredSite.findOne({
    where: { id: siteId, userId: req.userId }
  });

  if (!site) {
    return res.status(404).json({ error: 'Site not found' });
  }

  const incident = await Incident.create({
    siteId,
    userId: req.userId,
    title,
    description,
    severity,
    status: 'investigating',
    isPublic,
    acknowledgedAt: new Date()
  });

  // Create initial update
  await IncidentUpdate.create({
    incidentId: incident.id,
    status: 'investigating',
    message: 'Incident created and is being investigated.',
    messageType: 'initial'
  });

  res.status(201).json({
    message: 'Incident created successfully',
    incident
  });
}));

// Update incident status
router.put('/:id', authenticate, [
  body('status').isIn(['investigating', 'identified', 'monitoring', 'resolved']),
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('isPublic').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  const { status, message, isPublic } = req.body;

  await incident.update({
    status,
    isPublic: isPublic !== undefined ? isPublic : incident.isPublic,
    resolvedAt: status === 'resolved' ? new Date() : incident.resolvedAt
  });

  // Create update
  await IncidentUpdate.create({
    incidentId: incident.id,
    status,
    message,
    messageType: status === 'resolved' ? 'resolution' : 'update'
  });

  res.json({
    message: 'Incident updated successfully',
    incident
  });
}));

// Add incident update
router.post('/:id/updates', authenticate, [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('status').optional().isIn(['investigating', 'identified', 'monitoring', 'resolved']),
  body('notify').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  const { message, status, notify = true } = req.body;

  // Update incident status if provided
  if (status) {
    await incident.update({
      status,
      resolvedAt: status === 'resolved' ? new Date() : incident.resolvedAt
    });
  }

  // Create update
  const update = await IncidentUpdate.create({
    incidentId: incident.id,
    status: status || incident.status,
    message,
    messageType: status === 'resolved' ? 'resolution' : 'update',
    notify
  });

  res.status(201).json({
    message: 'Update added successfully',
    update
  });
}));

// Delete incident
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!incident) {
    return res.status(404).json({ error: 'Incident not found' });
  }

  // Delete updates first
  await IncidentUpdate.destroy({ where: { incidentId: incident.id } });
  await incident.destroy();

  res.json({ message: 'Incident deleted successfully' });
}));

module.exports = router;

