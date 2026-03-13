const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Plan = sequelize.define('Plan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  slug: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  billingPeriod: {
    type: DataTypes.ENUM('monthly', 'yearly'),
    defaultValue: 'monthly',
    field: 'billing_period'
  },
  maxWebsites: {
    type: DataTypes.INTEGER,
    defaultValue: 3,
    field: 'max_websites'
  },
  checkInterval: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    field: 'check_interval'
  },
  features: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  emailNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'email_notifications'
  },
  telegramNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'telegram_notifications'
  },
  slackNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'slack_notifications'
  },
  smsNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'sms_notifications'
  },
  publicStatusPage: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'public_status_page'
  },
  whiteLabel: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'white_label'
  },
  customDomain: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'custom_domain'
  },
  apiAccess: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'api_access'
  },
  teamMembers: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    field: 'team_members'
  },
  isPopular: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_popular'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'sort_order'
  }
}, {
  tableName: 'plans',
  timestamps: true,
  underscored: true
});

module.exports = Plan;

