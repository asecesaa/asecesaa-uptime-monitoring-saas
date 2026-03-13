const express = require('express');
const router = express.Router();
const { Plan } = require('../models');
const asyncHandler = require('../middleware/asyncHandler');

// Get all plans (public)
router.get('/', asyncHandler(async (req, res) => {
  const plans = await Plan.findAll({
    where: { isActive: true },
    order: [['sortOrder', 'ASC']]
  });

  res.json({ plans });
}));

// Get single plan
router.get('/:slug', asyncHandler(async (req, res) => {
  const plan = await Plan.findOne({
    where: { slug: req.params.slug, isActive: true }
  });

  if (!plan) {
    return res.status(404).json({ error: 'Plan not found' });
  }

  res.json({ plan });
}));

module.exports = router;

