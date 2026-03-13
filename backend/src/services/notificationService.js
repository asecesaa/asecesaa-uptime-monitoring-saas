const emailService = require('./emailService');
const telegramService = require('./telegramService');
const slackService = require('./slackService');
const smsService = require('./smsService');
const webhookService = require('./webhookService');
const { User, MonitoredSite } = require('../models');

class NotificationService {
  constructor() {}

  async sendSiteDownNotification(siteId, error, responseTime) {
    const site = await MonitoredSite.findByPk(siteId, {
      include: [{ model: User, as: 'user' }]
    });

    if (!site || !site.notificationsEnabled) {
      return;
    }

    const user = site.user;
    const promises = [];

    // Email notification
    if (site.emailNotification && user.email) {
      promises.push(
        emailService.sendSiteDownNotification(user, site, error)
      );
    }

    // Telegram notification
    if (site.telegramNotification && user.telegramChatId) {
      promises.push(
        telegramService.sendSiteDownNotification(user, site, error, user.telegramChatId)
      );
    }

    // Slack notification
    if (site.slackNotification && user.slackWebhookUrl) {
      promises.push(
        slackService.sendSiteDownNotification(user, site, error, user.slackWebhookUrl)
      );
    }

    // SMS notification
    if (site.smsNotification && user.phoneNumber) {
      promises.push(
        smsService.sendSiteDownNotification(user, site, error, user.phoneNumber)
      );
    }

    // Webhook notification
    if (site.webhookNotification) {
      promises.push(
        webhookService.triggerSiteDown(site, error, responseTime)
      );
    }

    await Promise.allSettled(promises);
  }

  async sendSiteUpNotification(siteId, responseTime) {
    const site = await MonitoredSite.findByPk(siteId, {
      include: [{ model: User, as: 'user' }]
    });

    if (!site || !site.notificationsEnabled) {
      return;
    }

    const user = site.user;
    const promises = [];

    // Email notification
    if (site.emailNotification && user.email) {
      promises.push(
        emailService.sendSiteUpNotification(user, site)
      );
    }

    // Telegram notification
    if (site.telegramNotification && user.telegramChatId) {
      promises.push(
        telegramService.sendSiteUpNotification(user, site, user.telegramChatId)
      );
    }

    // Slack notification
    if (site.slackNotification && user.slackWebhookUrl) {
      promises.push(
        slackService.sendSiteUpNotification(user, site, user.slackWebhookUrl)
      );
    }

    // SMS notification
    if (site.smsNotification && user.phoneNumber) {
      promises.push(
        smsService.sendSiteUpNotification(user, site, user.phoneNumber)
      );
    }

    // Webhook notification
    if (site.webhookNotification) {
      promises.push(
        webhookService.triggerSiteUp(site, responseTime)
      );
    }

    await Promise.allSettled(promises);
  }

  async sendIncidentNotification(incidentId) {
    const { Incident, MonitoredSite, User } = require('../models');
    
    const incident = await Incident.findByPk(incidentId, {
      include: [{ model: MonitoredSite, as: 'site' }]
    });

    if (!incident) return;

    const site = incident.site;
    const user = await User.findByPk(incident.userId);

    if (!user) return;

    const promises = [];

    // Email notification
    if (user.emailNotifications) {
      promises.push(
        emailService.sendIncidentNotification(user, incident, site)
      );
    }

    // Telegram notification
    if (user.telegramChatId) {
      promises.push(
        telegramService.sendIncidentNotification(user, incident, site, user.telegramChatId)
      );
    }

    // Slack notification
    if (user.slackWebhookUrl) {
      promises.push(
        slackService.sendIncidentNotification(user, incident, site, user.slackWebhookUrl)
      );
    }

    // SMS notification
    if (user.phoneNumber) {
      promises.push(
        smsService.sendIncidentNotification(user, incident, site, user.phoneNumber)
      );
    }

    // Webhook notification
    await webhookService.triggerIncidentCreated(incident, site);

    await Promise.allSettled(promises);
  }

  async sendMaintenanceNotification(maintenanceId) {
    const { MaintenanceWindow, MonitoredSite, User } = require('../models');
    
    const maintenance = await MaintenanceWindow.findByPk(maintenanceId, {
      include: [{ model: MonitoredSite, as: 'site' }]
    });

    if (!maintenance) return;

    const site = maintenance.site;
    const user = await User.findByPk(maintenance.userId);

    if (!user) return;

    const promises = [];

    if (user.email) {
      promises.push(
        emailService.sendEmail(
          user.id,
          user.email,
          'Maintenance Scheduled',
          `Maintenance scheduled for ${site.name}: ${maintenance.title}. Start: ${maintenance.startTime}`,
          site.id
        )
      );
    }

    if (user.phoneNumber) {
      promises.push(
        smsService.sendMaintenanceNotification(user, maintenance, site, user.phoneNumber)
      );
    }

    await Promise.allSettled(promises);
  }
}

module.exports = new NotificationService();

