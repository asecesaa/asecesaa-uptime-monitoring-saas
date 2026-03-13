const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Webhook = sequelize.define('Webhook', {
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
  secret: {
    type: DataTypes.STRING(64),
    allowNull: true
  },
  events: {
    type: DataTypes.JSONB,
    defaultValue: ['site.down', 'site.up'],
    comment: 'Array of events: site.down, site.up, incident.created, incident.resolved'
  },
  headers: {
    type: DataTypes.JSONB,
    defaultValue: {},
    comment: 'Custom headers to send with webhook'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  lastTriggered: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_triggered'
  },
  lastStatus: {
    type: DataTypes.ENUM('success', 'failed'),
    allowNull: true,
    field: 'last_status'
  },
  lastError: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'last_error'
  },
  triggerCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'trigger_count'
  }
}, {
  tableName: 'webhooks',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['is_active'] }
  ]
});

module.exports = Webhook;

