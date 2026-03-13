const { sequelize } = require('../config/database');
const User = require('./User');
const Plan = require('./Plan');
const Team = require('./Team');
const TeamMember = require('./TeamMember');
const MonitoredSite = require('./MonitoredSite');
const UptimeLog = require('./UptimeLog');
const Incident = require('./Incident');
const IncidentUpdate = require('./IncidentUpdate');
const MaintenanceWindow = require('./MaintenanceWindow');
const Notification = require('./Notification');
const ApiKey = require('./ApiKey');
const Webhook = require('./Webhook');

// User - Plan associations
User.belongsTo(Plan, { foreignKey: 'planId', as: 'plan' });
Plan.hasMany(User, { foreignKey: 'planId', as: 'users' });

// User - Team associations
User.hasMany(Team, { foreignKey: 'ownerId', as: 'ownedTeams' });
Team.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Team - TeamMember associations
Team.hasMany(TeamMember, { foreignKey: 'teamId', as: 'members' });
TeamMember.belongsTo(Team, { foreignKey: 'teamId', as: 'team' });

User.hasMany(TeamMember, { foreignKey: 'userId', as: 'teamMemberships' });
TeamMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// MonitoredSite associations
User.hasMany(MonitoredSite, { foreignKey: 'userId', as: 'sites' });
MonitoredSite.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Team.hasMany(MonitoredSite, { foreignKey: 'teamId', as: 'teamSites' });
MonitoredSite.belongsTo(Team, { foreignKey: 'teamId', as: 'team' });

// UptimeLog associations
MonitoredSite.hasMany(UptimeLog, { foreignKey: 'siteId', as: 'logs' });
UptimeLog.belongsTo(MonitoredSite, { foreignKey: 'siteId', as: 'site' });

// Incident associations
MonitoredSite.hasMany(Incident, { foreignKey: 'siteId', as: 'incidents' });
Incident.belongsTo(MonitoredSite, { foreignKey: 'siteId', as: 'site' });

User.hasMany(Incident, { foreignKey: 'userId', as: 'incidents' });
Incident.belongsTo(User, { foreignKey: 'userId', as: 'owner' });

// IncidentUpdate associations
Incident.hasMany(IncidentUpdate, { foreignKey: 'incidentId', as: 'updates' });
IncidentUpdate.belongsTo(Incident, { foreignKey: 'incidentId', as: 'incident' });

// MaintenanceWindow associations
MonitoredSite.hasMany(MaintenanceWindow, { foreignKey: 'siteId', as: 'maintenanceWindows' });
MaintenanceWindow.belongsTo(MonitoredSite, { foreignKey: 'siteId', as: 'site' });

User.hasMany(MaintenanceWindow, { foreignKey: 'userId', as: 'maintenanceWindows' });
MaintenanceWindow.belongsTo(User, { foreignKey: 'userId', as: 'owner' });

// Notification associations
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

MonitoredSite.hasMany(Notification, { foreignKey: 'siteId', as: 'notifications' });
Notification.belongsTo(MonitoredSite, { foreignKey: 'siteId', as: 'site' });

// ApiKey associations
User.hasMany(ApiKey, { foreignKey: 'userId', as: 'apiKeys' });
ApiKey.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Webhook associations
User.hasMany(Webhook, { foreignKey: 'userId', as: 'webhooks' });
Webhook.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  sequelize,
  User,
  Plan,
  Team,
  TeamMember,
  MonitoredSite,
  UptimeLog,
  Incident,
  IncidentUpdate,
  MaintenanceWindow,
  Notification,
  ApiKey,
  Webhook
};

