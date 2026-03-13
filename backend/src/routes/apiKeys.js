const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { ApiKey } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

// Get user's API keys
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const apiKeys = await ApiKey.findAll({
    where: { userId: req.userId },
    order: [['createdAt', 'DESC']],
    attributes: { exclude: ['key'] }
  });

  res.json({ apiKeys });
}));

// Create API key
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('permissions').optional().isArray(),
  body('expiresAt').optional().isISO8601()
], validate, asyncHandler(async (req, res) => {
  const { name, permissions = ['read'], expiresAt } = req.body;

  const apiKey = await ApiKey.create({
    userId: req.userId,
    name,
    permissions,
    expiresAt
  });

  res.status(201).json({
    message: 'API key created successfully',
    apiKey: {
      ...apiKey.toJSON(),
      key: apiKey.key // Full key shown only on creation
    }
  });
}));

// Revoke API key
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const apiKey = await ApiKey.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!apiKey) {
    return res.status(404).json({ error: 'API key not found' });
  }

  await apiKey.update({ isActive: false });

  res.json({ message: 'API key revoked successfully' });
}));

module.exports = router;

