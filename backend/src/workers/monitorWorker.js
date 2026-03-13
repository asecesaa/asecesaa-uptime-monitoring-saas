const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
const { checkAllSites } = require('../services/monitorService');

const lockFilePath = path.join(__dirname, '../../tmp/monitor.lock');

async function acquireLock() {
  try {
    await fs.mkdir(path.dirname(lockFilePath), { recursive: true });
    await fs.writeFile(lockFilePath, process.pid.toString());
    return true;
  } catch (error) {
    return false;
  }
}

async function releaseLock() {
  try {
    await fs.unlink(lockFilePath);
  } catch (error) {
    // ignore
  }
}

async function hasLock() {
  try {
    const pidStr = await fs.readFile(lockFilePath, 'utf8');
    const pid = parseInt(pidStr.trim());
    // Optional: check if process exists
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return false;
  }
}

function startMonitorWorker() {
  console.log('🕐 Starting uptime monitor worker (every 1 minute)...');

  cron.schedule('*/1 * * * *', async () => {
    if (await hasLock()) {
      console.log('⏳ Monitor worker already running, skipping...');
      return;
    }

    if (!await acquireLock()) {
      console.log('🔒 Could not acquire lock, skipping...');
      return;
    }

    try {
      await checkAllSites();
    } catch (error) {
      console.error('❌ Monitor worker error:', error);
    } finally {
      await releaseLock();
    }
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  console.log('✅ Monitor worker started successfully');
}

module.exports = {
  startMonitorWorker
};
