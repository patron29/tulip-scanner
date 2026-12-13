import { config } from './config';

class Logger {
  constructor() {
    this.isProduction = config.isProduction;
  }

  log(...args) {
    if (!this.isProduction) {
      // eslint-disable-next-line no-console
      console.log(...args);
    }
  }

  warn(...args) {
    // eslint-disable-next-line no-console
    console.warn(...args);
  }

  error(...args) {
    // eslint-disable-next-line no-console
    console.error(...args);
  }

  info(...args) {
    if (!this.isProduction) {
      // eslint-disable-next-line no-console
      console.info(...args);
    }
  }

  debug(...args) {
    if (!this.isProduction) {
      // eslint-disable-next-line no-console
      console.log('[DEBUG]', ...args);
    }
  }
}

export const logger = new Logger();
export default logger;
