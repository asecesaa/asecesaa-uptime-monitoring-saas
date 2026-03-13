const axios = require('axios');
const { Notification } = require('../models');

class SlackService {
  constructor() {
    this.defaultChannel = process.env.SLACK_DEFAULT_CHANNEL;
  }

  async sendWebhookMessage(webhookUrl, payload) {
    try {
      const response = await axios.post(webhookUrl, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      return { success: true };
    } catch (error) {
      console.error('Slack webhook error:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendNotification(userId, webhookUrl, message, siteId = null, attachments = []) {
    try {
      const notification = await Notification.create({
        userId,
        siteId,
        type: 'slack',
        destination: webhookUrl,
        message,
        status: 'pending'
      });

      const payload = {
        text: message,
        attachments: attachments.length > 0 ? attachments : undefined,
        unfurl_links: false
      };

      const result = await this.sendWebhookMessage(webhookUrl, payload);

      if (result.success) {
        await notification.update({
          status: 'sent',
          sentAt: new Date()
        });
      } else {
        await notification.update({
          status: 'failed',
          errorMessage: result.error
        });
      }

      return result;
    } catch (error) {
      console.error('Slack notification error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendSiteDownNotification(user, site, error, webhookUrl) {
    const message = `🔴 *SITE DOWN ALERT*`;
    
    const attachments = [
      {
        color: 'danger',
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: '🔴 Service Down', emoji: true }
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Website:*\n${site.name}` },
              { type: 'mrkdwn', text: `*URL:*\n${site.url}` }
            ]
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Error:*\n${error}` },
              { type: 'mrkdwn', text: `*Time:*\n${new Date().toLocaleString()}` }
            ]
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: { type: 'plain_text', text: 'View Dashboard', emoji: true },
                url: process.env.FRONTEND_URL || 'http://localhost:5173'
              }
            ]
          }
        ]
      }
    ];

    return this.sendNotification(user.id, webhookUrl, message, site.id, attachments);
  }

  async sendSiteUpNotification(user, site, webhookUrl) {
    const message = `🟢 *SITE RECOVERED*`;
    
    const attachments = [
      {
        color: 'good',
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: '🟢 Service Recovered', emoji: true }
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Website:*\n${site.name}` },
              { type: 'mrkdwn', text: `*URL:*\n${site.url}` }
            ]
          },
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `The service is back online at ${new Date().toLocaleString()}` }
          }
        ]
      }
    ];

    return this.sendNotification(user.id, webhookUrl, message, site.id, attachments);
  }

  async sendIncidentNotification(user, incident, site, webhookUrl) {
    const statusEmoji = {
      investigating: '🔍',
      identified: '⚠️',
      monitoring: '👀',
      resolved: '✅'
    };

    const color = incident.status === 'resolved' ? 'good' : incident.status === 'investigating' ? 'danger' : 'warning';
    
    const attachments = [
      {
        color,
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: `${statusEmoji[incident.status]} Incident: ${incident.title}`, emoji: true }
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Status:*\n${incident.status}` },
              { type: 'mrkdwn', text: `*Website:*\n${site.name}` }
            ]
          },
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `*Description:*\n${incident.description || 'N/A'}` }
          },
          {
            type: 'context',
            elements: [{ type: 'mrkdwn', text: `Time: ${new Date().toLocaleString()}` }]
          }
        ]
      }
    ];

    return this.sendNotification(user.id, webhookUrl, `Incident Update: ${incident.title}`, site.id, attachments);
  }
}

module.exports = new SlackService();

