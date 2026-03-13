const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MaintenanceWindow = sequelize.define('MaintenanceWindow', {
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
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id'
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'start_time'
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'end_time'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  isRecurring: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_recurring'
  },
  recurringPattern: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'recurring_pattern'
  },
  notifyBefore: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    field: 'notify_before',
    comment: 'Minutes before maintenance to notify'
  },
  notifyAfter: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'notify_after'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  tableName: 'maintenance_windows',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['site_id'] },
    { fields: ['user_id'] },
    { fields: ['is_active'] }
  ]
});

module.exports = MaintenanceWindow;

