require('dotenv').config();
const axios = require('axios');
const { Op } = require('sequelize');
const { 
  sequelize, 
  MonitoredSite, 
  UptimeLog, 
  Incident,
  MaintenanceWindow 
} = require('./src/models');
const notificationService = require('./src/services/notificationService');

class MonitoringWorker {
  constructor() {
    this.running = false;
    this.checkInterval = 60000; // Default 60 seconds
  }

  async start() {
    console.log('🚀 Monitoring worker starting...');
    this.running = true;
    await this.runChecks();
    
    // Run checks periodically
    setInterval(async () => {
      if (this.running) {
        await this.runChecks();
      }
    }, this.checkInterval);
  }

  async stop() {
    console.log('🛑 Monitoring worker stopping...');
    this.running = false;
  }

  async runChecks() {
    const startTime = Date.now();
    console.log(`[${new Date().toISOString()}] Running website checks...`);
    
    try {
      // Get all active sites that are not paused
      const sites = await MonitoredSite.findAll({
        where: {
          isPaused: false,
          status: { [Op.ne]: 'maintenance' }
        }
      });

      console.log(`Found ${sites.length} sites to check`);

      // Check each site
      for (const site of sites) {
        try {
          await this.checkSite(site);
        } catch (error) {
          console.error(`Error checking site ${site.name}:`, error.message);
        }
      }

      const duration = Date.now() - startTime;
      console.log(`Checks completed in ${duration}ms`);
    } catch (error) {
      console.error('Error running checks:', error);
    }
  }

  async checkSite(site) {
    const startTime = Date.now();
    let status = 'up';
    let responseCode = null;
    let responseTime = null;
    let errorMessage = null;
    let errorType = null;

    // Check if site is under maintenance
    const maintenance = await MaintenanceWindow.findOne({
      where: {
        siteId: site.id,
        isActive: true,
        startTime: { [Op.lte]: new Date() },
        endTime: { [Op.gte]: new Date() }
      }
    });

    if (maintenance) {
      await site.update({ status: 'maintenance' });
      return;
    }

    try {
      const response = await axios({
        method: site.method || 'GET',
        url: site.url,
        timeout: site.timeout || 10000,
        validateStatus: () => true, // Don't throw on any status
        maxRedirects: 5,
        headers: {
          'User-Agent': 'UptimeGuard/1.0 (https://uptimeguard.com)',
          'Accept': '*/*'
        }
      });

      responseCode = response.status;
      responseTime = Date.now() - startTime;

      // Check if status code matches expected
      if (responseCode !== (site.expectedStatus || 200)) {
        status = 'down';
        errorMessage = `Expected status ${site.expectedStatus || 200}, got ${responseCode}`;
        errorType = 'status_mismatch';
      }
    } catch (error) {
      status = 'down';
      responseTime = Date.now() - startTime;
      
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        errorMessage = 'Request timeout';
        errorType = 'timeout';
      } else if (error.code === 'ENOTFOUND') {
        errorMessage = 'DNS lookup failed';
        errorType = 'dns_error';
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = 'Connection refused';
        errorType = 'connection_refused';
      } else {
        errorMessage = error.message || 'Unknown error';
        errorType = 'error';
      }
    }

    // Create uptime log
    await UptimeLog.create({
      siteId: site.id,
      status,
      responseCode,
      responseTime,
      errorMessage,
      errorType,
      checkedAt: new Date()
    });

    // Calculate uptime percentage
    const totalLogs = await UptimeLog.count({
      where: { siteId: site.id }
    });

    const upLogs = await UptimeLog.count({
      where: { 
        siteId: site.id,
        status: 'up'
      }
    });

    const uptimePercentage = totalLogs > 0 ? (upLogs / totalLogs) * 100 : 100;

    // Calculate average response time
    const recentLogs = await UptimeLog.findAll({
      where: { siteId: site.id },
      order: [['checkedAt', 'DESC']],
      limit: 100
    });

    const avgResponseTime = recentLogs.length > 0
      ? recentLogs.reduce((sum, log) => sum + (log.responseTime || 0), 0) / recentLogs.length
      : 0;

    // Update site status
    const previousStatus = site.status;
    const updates = {
      status,
      lastChecked: new Date(),
      avgResponseTime,
      uptimePercentage,
      totalChecks: site.totalChecks + 1,
      successfulChecks: status === 'up' ? site.successfulChecks + 1 : site.successfulChecks
    };

    // Update last status change if status changed
    if (previousStatus !== status) {
      updates.lastStatusChange = new Date();
      
      // Create incident if site went down
      if (status === 'down' && previousStatus !== 'maintenance') {
        await this.createIncident(site, errorMessage);
      }
      
      // Resolve incident if site came back up
      if (status === 'up' && previousStatus === 'down') {
        await this.resolveIncident(site);
      }
    }

    await site.update(updates);

    // Send notifications on status change
    if (previousStatus !== status && status === 'down') {
      await notificationService.sendSiteDownNotification(site.id, errorMessage, responseTime);
    } else if (previousStatus !== status && status === 'up') {
      await notificationService.sendSiteUpNotification(site.id, responseTime);
    }
  }

  async createIncident(site, errorMessage) {
    // Check if there's already an active incident
    const existingIncident = await Incident.findOne({
      where: {
        siteId: site.id,
        status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
      }
    });

    if (existingIncident) {
      return existingIncident;
    }

    const incident = await Incident.create({
      siteId: site.id,
      userId: site.userId,
      title: `${site.name} is down`,
      description: `The website ${site.url} is not responding. Error: ${errorMessage}`,
      status: 'investigating',
      severity: 'high'
    });

    // Send incident notification
    await notificationService.sendIncidentNotification(incident.id);

    return incident;
  }

  async resolveIncident(site) {
    const incident = await Incident.findOne({
      where: {
        siteId: site.id,
        status: { [Op.in]: ['investigating', 'identified', 'monitoring'] }
      }
    });

    if (incident) {
      await incident.update({
        status: 'resolved',
        resolvedAt: new Date()
      });
    }
  }
}

// Start the worker if run directly
if (require.main === module) {
  const worker = new MonitoringWorker();
  worker.start().catch(console.error);
}

module.exports = MonitoringWorker;

