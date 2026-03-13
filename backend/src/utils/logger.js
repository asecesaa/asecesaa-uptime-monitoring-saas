const workerId = process.pid;

// Minimal structured console logger (no external deps)
class StructuredLogger {
  info(data) {
    console.log(JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      workerId,
      ...data
    }));
  }

  warn(data) {
    console.log(JSON.stringify({
      level: 'warn',
      timestamp: new Date().toISOString(),
      workerId,
      ...data
    }));
  }

  error(data) {
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      workerId,
      ...data
    }));
  }

  debug(data) {
    if (process.env.NODE_ENV === 'development') {
      console.log(JSON.stringify({
        level: 'debug',
        timestamp: new Date().toISOString(),
        workerId,
        ...data
      }));
    }
  }
}

module.exports = new StructuredLogger();
