/**
 * Merchant Normalization Utilities
 * Standardize merchant names for deduplication and categorization
 */

/**
 * Normalize merchant name: strip prefixes, codes, and standardize format
 */
export function normalizeMerchantName(merchant: string): string {
  if (!merchant) return '';

  let normalized = merchant.trim();

  // Remove common prefixes
  normalized = normalized
    .replace(/^UPI\//i, '')
    .replace(/^POS\s+/i, '')
    .replace(/^HDFC\s+/i, '')
    .replace(/^ICICI\s+/i, '')
    .replace(/^SBI\s+/i, '')
    .replace(/^AXIS\s+/i, '')
    .replace(/^KOTAK\s+/i, '');

  // Remove trailing transaction codes (e.g., "ZOMATO12345" -> "ZOMATO")
  normalized = normalized.replace(/\s+\d+$/g, '');
  normalized = normalized.replace(/\d+@\w+/g, ''); // Remove @banknames

  // Remove extra whitespace
  normalized = normalized.replace(/\s{2,}/g, ' ').trim();

  // Convert to uppercase for consistency
  normalized = normalized.toUpperCase();

  return normalized;
}

/**
 * Extract merchant from UPI string
 * e.g., "UPI/ZOMATO" -> "ZOMATO"
 */
export function extractFromUPI(upiString: string): string {
  const match = upiString.match(/UPI\/?(.+?)(?:@|$)/i);
  return match ? match[1].trim() : '';
}

/**
 * Get merchant category from rules or merchant map
 */
export function getMerchantCategory(
  merchantNormalized: string,
  merchantMap: Map<string, { category: string; subcategory?: string }>
): { category: string; subcategory?: string } | null {
  return merchantMap.get(merchantNormalized) || null;
}

/**
 * Apply keyword-based categorization fallback
 */
export function categorizeByKeywords(
  merchant: string,
  keywords: Map<string, { category: string; confidence: number }>
): { category: string; confidence: number } | null {
  const upperMerchant = merchant.toUpperCase();

  for (const [keyword, cat] of keywords.entries()) {
    if (upperMerchant.includes(keyword)) {
      return cat;
    }
  }

  return null;
}

/**
 * Merge merchant normalization with categorization
 */
export function normalizeMerchantWithCategory(
  merchant: string,
  merchantMap?: Map<string, { category: string; subcategory?: string }>,
  keywordMap?: Map<string, { category: string; confidence: number }>
): {
  merchantNormalized: string;
  category?: string;
  subcategory?: string;
  confidence: number;
} {
  const merchantNormalized = normalizeMerchantName(merchant);

  // Try exact merchant map lookup
  if (merchantMap) {
    const mapEntry = merchantMap.get(merchantNormalized);
    if (mapEntry) {
      return {
        merchantNormalized,
        category: mapEntry.category,
        subcategory: mapEntry.subcategory,
        confidence: 0.95,
      };
    }
  }

  // Try keyword-based fallback
  if (keywordMap) {
    const keywordMatch = categorizeByKeywords(merchantNormalized, keywordMap);
    if (keywordMatch) {
      return {
        merchantNormalized,
        category: keywordMatch.category,
        confidence: keywordMatch.confidence,
      };
    }
  }

  // No category found
  return {
    merchantNormalized,
    confidence: 0,
  };
}

/**
 * Batch normalize merchants
 */
export function normalizeMerchants(merchants: string[]): string[] {
  return merchants.map(m => normalizeMerchantName(m));
}

/**
 * Common merchant aliases for better matching
 */
export const MERCHANT_ALIASES: Map<string, string> = new Map([
  // Food
  ['ZOMATO', 'ZOMATO'],
  ['SWIGGY', 'SWIGGY'],
  ['UBEREATS', 'UBER EATS'],
  ['STARBUCKS COFFEE', 'STARBUCKS'],

  // Travel
  ['UBER', 'UBER'],
  ['OLA CABS', 'OLA'],
  ['MAKEMYTRIP', 'MAKEMYTRIP'],

  // Shopping
  ['AMAZON.IN', 'AMAZON'],
  ['AMAZON PAY', 'AMAZON'],
  ['FLIPKART', 'FLIPKART'],
  ['FLIPKART ONLINE', 'FLIPKART'],

  // Entertainment
  ['NETFLIX', 'NETFLIX'],
  ['NETFLIX SUBSCRIPTION', 'NETFLIX'],
  ['HOTSTAR PREMIUM', 'HOTSTAR'],

  // Telecom
  ['AIRTEL PAYMENT', 'AIRTEL'],
  ['JIO RECHARGE', 'JIO'],
]);

/**
 * Resolve merchant aliases
 */
export function resolveMerchantAlias(merchant: string): string {
  const normalized = normalizeMerchantName(merchant);
  return MERCHANT_ALIASES.get(normalized) || normalized;
}
