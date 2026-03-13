const TelegramService = require('./telegramService');
const EmailService = require('./emailService');
const logger = require('../utils/logger');
const { Notification } = require('../models');

class AlertService {
  /**
   * Send alert for site status change
   * Only triggers on state change UP->DOWN or DOWN->UP
   */
  async sendSiteStatusAlert(site, newStatus, error = null, user = null) {
    try {
      const previousStatus = site.lastStatus;
      
      // Only alert on state change
      if (newStatus === previousStatus) {
        logger.info(`No state change for site ${site.id}: ${newStatus}`);
        return;
      }

      logger.info(`State change detected for ${site.name}: ${previousStatus} -> ${newStatus}`);

      // Send telegram if configured for site
      if (site.telegramNotification && user?.telegramChatId) {
        const telegramResult = newStatus === 'down' 
          ? await TelegramService.sendSiteDownNotification(user, site, error, user.telegramChatId)
          : await TelegramService.sendSiteUpNotification(user, site, user.telegramChatId);
        
        logger.info(`Telegram alert ${telegramResult.success ? 'sent' : 'failed'} for ${site.id}`);
      }

      // Send email if configured for site
      if (site.emailNotification) {
        const emailResult = newStatus === 'down' 
          ? await EmailService.sendSiteDownNotification(user, site, error)
          : await EmailService.sendSiteUpNotification(user, site);
        
        logger.info(`Email alert ${emailResult.success ? 'sent' : 'failed'} for ${site.id}`);
      }

      // Record notifications
      await Notification.bulkCreate([
        ...(site.telegramNotification ? [{
          userId: user.id,
          siteId: site.id,
          type: 'telegram',
          status: newStatus,
          subject: `Site ${newStatus.toUpperCase()}: ${site.name}`,
          message: error || `Status changed to ${newStatus}`,
          sentAt: new Date()
        }] : []),
        ...(site.emailNotification ? [{
          userId: user.id,
          siteId: site.id,
          type: 'email',
          status: newStatus,
          subject: `Site ${newStatus.toUpperCase()}: ${site.name}`,
          message: error || `Status changed to ${newStatus}`,
          sentAt: new Date()
        }] : [])
      ]);

    } catch (alertError) {
      logger.error(`Alert dispatch failed for site ${site.id}:`, alertError);
    }
  }

  /**
   * Send incident alert
   */
  async sendIncidentAlert(incident, site, user) {
    try {
      const isNewIncident = !incident.resolvedAt;
      
      if (isNewIncident && site.telegramNotification && user.telegramChatId) {
        await TelegramService.sendIncidentNotification(user, incident, site, user.telegramChatId);
      }

      if (isNewIncident && site.emailNotification) {
        await EmailService.sendIncidentNotification(user, incident, site);
      }

    } catch (error) {
      logger.error(`Incident alert failed:`, error);
    }
  }
}

module.exports = new AlertService();

