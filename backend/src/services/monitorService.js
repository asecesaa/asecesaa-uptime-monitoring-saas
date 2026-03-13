const axios = require('axios');
const logger = require('../utils/logger');
const AlertService = require('./alertService');
const { MonitoredSite, UptimeLog, Incident, Op } = require('../models');

let metrics = {
  totalChecks: 0,
  successChecks: 0,
  failureChecks: 0,
  avgResponseTime: 0
};

async function classifyError(error) {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'timeout';
  } else if (error.code === 'ENOTFOUND') {
    return 'dns_error';
  } else if (error.code === 'ECONNREFUSED') {
    return 'connection_refused';
  } else if (error.code) {
    return 'network_error';
  } else if (error.response) {
    return 'http_error';
  } else {
    return 'unknown';
  }
}

async function checkSite(site) {
  const RETRY_ATTEMPTS = 3;
  const RETRY_DELAY = 2500; // 2.5s

  const startTime = Date.now();
  logger.info({
    event: 'site_check_start',
    siteId: site.id,
    url: site.url
  });

  let isUp = false;
  let statusCode = null;
  let responseTime = 0;
  let errorType = null;
  let errorMessage = null;

  // Retry logic for false positives
  let lastError = null;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt++) {
    try {
      const config = {
        method: site.method || 'GET',
        url: site.url,
        timeout: site.timeout || 10000,
        headers: {
          'User-Agent': `UptimeGuard/1.0 (attempt ${attempt})`
        },
        validateStatus: () => true
      };

      const response = await axios(config);

      responseTime = Date.now() - startTime;
      statusCode = response.status;
      errorType = null;
      errorMessage = null;

      isUp = response.status >= 200 && response.status < 400;
      logger.info({
        event: 'site_check_success',
        siteId: site.id,
        attempt,
        responseTime,
        statusCode
      });
      break; // Success - exit retry loop

    } catch (error) {
      lastError = error;
      responseTime = Date.now() - startTime;
      errorType = await classifyError(error);
      errorMessage = error.message || error.response?.status || error.code || 'unknown';

      logger.warn({
        event: 'site_check_failure',
        siteId: site.id,
        attempt,
        responseTime,
        errorType,
        errorCode: error.code
      });

      if (attempt < RETRY_ATTEMPTS) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      }
    }
  }

  const status = isUp ? 'up' : 'down';

  // Update metrics
  metrics.totalChecks++;
  if (isUp) {
    metrics.successChecks++;
  } else {
    metrics.failureChecks++;
  }
  metrics.avgResponseTime = (metrics.avgResponseTime * (metrics.totalChecks - 1) + responseTime) / metrics.totalChecks;

  // Capture previous values
  const previousFailureCount = site.failureCount || 0;
  const previousStatus = site.lastStatus || 'up';

  // Update site
  await site.update({
    lastCheckedAt: new Date(),
    lastStatus: status,
    lastResponseTime: responseTime,
    totalChecks: site.totalChecks + 1,
    ...(isUp && { successfulChecks: site.successfulChecks + 1 }),
    ...(isUp && { failureCount: 0 }),
    ...(!isUp && { failureCount: previousFailureCount + 1 })
  });

  logger.info({
    event: 'site_check_complete',
    siteId: site.id,
    status,
    responseTime,
    statusCode,
    errorType,
    failureCount: site.failureCount,
    retries: RETRY_ATTEMPTS
  });

  // Production: AlertService.sendSiteStatusAlert(site, status, errorMessage, site.user);

  // Always log uptime (every check)
  await UptimeLog.create({
    siteId: site.id,
    status,
    statusCode: statusCode || null,
    responseTime,
    errorMessage,
    checkedAt: new Date()
  });

  // Incident logic: 3 consecutive failures + no open incident
  if (!isUp && site.failureCount >= 3 && previousStatus !== 'down') {
    const unresolvedIncident = await Incident.findOne({
      where: {
        siteId: site.id,
        status: { [Op.notIn]: ['resolved'] }
      },
      order: [['createdAt', 'DESC']]
    });

    if (!unresolvedIncident) {
      const newIncident = await Incident.create({
        siteId: site.id,
        userId: site.userId,
        title: `${site.name} DOWN after ${site.failureCount} failures`,
        description: `Site failed ${site.failureCount} consecutive times. Type: ${errorType}`,
        severity: 'high',
        status: 'investigating',
        isPublic: false
      });

      await AlertService.sendIncidentAlert(newIncident, site, site.user);
      
      logger.warn({
        event: 'incident_created',
        siteId: site.id,
        incidentId: newIncident.id,
        failureCount: site.failureCount,
        errorType
      });
    } else {
      logger.info({
        event: 'duplicate_incident_skipped',
        siteId: site.id,
        existingIncident: unresolvedIncident.id
      });
    }
  } else if (isUp && previousStatus === 'down') {
    // Recovery: resolve open incidents
    const openIncidents = await Incident.findAll({
      where: {
        siteId: site.id,
        status: { [Op.notIn]: ['resolved'] }
      },
      order: [['createdAt', 'DESC']]
    });

    for (const inc of openIncidents) {
      await inc.update({
        status: 'resolved',
        resolvedAt: new Date()
      });

      await AlertService.sendIncidentAlert(inc, site, site.user);
    }

    logger.info({
      event: 'incidents_resolved_on_recovery',
      siteId: site.id,
      resolvedCount: openIncidents.length
    });
  }

  return { 
    status, 
    isUp,
    responseTime, 
    statusCode, 
    errorType,
    failureCount: site.failureCount,
    metrics
  };
}

async function checkAllSites() {
  const workerStart = Date.now();
  logger.info({ event: 'worker_round_start' });

  try {
    const sites = await MonitoredSite.findAll({
      where: {
        isPaused: false
      },
      include: ['user'],
      limit: 50, // Concurrency safety
      order: [['checkInterval', 'ASC']]
    });

    logger.info({ event: 'sites_fetched', count: sites.length });

    const results = [];
    for (const site of sites) {
      try {
        const result = await checkSite(site);
        results.push(result);
      } catch (siteError) {
        logger.error({
          event: 'site_check_crashed',
          siteId: site.id,
          error: siteError.message
        });
        // Continue with next site
      }
    }

    const roundDuration = Date.now() - workerStart;
    logger.info({ 
      event: 'worker_round_complete',
      sitesProcessed: results.length,
      roundDuration,
      metrics: {
        totalChecks: metrics.totalChecks,
        success: metrics.successChecks,
        failures: metrics.failureChecks,
        avgResponseTime: Math.round(metrics.avgResponseTime)
      }
    });

    return results;
  } catch (error) {
    logger.error({
      event: 'worker_round_failed',
      error: error.message
    });
    return [];
  }
}

function getMetrics() {
  return {
    ...metrics,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  checkAllSites,
  checkSite,
  getMetrics
};
