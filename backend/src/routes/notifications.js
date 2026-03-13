const express = require('express');
const router = express.Router();
const { Notification } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

// Get user's notifications
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type, status } = req.query;
  const offset = (page - 1) * limit;

  const where = { userId: req.userId };
  
  if (type) where.type = type;
  if (status) where.status = status;

  const { count, rows: notifications } = await Notification.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit),
    offset: parseInt(offset)
  });

  res.json({
    notifications,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit)
    }
  });
}));

// Get notification statistics
router.get('/stats', authenticate, asyncHandler(async (req, res) => {
  const stats = await Notification.findAll({
    where: { userId: req.userId },
    attributes: [
      'type',
      'status',
      [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
    ],
    group: ['type', 'status'],
    raw: true
  });

  res.json({ stats });
}));

// Delete notification
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  await notification.destroy();

  res.json({ message: 'Notification deleted successfully' });
}));

// Mark as read (for future use with read status)
router.put('/:id/read', authenticate, asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  // Could add a 'read' status in the future
  res.json({ message: 'Notification marked as read' });
}));

module.exports = router;

