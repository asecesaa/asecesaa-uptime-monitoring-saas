const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { Webhook } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

// Get user's webhooks
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const webhooks = await Webhook.findAll({
    where: { userId: req.userId },
    order: [['createdAt', 'DESC']]
  });

  res.json({ webhooks });
}));

// Get single webhook
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const webhook = await Webhook.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!webhook) {
    return res.status(404).json({ error: 'Webhook not found' });
  }

  res.json({ webhook });
}));

// Create webhook
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('url').isURL().withMessage('Valid URL is required'),
  body('events').isArray().withMessage('Events array is required'),
  body('secret').optional().trim()
], validate, asyncHandler(async (req, res) => {
  const { name, url, events, secret, headers = {} } = req.body;

  const webhook = await Webhook.create({
    userId: req.userId,
    name,
    url,
    events,
    secret,
    headers
  });

  res.status(201).json({
    message: 'Webhook created successfully',
    webhook
  });
}));

// Update webhook
router.put('/:id', authenticate, [
  body('name').optional().trim().notEmpty(),
  body('url').optional().isURL(),
  body('events').optional().isArray(),
  body('secret').optional().trim(),
  body('isActive').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const webhook = await Webhook.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!webhook) {
    return res.status(404).json({ error: 'Webhook not found' });
  }

  const { name, url, events, secret, headers, isActive } = req.body;

  await webhook.update({
    name: name || webhook.name,
    url: url || webhook.url,
    events: events || webhook.events,
    secret: secret !== undefined ? secret : webhook.secret,
    headers: headers || webhook.headers,
    isActive: isActive !== undefined ? isActive : webhook.isActive
  });

  res.json({
    message: 'Webhook updated successfully',
    webhook
  });
}));

// Delete webhook
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const webhook = await Webhook.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!webhook) {
    return res.status(404).json({ error: 'Webhook not found' });
  }

  await webhook.destroy();

  res.json({ message: 'Webhook deleted successfully' });
}));

// Test webhook
router.post('/:id/test', authenticate, asyncHandler(async (req, res) => {
  const webhook = await Webhook.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!webhook) {
    return res.status(404).json({ error: 'Webhook not found' });
  }

  // Send test event
  const webhookService = require('../services/webhookService');
  const result = await webhook.trigger(webhook.id, 'site.down', {
    test: true,
    message: 'This is a test webhook',
    timestamp: new Date().toISOString()
  });

  res.json({
    message: 'Test webhook sent',
    result
  });
}));

module.exports = router;

