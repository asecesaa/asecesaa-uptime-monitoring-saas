const axios = require('axios');
const { Notification } = require('../models');

class TelegramService {
  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN;
    this.apiUrl = this.botToken ? `https://api.telegram.org/bot${this.botToken}` : null;
  }

  async sendMessage(chatId, message, parseMode = 'HTML') {
    if (!this.apiUrl) {
      console.warn('Telegram bot token not configured');
      return { success: false, error: 'Telegram not configured' };
    }

    try {
      const response = await axios.post(`${this.apiUrl}/sendMessage`, {
        chat_id: chatId,
        text: message,
        parse_mode: parseMode
      });

      return { success: true, messageId: response.data.result.message_id };
    } catch (error) {
      console.error('Telegram send error:', error.response?.data || error.message);
      return { success: false, error: error.message };
    }
  }

  async sendNotification(userId, chatId, subject, message, siteId = null) {
    try {
      const notification = await Notification.create({
        userId,
        siteId,
        type: 'telegram',
        destination: chatId,
        subject,
        message,
        status: 'pending'
      });

      const fullMessage = `📢 <b>${subject}</b>\n\n${message}`;
      const result = await this.sendMessage(chatId, fullMessage);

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
      console.error('Telegram notification error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendSiteDownNotification(user, site, error, chatId) {
    const message = `
🔴 <b>SERVICE DOWN</b>

🏢 Website: ${site.name}
🔗 URL: ${site.url}
❌ Error: ${error}
⏰ Time: ${new Date().toLocaleString()}

Please check your website immediately!
    `;
    return this.sendNotification(user.id, chatId, 'Site Down Alert', message, site.id);
  }

  async sendSiteUpNotification(user, site, chatId) {
    const message = `
🟢 <b>SERVICE RECOVERED</b>

🏢 Website: ${site.name}
🔗 URL: ${site.url}
⏰ Time: ${new Date().toLocaleString()}

The service is back online!
    `;
    return this.sendNotification(user.id, chatId, 'Site Up Notification', message, site.id);
  }

  async sendIncidentNotification(user, incident, site, chatId) {
    const statusEmoji = {
      investigating: '🔍',
      identified: '⚠️',
      monitoring: '👀',
      resolved: '✅'
    };

    const message = `
${statusEmoji[incident.status]} <b>INCIDENT UPDATE</b>

📌 Title: ${incident.title}
📊 Status: ${incident.status}
🏢 Website: ${site.name}
📝 Description: ${incident.description || 'N/A'}
⏰ Time: ${new Date().toLocaleString()}
    `;
    return this.sendNotification(user.id, chatId, `Incident: ${incident.title}`, message, site.id);
  }

  async setWebhook(url) {
    if (!this.apiUrl) {
      return { success: false, error: 'Telegram not configured' };
    }

    try {
      const response = await axios.post(`${this.apiUrl}/setWebhook`, { url });
      return { success: true, result: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getMe() {
    if (!this.apiUrl) {
      return { success: false, error: 'Telegram not configured' };
    }

    try {
      const response = await axios.get(`${this.apiUrl}/getMe`);
      return { success: true, bot: response.data.result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new TelegramService();

