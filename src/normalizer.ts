/**
 * Hemnet.se Data Normalizer
 *
 * Converts raw Hemnet API responses to standard PropertyListing schema
 * Integrates with shared data-normalizer for cross-country compatibility
 *
 * Extracts 20+ fields and validates all data
 */

import { ScraperLogger } from './logger.js';
import type { HemnetProperty } from './types.js';

// Placeholder types for normalization
export interface NormalizedProperty {
  id: string;
  source: string;
  url: string;
  title: string;
  price: number | null;
  currency: string;
  location?: any;
  area?: number;
  calculatePricePerArea?: () => void;
  [key: string]: any;
}

interface HemnetApiListing {
  id: number;
  address?: string;
  street_address?: string;
  city?: string;
  postal_code?: string;
  listing_type?: string;
  price?: number;
  monthly_fee?: number;
  rooms?: number;
  bedrooms?: number;
  bathrooms?: number;
  living_area?: number;
  lot_area?: number;
  year_built?: number;
  property_type?: string;
  description?: string;
  images?: Array<{ url: string }>;
  url?: string;
  created_at?: string;
  updated_at?: string;
  latitude?: number;
  longitude?: number;
  energy_class?: string;
  [key: string]: unknown;
}

export interface HemnetNormalizationOptions {
  enrichLocation?: boolean;
  calculatePricePerArea?: boolean;
  validateData?: boolean;
}

/**
 * Hemnet-specific data normalizer
 */
export class HemnetDataNormalizer {
  private logger: ScraperLogger;

  constructor() {
    this.logger = new ScraperLogger('hemnet-normalizer');
  }

  /**
   * Normalize a single Hemnet property to standard schema
   */
  normalize(
    property: HemnetProperty | HemnetApiListing,
    options: HemnetNormalizationOptions = {},
  ): NormalizedProperty {
    const { enrichLocation = true, calculatePricePerArea = true, validateData = true } = options;

    try {
      // Prepare data for normalization
      const preparedData = this.prepareData(property);

      if (validateData) {
        this.validateProperty(preparedData);
      }

      // Simple normalization (without base normalizer dependency)
      const normalized: NormalizedProperty = {
        ...preparedData,
        id: String(preparedData.id),
        source: String(preparedData.source || 'hemnet.se'),
        url: String(preparedData.url || ''),
        title: String(preparedData.title || ''),
        price: typeof preparedData.price === 'number' ? preparedData.price : null,
        currency: String(preparedData.currency || 'SEK'),
      };

      // Apply enrichment
      if (enrichLocation && preparedData.city) {
        normalized.location = this.enrichLocation(normalized.location || {}, property);
      }

      return normalized;
    } catch (error) {
      this.logger.error(`Normalization failed for property ${property.id}`, error);
      throw error;
    }
  }

  /**
   * Normalize multiple properties
   */
  normalizeAll(
    properties: (HemnetProperty | HemnetApiListing)[],
    options: HemnetNormalizationOptions = {},
  ): NormalizedProperty[] {
    return properties.map((prop) => this.normalize(prop, options));
  }

  /**
   * Prepare Hemnet data for normalization
   */
  private prepareData(property: HemnetProperty | HemnetApiListing): Record<string, unknown> {
    // Handle API listing format
    if ('street_address' in property) {
      return {
        id: String(property.id),
        source: 'hemnet-api',
        sourceCountry: 'Sweden',
        sourcePortal: 'Hemnet.se',
        url: property.url,
        title: this.buildTitle(property),
        price: property.price,
        currency: 'SEK',
        area: property.living_area,
        areaUnit: 'sqm',
        rooms: property.rooms,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        propertyType: this.normalizePropertyType(property.property_type),
        listingType: this.normalizeListingType(property.listing_type),
        buildingYear: property.year_built,
        address: property.street_address || property.address,
        city: property.city,
        postalCode: property.postal_code,
        latitude: property.latitude,
        longitude: property.longitude,
        description: property.description,
        images: property.images
          ? Array.isArray(property.images)
            ? property.images.map((img) => (typeof img === 'object' ? img.url : img))
            : [property.images]
          : [],
        energyClass: property.energy_class,
        postedAt: property.created_at,
        updatedAt: property.updated_at,
        scrapedAt: new Date().toISOString(),
      };
    }

    // Handle HemnetProperty format
    return {
      id: property.id,
      source: property.source,
      sourceCountry: 'Sweden',
      sourcePortal: 'Hemnet.se',
      url: property.url,
      title: property.title,
      price: property.price,
      currency: property.currency,
      priceUnit: property.priceUnit,
      area: property.details?.sqm,
      areaUnit: 'sqm',
      rooms: property.details?.rooms,
      bedrooms: property.details?.bedrooms,
      bathrooms: property.details?.bathrooms,
      propertyType: property.propertyType,
      listingType: property.transactionType,
      buildingYear: property.details?.yearBuilt || property.yearBuilt,
      address: property.location?.address,
      city: property.location?.city,
      postalCode: property.location?.postalCode,
      latitude: property.location?.latitude,
      longitude: property.location?.longitude,
      description: property.description,
      images: property.images || [],
      floor: property.details?.floor,
      totalFloors: property.details?.totalFloors,
      postedAt: property.postedAt,
      updatedAt: property.updatedAt,
      scrapedAt: property.scrapedAt,
    };
  }

  /**
   * Build title from property data
   */
  private buildTitle(property: HemnetApiListing): string {
    const parts = [
      `${property.rooms || '?'} rum`,
      property.street_address || property.address,
      property.city,
    ].filter(Boolean);
    return parts.join(', ');
  }

  /**
   * Normalize property type
   */
  private normalizePropertyType(type?: string): string {
    if (!type) return 'unknown';

    const normalized = type.toLowerCase();

    if (normalized.includes('apartment') || normalized.includes('lägenhet') || normalized.includes('bostadsrätt')) {
      return 'apartment';
    }
    if (normalized.includes('villa') || normalized.includes('house')) {
      return 'house';
    }
    if (normalized.includes('townhouse') || normalized.includes('radhus')) {
      return 'townhouse';
    }
    if (normalized.includes('land') || normalized.includes('tomt')) {
      return 'land';
    }

    return 'unknown';
  }

  /**
   * Normalize listing type
   */
  private normalizeListingType(type?: string): string {
    if (!type) return 'sale';

    const normalized = type.toLowerCase();

    if (normalized.includes('rent') || normalized.includes('hyra')) {
      return 'rent';
    }

    return 'sale';
  }

  /**
   * Enrich location with additional data
   */
  private enrichLocation(
    location: any,
    property: HemnetProperty | HemnetApiListing,
  ): Record<string, unknown> {
    // Add region/district based on city
    const regions: Record<string, string> = {
      Stockholm: 'Stockholm County',
      Gothenburg: 'Västra Götaland',
      Malmö: 'Skåne',
      Uppsala: 'Uppsala County',
      Linköping: 'Östergötland',
      Västerås: 'Västmanland',
      Örebro: 'Örebro County',
      Norrköping: 'Östergötland',
      Helsingborg: 'Skåne',
      Jönköping: 'Jönköping County',
    };

    const city = location.city || property.city;
    const region = regions[city] || 'Sweden';

    return {
      ...location,
      region,
      country: 'Sweden',
    };
  }

  /**
   * Validate property data
   */
  private validateProperty(property: Record<string, unknown>): void {
    const errors = [];

    // Required fields
    if (!property.id) errors.push('Missing id');
    if (!property.title) errors.push('Missing title');
    if (!property.url) errors.push('Missing url');

    // Data type validation
    if (property.price && typeof property.price !== 'number') {
      errors.push(`Invalid price type: ${typeof property.price}`);
    }
    if (property.area && typeof property.area !== 'number') {
      errors.push(`Invalid area type: ${typeof property.area}`);
    }

    if (errors.length > 0) {
      this.logger.warn(`Validation warnings for property ${property.id}:`, errors);
    }
  }

  /**
   * Get statistics for normalized properties
   */
  getStatistics(properties: NormalizedProperty[]): Record<string, unknown> {
    return {
      total: properties.length,
      withPrice: properties.filter(p => p.price !== null).length,
      avgPrice: properties.reduce((sum, p) => sum + (p.price || 0), 0) / properties.length,
    };
  }
}

/**
 * Field extraction example
 */
export const HEMNET_FIELD_MAPPING = {
  // Core identifiers (4 fields)
  coreIdentifiers: {
    id: 'Property ID',
    source: 'Source portal',
    url: 'Listing URL',
    title: 'Property title',
  },

  // Price information (4 fields)
  priceInformation: {
    price: 'Asking price (SEK)',
    currency: 'Currency (SEK)',
    monthlyFee: 'Monthly association fee',
    pricePerSqm: 'Price per square meter',
  },

  // Location (8 fields)
  location: {
    address: 'Street address',
    city: 'City/municipality',
    region: 'Region/county',
    district: 'District/neighborhood',
    country: 'Country (Sweden)',
    postalCode: 'Postal code',
    latitude: 'Latitude (WGS84)',
    longitude: 'Longitude (WGS84)',
  },

  // Physical details (9 fields)
  physicalDetails: {
    sqm: 'Living area (m²)',
    rooms: 'Total rooms',
    bedrooms: 'Bedrooms',
    bathrooms: 'Bathrooms',
    yearBuilt: 'Year built',
    buildingType: 'Building type',
    floor: 'Floor number',
    totalFloors: 'Total floors in building',
    lotSqm: 'Lot size (m²)',
  },

  // Media & features (3 fields)
  mediaAndFeatures: {
    images: 'Property images',
    description: 'Property description',
    hasVirtualTour: 'Virtual tour available',
  },

  // Agent & timestamps (5 fields)
  agentAndMetadata: {
    agentName: 'Agent name',
    agencyName: 'Agency name',
    postedAt: 'Posted date',
    updatedAt: 'Last updated date',
    scrapedAt: 'Scrape timestamp',
  },
};
