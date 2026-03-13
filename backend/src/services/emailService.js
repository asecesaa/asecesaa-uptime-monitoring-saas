const nodemailer = require('nodemailer');
const { Notification } = require('../models');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendEmail(userId, to, subject, message, siteId = null) {
    try {
      const notification = await Notification.create({
        userId,
        siteId,
        type: 'email',
        destination: to,
        subject,
        message,
        status: 'pending'
      });

      const info = await this.transporter.sendMail({
        from: process.env.SMTP_FROM || '"UptimeGuard" <noreply@uptimeguard.com>',
        to,
        subject,
        text: message,
        html: this.formatHtml(message)
      });

      await notification.update({
        status: 'sent',
        sentAt: new Date()
      });

      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Email send error:', error);
      return { success: false, error: error.message };
    }
  }

  formatHtml(message) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3b82f6; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
          .status-up { color: #22c55e; }
          .status-down { color: #ef4444; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>UptimeGuard</h1>
          </div>
          <div class="content">
            ${message.replace(/\n/g, '<br>')}
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} UptimeGuard - Website Monitoring Platform</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendSiteDownNotification(user, site, error) {
    const subject = `⚠️ ${site.name} - Service Down`;
    const message = `
The monitored website is currently DOWN:

Website: ${site.name}
URL: ${site.url}
Error: ${error}
Time: ${new Date().toLocaleString()}

Please check your website and resolve the issue.
    `;
    return this.sendEmail(user.id, user.email, subject, message, site.id);
  }

  async sendSiteUpNotification(user, site) {
    const subject = `✅ ${site.name} - Service Recovered`;
    const message = `
Great news! Your website is back UP:

Website: ${site.name}
URL: ${site.url}
Time: ${new Date().toLocaleString()}

The service has been restored.
    `;
    return this.sendEmail(user.id, user.email, subject, message, site.id);
  }

  async sendIncidentNotification(user, incident, site) {
    const statusEmoji = {
      investigating: '🔍',
      identified: '⚠️',
      monitoring: '👀',
      resolved: '✅'
    };
    
    const subject = `${statusEmoji[incident.status]} Incident: ${incident.title}`;
    const message = `
A new incident has been created:

Title: ${incident.title}
Status: ${incident.status}
Website: ${site.name}
Description: ${incident.description || 'N/A'}
Time: ${new Date().toLocaleString()}
    `;
    return this.sendEmail(user.id, user.email, subject, message, site.id);
  }
}

module.exports = new EmailService();

