import { LRUCache } from 'lru-cache';

// In-memory cache for frequently accessed data
const cache = new LRUCache<string, any>({
  max: 1000,
  ttl: 1000 * 60 * 15, // 15 minutes
});

export const cacheKeys = {
  CUSTOMERS: 'customers',
  DEVICES: 'devices',
  VENDORS: 'vendors',
  STATUS_COUNTS: 'status_counts',
  DELAYED_DEVICES: 'delayed_devices',
  RECENT_ACTIVITY: 'recent_activity',
  NOTIFICATIONS: 'notifications',
};

export const getCached = <T>(key: string): T | undefined => {
  return cache.get(key);
};

export const setCached = <T>(key: string, value: T, ttl?: number): void => {
  cache.set(key, value, { ttl });
};

export const deleteCached = (key: string): void => {
  cache.delete(key);
};

export const clearCache = (): void => {
  cache.clear();
};

// Cache invalidation helpers
export const invalidateDeviceCache = (): void => {
  deleteCached(cacheKeys.DEVICES);
  deleteCached(cacheKeys.STATUS_COUNTS);
  deleteCached(cacheKeys.DELAYED_DEVICES);
  deleteCached(cacheKeys.RECENT_ACTIVITY);
  deleteCached(cacheKeys.NOTIFICATIONS);
};

export const invalidateCustomerCache = (): void => {
  deleteCached(cacheKeys.CUSTOMERS);
  deleteCached(cacheKeys.RECENT_ACTIVITY);
};

export const invalidateVendorCache = (): void => {
  deleteCached(cacheKeys.VENDORS);
};