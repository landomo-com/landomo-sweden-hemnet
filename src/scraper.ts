import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { ScraperLogger } from '@shared/logger.js';
import { normalizeProperty, extractListingsFromPage } from './parser.js';
import type { HemnetConfig, SearchOptions, HemnetProperty, TransactionType, CityInfo, PageListing } from './types.js';

const BASE_URL = 'https://www.hemnet.se';

const CITIES: Record<string, CityInfo> = {
  stockholm: { slug: 'stockholm', name: 'Stockholm' },
  gothenburg: { slug: 'goteborg', name: 'Gothenburg' },
  malmo: { slug: 'malmo', name: 'Malmo' },
  uppsala: { slug: 'uppsala', name: 'Uppsala' },
  linkoping: { slug: 'linkoping', name: 'Linkoping' },
  vasteras: { slug: 'vasteras', name: 'Vasteras' },
  orebro: { slug: 'orebro', name: 'Orebro' },
  norrkoping: { slug: 'norrkoping', name: 'Norrkoping' },
  helsingborg: { slug: 'helsingborg', name: 'Helsingborg' },
  jonkoping: { slug: 'jonkoping', name: 'Jonkoping' },
  umea: { slug: 'umea', name: 'Umea' },
  lund: { slug: 'lund', name: 'Lund' },
  boras: { slug: 'boras', name: 'Boras' },
  sundsvall: { slug: 'sundsvall', name: 'Sundsvall' },
  eskilstuna: { slug: 'eskilstuna', name: 'Eskilstuna' },
  gavle: { slug: 'gavle', name: 'Gavle' },
  halmstad: { slug: 'halmstad', name: 'Halmstad' },
  vaxjo: { slug: 'vaxjo', name: 'Vaxjo' },
  karlstad: { slug: 'karlstad', name: 'Karlstad' },
  sodertalje: { slug: 'sodertalje', name: 'Sodertalje' },
};

/**
 * Hemnet.se Scraper
 *
 * Scrapes property listings from Hemnet.se, Sweden's dominant real estate platform.
 * Hemnet has 90% market share with 200,000+ listings annually.
 *
 * Features:
 * - 15+ fields per property
 * - Multiple property types
 * - Sale and rental listings
 * - Pagination support
 */
export class HemnetScraper {
  private config: HemnetConfig;
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private logger: ScraperLogger;

  constructor(config: HemnetConfig = {}) {
    this.config = {
      headless: true,
      timeout: 60000,
      delayMs: 2000,
      ...config,
    };
    this.logger = new ScraperLogger('hemnet-scraper');
    this.logger.initializeScraper('hemnet.se', { headless: this.config.headless });
  }

  /**
   * Initialize browser and context
   */
  async init(): Promise<void> {
    this.logger.info('Initializing Hemnet scraper');
    try {
      this.browser = await chromium.launch({
        headless: this.config.headless !== false,
        args: [
          '--disable-blink-features=AutomationControlled',
          '--no-sandbox',
          '--disable-setuid-sandbox',
        ],
      });

      this.context = await this.browser.newContext({
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1920, height: 1080 },
        locale: 'sv-SE',
      });

      this.page = await this.context.newPage();

      // Mask webdriver
      await this.page.addInitScript(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
        Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
        Object.defineProperty(navigator, 'languages', { get: () => ['sv-SE', 'sv', 'en-US'] });
        (window as any).chrome = { runtime: {} };
      });

      this.logger.info('Browser initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize browser', error);
      throw error;
    }
  }

  /**
   * Close browser
   */
  async close(): Promise<void> {
    try {
      if (this.page) await this.page.close();
      if (this.context) await this.context.close();
      if (this.browser) await this.browser.close();
      this.logger.info('Browser closed');
    } catch (error) {
      this.logger.error('Error closing browser', error);
    }
  }

  /**
   * Build search URL
   */
  private buildSearchUrl(city: string, page: number, transactionType: TransactionType): string {
    const typeUrl = transactionType === 'rent' ? 'uthyrning' : 'bostader';
    const citySlug = typeof city === 'string' ? CITIES[city]?.slug || city : city;
    const pageParam = page > 1 ? `?page=${page}` : '';
    return `${BASE_URL}/${typeUrl}/${citySlug}/${pageParam}`;
  }

  /**
   * Delay execution
   */
  private async delay(ms: number): Promise<void> {
    this.logger.logRateLimit(ms);
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Search for properties
   */
  private async searchInternal(
    transactionType: TransactionType,
    options: SearchOptions,
  ): Promise<HemnetProperty[]> {
    const { city = 'stockholm', maxPages = 1, delayMs = this.config.delayMs } = options;

    if (!this.browser) {
      await this.init();
    }

    try {
      const cityInfo = typeof city === 'string' ? CITIES[city] : (city as unknown as CityInfo);
      if (!cityInfo) {
        throw new Error(`Unknown city: ${city}`);
      }

      this.logger.info(`Starting ${transactionType} search for ${cityInfo.name}`, { maxPages });

      const allListings: HemnetProperty[] = [];
      let pageNum = 1;

      while (pageNum <= maxPages) {
        const url = this.buildSearchUrl(city as string, pageNum, transactionType);
        this.logger.logPageFetch(url, pageNum);

        try {
          const response = await this.page!.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: this.config.timeout,
          });

          if (!response?.ok()) {
            this.logger.warn(`Failed to load page: ${response?.status()}`);
            break;
          }

          // Wait for content to load
          await this.page!.waitForTimeout(2000);

          // Extract listings
          const extracted = await this.page!.evaluate(extractListingsFromPage);
          const normalized = extracted
            .map((listing: PageListing) => normalizeProperty(listing, transactionType))
            .filter((p): p is HemnetProperty => p !== null);

          if (normalized.length === 0) {
            this.logger.info(`No listings found on page ${pageNum}`);
            break;
          }

          allListings.push(...normalized);
          this.logger.logProgress(pageNum, maxPages, `Extracted ${normalized.length} listings`);

          // Check for next page
          const hasNextPage = await this.page!.evaluate(() => {
            return !!document.querySelector('a[rel="next"]');
          });

          if (!hasNextPage) {
            this.logger.info('No more pages available');
            break;
          }

          pageNum++;

          if (pageNum <= maxPages && delayMs) {
            await this.delay(delayMs + Math.random() * 1000);
          }
        } catch (error) {
          this.logger.error(`Error on page ${pageNum}`, error);
          break;
        }
      }

      this.logger.completeScraper({
        city: cityInfo.name,
        totalListings: allListings.length,
        pagesScraped: pageNum,
      });

      return allListings;
    } catch (error) {
      this.logger.error('Search error', error);
      throw error;
    }
  }

  /**
   * Search for buy properties
   */
  async searchBuy(options: SearchOptions = {}): Promise<HemnetProperty[]> {
    return this.searchInternal('sale', options);
  }

  /**
   * Search for rental properties
   */
  async searchRent(options: SearchOptions = {}): Promise<HemnetProperty[]> {
    return this.searchInternal('rent', options);
  }
}
