/**
 * Simple logger implementation for Hemnet scraper
 * Replaces @shared/logger with standalone implementation
 */

export function createLogger(module: string) {
  return {
    info: (message: string, ...args: any[]) => {
      console.log(`[${module}] ${message}`, ...args);
    },
    warn: (message: string, ...args: any[]) => {
      console.warn(`[${module}] ${message}`, ...args);
    },
    error: (message: string, ...args: any[]) => {
      console.error(`[${module}] ${message}`, ...args);
    },
  };
}

export class ScraperLogger {
  private module: string;

  constructor(module: string) {
    this.module = module;
  }

  info(message: string, context?: Record<string, any>): void {
    const ctx = context ? ` ${JSON.stringify(context)}` : '';
    console.log(`[${this.module}] ${message}${ctx}`);
  }

  warn(message: string, context?: any): void {
    console.warn(`[${this.module}] ${message}`, context || '');
  }

  error(message: string, error?: any): void {
    console.error(`[${this.module}] ${message}`, error || '');
  }

  initializeScraper(portal: string, config: Record<string, any>): void {
    this.info(`Initializing scraper for ${portal}`, config);
  }

  logRateLimit(ms: number): void {
    this.info(`Rate limiting: ${ms}ms delay`);
  }

  logPageFetch(url: string, page: number): void {
    this.info(`Fetching page ${page}: ${url}`);
  }

  logProgress(current: number, total: number, message: string): void {
    this.info(`[${current}/${total}] ${message}`);
  }

  completeScraper(stats: Record<string, any>): void {
    this.info('Scraping complete', stats);
  }
}
