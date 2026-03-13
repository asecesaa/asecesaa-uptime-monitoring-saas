const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const ApiKey = sequelize.define('ApiKey', {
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
  key: {
    type: DataTypes.STRING(64),
    allowNull: false,
    unique: true
  },
  prefix: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  permissions: {
    type: DataTypes.JSONB,
    defaultValue: ['read'],
    comment: 'Array of permissions: read, write, admin'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'expires_at'
  },
  lastUsed: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_used'
  },
  lastUsedIp: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'last_used_ip'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  rateLimit: {
    type: DataTypes.INTEGER,
    defaultValue: 1000,
    field: 'rate_limit',
    comment: 'Rate limit per hour'
  }
}, {
  tableName: 'api_keys',
  timestamps: true,
  underscored: true,
  hooks: {
    beforeCreate: async (apiKey) => {
      // Generate unique key
      const rawKey = uuidv4().replace(/-/g, '');
      apiKey.key = rawKey;
      apiKey.prefix = 'ug_' + rawKey.substring(0, 8);
    }
  }
});

module.exports = ApiKey;

