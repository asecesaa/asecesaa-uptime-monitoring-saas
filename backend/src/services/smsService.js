const twilio = require('twilio');
const { Notification } = require('../models');

class SmsService {
  constructor() {
    this.client = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
      ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
      : null;
    
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  async sendSms(userId, to, message, siteId = null) {
    if (!this.client) {
      console.warn('Twilio not configured');
      return { success: false, error: 'SMS service not configured' };
    }

    try {
      const notification = await Notification.create({
        userId,
        siteId,
        type: 'sms',
        destination: to,
        message,
        status: 'pending'
      });

      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to
      });

      await notification.update({
        status: 'sent',
        sentAt: new Date()
      });

      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('SMS send error:', error.message);
      
      await Notification.update(
        { status: 'failed', errorMessage: error.message },
        { where: { id: notification?.id } }
      );
      
      return { success: false, error: error.message };
    }
  }

  async sendSiteDownNotification(user, site, error, phoneNumber) {
    const message = `UptimeGuard Alert: ${site.name} is DOWN. Error: ${error}. Time: ${new Date().toLocaleTimeString()}`;
    return this.sendSms(user.id, phoneNumber, message, site.id);
  }

  async sendSiteUpNotification(user, site, phoneNumber) {
    const message = `UptimeGuard: ${site.name} is back UP! Time: ${new Date().toLocaleTimeString()}`;
    return this.sendSms(user.id, phoneNumber, message, site.id);
  }

  async sendIncidentNotification(user, incident, site, phoneNumber) {
    const message = `UptimeGuard Incident: ${incident.title} - Status: ${incident.status}. Website: ${site.name}`;
    return this.sendSms(user.id, phoneNumber, message, site.id);
  }

  async sendMaintenanceNotification(user, maintenance, site, phoneNumber) {
    const message = `UptimeGuard: Maintenance scheduled for ${site.name}. ${maintenance.startTime.toLocaleString()}`;
    return this.sendSms(user.id, phoneNumber, message, site.id);
  }
}

module.exports = new SmsService();

