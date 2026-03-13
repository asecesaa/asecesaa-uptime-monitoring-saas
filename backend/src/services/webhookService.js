const axios = require('axios');
const crypto = require('crypto');
const { Webhook } = require('../models');

class WebhookService {
  constructor() {}

  async trigger(webhookId, event, data) {
    try {
      const webhook = await Webhook.findByPk(webhookId);
      
      if (!webhook || !webhook.isActive) {
        return { success: false, error: 'Webhook not found or inactive' };
      }

      if (!webhook.events.includes(event)) {
        return { success: true, message: 'Event not subscribed' };
      }

      const payload = this.buildPayload(event, data);
      const signature = this.generateSignature(payload, webhook.secret);

      const response = await axios.post(webhook.url, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event,
          'X-Webhook-Timestamp': Date.now().toString(),
          ...webhook.headers
        },
        timeout: 10000
      });

      await webhook.update({
        lastTriggered: new Date(),
        lastStatus: 'success',
        triggerCount: webhook.triggerCount + 1
      });

      return { success: true, statusCode: response.status };
    } catch (error) {
      console.error('Webhook trigger error:', error.message);
      
      if (webhook) {
        await webhook.update({
          lastTriggered: new Date(),
          lastStatus: 'failed',
          lastError: error.message
        });
      }

      return { success: false, error: error.message };
    }
  }

  buildPayload(event, data) {
    const basePayload = {
      event,
      timestamp: new Date().toISOString(),
      data
    };

    return basePayload;
  }

  generateSignature(payload, secret) {
    if (!secret) return '';
    
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  async triggerSiteDown(site, error, responseTime) {
    const webhooks = await Webhook.findAll({
      where: {
        userId: site.userId,
        isActive: true
      }
    });

    const data = {
      site: {
        id: site.id,
        name: site.name,
        url: site.url
      },
      status: 'down',
      error,
      responseTime,
      timestamp: new Date().toISOString()
    };

    for (const webhook of webhooks) {
      if (webhook.events.includes('site.down')) {
        await this.trigger(webhook.id, 'site.down', data);
      }
    }
  }

  async triggerSiteUp(site, responseTime) {
    const webhooks = await Webhook.findAll({
      where: {
        userId: site.userId,
        isActive: true
      }
    });

    const data = {
      site: {
        id: site.id,
        name: site.name,
        url: site.url
      },
      status: 'up',
      responseTime,
      timestamp: new Date().toISOString()
    };

    for (const webhook of webhooks) {
      if (webhook.events.includes('site.up')) {
        await this.trigger(webhook.id, 'site.up', data);
      }
    }
  }

  async triggerIncidentCreated(incident, site) {
    const webhooks = await Webhook.findAll({
      where: {
        userId: incident.userId,
        isActive: true
      }
    });

    const data = {
      incident: {
        id: incident.id,
        title: incident.title,
        description: incident.description,
        status: incident.status,
        severity: incident.severity
      },
      site: {
        id: site.id,
        name: site.name,
        url: site.url
      },
      timestamp: new Date().toISOString()
    };

    for (const webhook of webhooks) {
      if (webhook.events.includes('incident.created')) {
        await this.trigger(webhook.id, 'incident.created', data);
      }
    }
  }

  async triggerIncidentResolved(incident, site) {
    const webhooks = await Webhook.findAll({
      where: {
        userId: incident.userId,
        isActive: true
      }
    });

    const data = {
      incident: {
        id: incident.id,
        title: incident.title,
        status: incident.status
      },
      site: {
        id: site.id,
        name: site.name,
        url: site.url
      },
      timestamp: new Date().toISOString()
    };

    for (const webhook of webhooks) {
      if (webhook.events.includes('incident.resolved')) {
        await this.trigger(webhook.id, 'incident.resolved', data);
      }
    }
  }
}

module.exports = new WebhookService();

