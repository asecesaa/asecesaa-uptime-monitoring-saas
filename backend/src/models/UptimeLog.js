const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UptimeLog = sequelize.define('UptimeLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  siteId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'site_id'
  },
  status: {
    type: DataTypes.ENUM('up', 'down', 'timeout', 'error'),
    allowNull: false
  },
  responseCode: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'response_code'
  },
  responseTime: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'response_time',
    comment: 'Response time in milliseconds'
  },
  responseSize: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'response_size'
  },
  errorMessage: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'error_message'
  },
  errorType: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'error_type'
  },
  checkedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'checked_at'
  },
  region: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  sslValid: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'ssl_valid'
  },
  sslExpiry: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'ssl_expiry'
  }
}, {
  tableName: 'uptime_logs',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['site_id', 'checked_at'] },
    { fields: ['site_id', 'status'] },
    { fields: ['checked_at'] }
  ]
});

module.exports = UptimeLog;

