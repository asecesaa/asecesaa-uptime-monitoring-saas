const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MonitoredSite = sequelize.define('MonitoredSite', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id'
  },
  teamId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'team_id'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  url: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: {
      isUrl: true
    }
  },
  method: {
    type: DataTypes.ENUM('GET', 'HEAD'),
    defaultValue: 'GET'
  },
  expectedStatus: {
    type: DataTypes.INTEGER,
    defaultValue: 200,
    field: 'expected_status'
  },
  timeout: {
    type: DataTypes.INTEGER,
    defaultValue: 10000,
    comment: 'Timeout in milliseconds'
  },
  checkInterval: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    field: 'check_interval',
    comment: 'Check interval in seconds'
  },
  status: {
    type: DataTypes.ENUM('up', 'down', 'pending', 'maintenance'),
    defaultValue: 'pending'
  },
  lastStatus: {
    type: DataTypes.ENUM('up', 'down'),
    allowNull: true,
    field: 'last_status',
    comment: 'Last check status'
  },
  lastCheckedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_checked_at'
  },
  lastResponseTime: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'last_response_time',
    comment: 'Last response time ms'
  },
  failureCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'failure_count',
    comment: 'Consecutive failure count for retry logic'
  },
  lastStatusChange: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_status_change'
  },
  avgResponseTime: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
    field: 'avg_response_time'
  },
  uptimePercentage: {
    type: DataTypes.FLOAT,
    defaultValue: 100,
    field: 'uptime_percentage'
  },
  totalChecks: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'total_checks'
  },
  successfulChecks: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'successful_checks'
  },
  notificationsEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'notifications_enabled'
  },
  emailNotification: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'email_notification'
  },
  telegramNotification: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'telegram_notification'
  },
  slackNotification: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'slack_notification'
  },
  smsNotification: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'sms_notification'
  },
  webhookNotification: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'webhook_notification'
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_public'
  },
  isPaused: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_paused'
  },
  region: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  sslExpiry: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'ssl_expiry'
  },
  sslDaysRemaining: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'ssl_days_remaining'
  }
}, {
  tableName: 'monitored_sites',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['team_id'] },
    { fields: ['status'] },
    { fields: ['last_checked_at'] },
    { fields: ['failure_count'] },
    { fields: ['is_paused'] }
  ]
});

module.exports = MonitoredSite;
