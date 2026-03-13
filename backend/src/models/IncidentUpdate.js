const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const IncidentUpdate = sequelize.define('IncidentUpdate', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  incidentId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'incident_id'
  },
  status: {
    type: DataTypes.ENUM('investigating', 'identified', 'monitoring', 'resolved'),
    allowNull: false
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  messageType: {
    type: DataTypes.ENUM('initial', 'update', 'resolution', 'maintenance'),
    defaultValue: 'update',
    field: 'message_type'
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_public'
  },
  notify: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  }
}, {
  tableName: 'incident_updates',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['incident_id'] }
  ]
});

module.exports = IncidentUpdate;

