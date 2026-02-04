# Landomo Scraper: Sweden - Hemnet

Scraper for **Hemnet.se** in **Sweden**.

## Overview

This scraper extracts real estate listings from Hemnet.se and sends them to the Landomo Core Service for standardization and storage.

**Portal URL**: https://www.hemnet.se
**Country**: Sweden
**Status**: Migrated (Phase 3)

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env and add your LANDOMO_API_KEY
   ```

3. **Run scraper**:
   ```bash
   npm start
   ```

4. **Development mode** (auto-reload):
   ```bash
   npm run dev
   ```

## Configuration

See `.env.example` for all configuration options.

Required:
- `LANDOMO_API_KEY` - API key for Landomo Core Service

Optional:
- `DEBUG=true` - Enable debug logging
- `REQUEST_DELAY_MS` - Delay between requests (default: 1000ms)
- Proxy configuration for bypassing geo-restrictions

## Architecture

This scraper follows the standard Landomo scraper pattern:

```
Portal → Scraper → Transformer → Core Service → Core DB
```

### Files

- `src/scraper.ts` - Main scraping logic
- `src/transformer.ts` - Portal data → StandardProperty conversion
- `src/types.ts` - TypeScript type definitions
- `src/config.ts` - Configuration management

## Development

### Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
```

## Portal-Specific Notes

### About Hemnet.se

Hemnet is Sweden's dominant real estate platform with 90% market share and 200,000+ annual listings. It's the primary source for Swedish property data.

### Implementation Details

- **Scraping Method**: Playwright browser automation
- **Data Quality**: 15+ fields per property
- **Property Types**: Sale and rental listings
- **Coverage**: All major Swedish cities
- **Rate Limiting**: 2-second delay between pages (configurable)
- **Bot Detection**: Uses stealth mode and Swedish locale

### Configuration

The scraper supports:
- City selection (Stockholm, Gothenburg, Malmö, etc.)
- Max pages per search
- Sale vs. rental listings (`--rent` flag)

## Deployment

This scraper is deployed via GitHub Actions on every push to `main`.

See `.github/workflows/deploy.yml` for deployment configuration.

## Contributing

See the main [Landomo Registry](https://github.com/landomo-com/landomo-registry) for contribution guidelines.

## License

UNLICENSED - Internal use only
