/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *               - name
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *                 minLength: 8
 *               name:
 *                 type: string
 *               company:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       409:
 *         description: Username or email already exists
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - identifier
 *               - password
 *             properties:
 *               identifier:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Invalid credentials
 */

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         username:
 *           type: string
 *         email:
 *           type: string
 *         name:
 *           type: string
 *         company:
 *           type: string
 *         role:
 *           type: string
 *         plan:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             slug:
 *               type: string
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { User, Plan } = require('../models');
const { Op } = require('sequelize');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register
router.post('/register', [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('company').optional().trim()
], validate, asyncHandler(async (req, res) => {
  const { username, email, password, name, company } = req.body;

  // Check if user exists
  const existingEmail = await User.findOne({ where: { email } });
  const existingUsername = await User.findOne({ where: { username } });
  if (existingEmail || existingUsername) {
    return res.status(409).json({ error: 'Username or email already registered' });
  }

  // Get default plan (Free)
  const freePlan = await Plan.findOne({ where: { slug: 'free' } });

  // Create user
  const user = await User.create({
    username,
    email,
    password,
    name,
    company,
    planId: freePlan?.id,
    statusPageSlug: username.toLowerCase().replace(/[^a-z0-9]/g, '')
  });

  const token = generateToken(user.id);

  res.status(201).json({
    message: 'Registration successful',
    token,
    user: user.toJSON()
  });
}));

// Login
router.post('/login', [
  body('identifier').trim().notEmpty(),
  body('password').notEmpty()
], validate, asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  // Find user
  const user = await User.findOne({ where: { [Op.or]: [{ email: identifier }, { username: identifier }] } });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Check password
  const isValid = await user.comparePassword(password);
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (!user.isActive) {
    return res.status(401).json({ error: 'Account is deactivated' });
  }

  // Update last login
  await user.update({ lastLogin: new Date() });

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '7d' }
  );

  res.json({
    message: 'Login successful',
    token,
    user: user.toJSON()
  });
}));

// Get current user
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.userId, {
    include: [{ model: Plan, as: 'plan' }]
  });
  res.json({ user: user.toJSON() });
}));

// Update profile
router.put('/profile', authenticate, [
  body('name').optional().trim().notEmpty(),
  body('company').optional().trim(),
  body('brandColor').optional().isHexColor(),
  body('statusPageSlug').optional().trim().isSlug()
], validate, asyncHandler(async (req, res) => {
  const { name, company, brandColor, statusPageSlug } = req.body;

  const user = await User.findByPk(req.userId);

  // Check if statusPageSlug is already taken
  if (statusPageSlug && statusPageSlug !== user.statusPageSlug) {
    const existing = await User.findOne({ where: { statusPageSlug } });
    if (existing) {
      return res.status(409).json({ error: 'Status page URL is already taken' });
    }
  }

  await user.update({
    name: name || user.name,
    company: company || user.company,
    brandColor: brandColor || user.brandColor,
    statusPageSlug: statusPageSlug || user.statusPageSlug
  });

  res.json({ 
    message: 'Profile updated',
    user: user.toJSON()
  });
}));

// Change password
router.put('/password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 })
], validate, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findByPk(req.userId);
  const isValid = await user.comparePassword(currentPassword);

  if (!isValid) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  await user.update({ password: newPassword });

  res.json({ message: 'Password changed successfully' });
}));

// Logout (client-side token removal, but we can track it)
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  // In a real app, you might want to blacklist the token
  res.json({ message: 'Logged out successfully' });
}));

// Request password reset
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], validate, asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ where: { email } });
  
  // Always return success to prevent email enumeration
  res.json({ message: 'If the email exists, a reset link has been sent' });
}));

// Refresh token
router.post('/refresh-token', authenticate, asyncHandler(async (req, res) => {
  const token = generateToken(req.userId);
  res.json({ token });
}));

// Get notification settings
router.get('/notifications/settings', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.userId);
  res.json({
    email: user.email,
    telegramChatId: user.telegramChatId,
    slackWebhookUrl: user.slackWebhookUrl,
    phoneNumber: user.phoneNumber,
    emailNotifications: user.emailNotifications,
    telegramNotifications: user.telegramNotifications,
    slackNotifications: user.slackNotifications,
    smsNotifications: user.smsNotifications
  });
}));

// Update notification settings
router.put('/notifications/settings', authenticate, [
  body('telegramChatId').optional().trim(),
  body('slackWebhookUrl').optional().trim().isURL(),
  body('phoneNumber').optional().trim(),
  body('emailNotifications').optional().isBoolean(),
  body('telegramNotifications').optional().isBoolean(),
  body('slackNotifications').optional().isBoolean(),
  body('smsNotifications').optional().isBoolean()
], validate, asyncHandler(async (req, res) => {
  const {
    telegramChatId,
    slackWebhookUrl,
    phoneNumber,
    emailNotifications,
    telegramNotifications,
    slackNotifications,
    smsNotifications
  } = req.body;

  const user = await User.findByPk(req.userId);

  await user.update({
    telegramChatId: telegramChatId !== undefined ? telegramChatId : user.telegramChatId,
    slackWebhookUrl: slackWebhookUrl !== undefined ? slackWebhookUrl : user.slackWebhookUrl,
    phoneNumber: phoneNumber !== undefined ? phoneNumber : user.phoneNumber,
    emailNotifications: emailNotifications !== undefined ? emailNotifications : user.emailNotifications,
    telegramNotifications: telegramNotifications !== undefined ? telegramNotifications : user.telegramNotifications,
    slackNotifications: slackNotifications !== undefined ? slackNotifications : user.slackNotifications,
    smsNotifications: smsNotifications !== undefined ? smsNotifications : user.smsNotifications
  });

  res.json({ message: 'Notification settings updated' });
}));

module.exports = router;

