const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('admin', 'user'),
    defaultValue: 'user'
  },
  company: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  planId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'plan_id'
  },
  avatar: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  statusPageSlug: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    field: 'status_page_slug'
  },
  statusPageCustomDomain: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'status_page_custom_domain'
  },
  brandColor: {
    type: DataTypes.STRING(20),
    defaultValue: '#3b82f6',
    field: 'brand_color'
  },
  customLogo: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'custom_logo'
  },
  isWhiteLabel: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_white_label'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  emailVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'email_verified'
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_login'
  },
  telegramChatId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'telegram_chat_id'
  },
  slackWebhookUrl: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'slack_webhook_url'
  },
  phoneNumber: {
    type: DataTypes.STRING(20),
    allowNull: true,
    field: 'phone_number'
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
  }
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.password = await bcrypt.hash(user.password, 12);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 12);
      }
    }
  }
});

User.prototype.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

User.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  delete values.password;
  return values;
};

module.exports = User;

