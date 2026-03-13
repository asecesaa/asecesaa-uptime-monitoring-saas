const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { Team, TeamMember, User, MonitoredSite } = require('../models');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/errorHandler');

// Get user's teams
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const memberships = await TeamMember.findAll({
    where: { userId: req.userId, status: 'active' },
    include: [
      { model: Team, as: 'team', include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: TeamMember, as: 'members', include: [
          { model: User, as: 'user', attributes: ['id', 'name', 'email'] }
        ]}
      ]}
    ]
  });

  const teams = memberships.map(m => m.team);
  res.json({ teams });
}));

// Get single team
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { teamId: req.params.id, userId: req.userId, status: 'active' }
  });

  if (!membership) {
    return res.status(404).json({ error: 'Team not found' });
  }

  const team = await Team.findByPk(req.params.id, {
    include: [
      { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
      { model: TeamMember, as: 'members', include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] }
      ]},
      { model: MonitoredSite, as: 'teamSites' }
    ]
  });

  res.json({ team, role: membership.role });
}));

// Create team
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Team name is required'),
  body('slug').trim().notEmpty().isSlug().withMessage('Valid slug is required')
], validate, asyncHandler(async (req, res) => {
  const { name, slug, description } = req.body;

  // Check if slug is taken
  const existing = await Team.findOne({ where: { slug } });
  if (existing) {
    return res.status(409).json({ error: 'Team URL is already taken' });
  }

  // Create team
  const team = await Team.create({
    name,
    slug,
    description,
    ownerId: req.userId
  });

  // Add owner as member
  await TeamMember.create({
    teamId: team.id,
    userId: req.userId,
    role: 'owner',
    status: 'active',
    joinedAt: new Date()
  });

  res.status(201).json({
    message: 'Team created successfully',
    team
  });
}));

// Update team
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { teamId: req.params.id, userId: req.userId, role: 'owner', status: 'active' }
  });

  if (!membership) {
    return res.status(404).json({ error: 'Team not found or unauthorized' });
  }

  const { name, description, logo } = req.body;

  const team = await Team.findByPk(req.params.id);
  await team.update({ name, description, logo });

  res.json({ message: 'Team updated successfully', team });
}));

// Delete team
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { teamId: req.params.id, userId: req.userId, role: 'owner', status: 'active' }
  });

  if (!membership) {
    return res.status(404).json({ error: 'Team not found or unauthorized' });
  }

  // Delete all memberships
  await TeamMember.destroy({ where: { teamId: req.params.id } });
  
  // Delete team sites
  await MonitoredSite.destroy({ where: { teamId: req.params.id } });
  
  // Delete team
  await Team.destroy({ where: { id: req.params.id } });

  res.json({ message: 'Team deleted successfully' });
}));

// Invite member to team
router.post('/:id/members', authenticate, [
  body('email').isEmail().normalizeEmail(),
  body('role').isIn(['admin', 'member'])
], validate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { 
      teamId: req.params.id, 
      userId: req.userId, 
      role: { [require('sequelize').Op.in]: ['owner', 'admin'] },
      status: 'active' 
    }
  });

  if (!membership) {
    return res.status(403).json({ error: 'Unauthorized to invite members' });
  }

  const { email, role } = req.body;

  // Find user by email
  const user = await User.findOne({ where: { email } });
  
  if (!user) {
    // Could send invitation email here
    return res.status(404).json({ error: 'User not found' });
  }

  // Check if already a member
  const existing = await TeamMember.findOne({
    where: { teamId: req.params.id, userId: user.id }
  });

  if (existing) {
    return res.status(409).json({ error: 'User is already a team member' });
  }

  const newMember = await TeamMember.create({
    teamId: req.params.id,
    userId: user.id,
    role,
    status: 'active',
    invitedBy: req.userId,
    joinedAt: new Date()
  });

  res.status(201).json({
    message: 'Member added successfully',
    member: newMember
  });
}));

// Update member role
router.put('/:id/members/:memberId', authenticate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { 
      teamId: req.params.id, 
      userId: req.userId, 
      role: { [require('sequelize').Op.in]: ['owner', 'admin'] },
      status: 'active' 
    }
  });

  if (!membership) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const { role } = req.body;

  const member = await TeamMember.findOne({
    where: { id: req.params.memberId, teamId: req.params.id }
  });

  if (!member) {
    return res.status(404).json({ error: 'Member not found' });
  }

  // Can't change owner's role
  if (member.role === 'owner') {
    return res.status(403).json({ error: 'Cannot change owner role' });
  }

  await member.update({ role });

  res.json({ message: 'Member role updated', member });
}));

// Remove member
router.delete('/:id/members/:memberId', authenticate, asyncHandler(async (req, res) => {
  const membership = await TeamMember.findOne({
    where: { 
      teamId: req.params.id, 
      userId: req.userId, 
      role: { [require('sequelize').Op.in]: ['owner', 'admin'] },
      status: 'active' 
    }
  });

  if (!membership) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const member = await TeamMember.findOne({
    where: { id: req.params.memberId, teamId: req.params.id }
  });

  if (!member) {
    return res.status(404).json({ error: 'Member not found' });
  }

  // Can't remove owner
  if (member.role === 'owner') {
    return res.status(403).json({ error: 'Cannot remove team owner' });
  }

  await member.destroy();

  res.json({ message: 'Member removed successfully' });
}));

module.exports = router;

