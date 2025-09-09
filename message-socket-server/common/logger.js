/**
 * Logger Utility
 * Provides consistent logging across all servers
 */
class Logger {
  constructor(serviceName, logLevel = 'info') {
    this.serviceName = serviceName;
    this.levels = { debug: 0, info: 1, warn: 2, error: 3 };
    this.currentLevel = this.levels[logLevel] || 1;
  }

  log(level, message, data = null) {
    if (this.levels[level] >= this.currentLevel) {
      const timestamp = new Date().toISOString();
      const prefix = `[${timestamp}] [${this.serviceName}] [${level.toUpperCase()}]`;
      console.log(`${prefix} ${message}`, data ? data : '');
    }
  }

  debug(message, data) { this.log('debug', message, data); }
  info(message, data) { this.log('info', message, data); }
  warn(message, data) { this.log('warn', message, data); }
  error(message, data) { this.log('error', message, data); }
}

module.exports = Logger;
