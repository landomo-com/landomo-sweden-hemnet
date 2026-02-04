/**
 * Hemnet.se Scraper Type Definitions
 */

export type TransactionType = 'sale' | 'rent';

/**
 * Hemnet Scraper Configuration
 */
export interface HemnetConfig {
  headless?: boolean;
  timeout?: number;
  delayMs?: number;
  redisUrl?: string;
}

/**
 * City Configuration
 */
export interface CityInfo {
  slug: string;
  name: string;
}

/**
 * Hemnet Property Listing (20+ fields)
 */
export interface HemnetProperty {
  // Core identifiers
  id: string;
  source: string;
  url: string;
  title: string;

  // Price information
  price: number | null;
  currency: string;
  priceUnit: 'total' | 'per_month';
  monthlyFee?: number;
  pricePerSqm?: number;

  // Property details
  propertyType: string;
  transactionType: TransactionType;
  status?: string;
  buildingType?: string;
  yearBuilt?: number;

  // Location (8+ subfields)
  location: {
    address?: string;
    city: string;
    region?: string;
    district?: string;
    country: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
  };

  // Physical details (8+ subfields)
  details: {
    sqm?: number;
    rooms?: number;
    bedrooms?: number;
    bathrooms?: number;
    yearBuilt?: number;
    buildingType?: string;
    floor?: number;
    totalFloors?: number;
    lotSqm?: number;
  };

  // Media & features
  features: string[];
  images: string[];
  hasVirtualTour?: boolean;

  // Contact & description
  description?: string;
  agent?: {
    name?: string;
    phone?: string;
    email?: string;
    agency?: string;
  };

  // Metadata (timestamps)
  scrapedAt: string;
  postedAt?: string;
  updatedAt?: string;
}

/**
 * Search Options
 */
export interface SearchOptions {
  city?: string;
  maxPages?: number;
  delayMs?: number;
  priceMin?: number;
  priceMax?: number;
  areaMin?: number;
  areaMax?: number;
  roomsMin?: number;
  roomsMax?: number;
}

/**
 * Page Listing (raw from page)
 */
export interface PageListing {
  id: string;
  title?: string;
  price?: string | number;
  address?: string;
  city?: string;
  sqm?: string | number;
  rooms?: string | number;
  bedrooms?: string | number;
  link?: string;
  image?: string;
  [key: string]: unknown;
}
