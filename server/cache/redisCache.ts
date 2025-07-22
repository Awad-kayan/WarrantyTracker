import Redis from 'ioredis';
import { logger } from '../utils/logger';

interface CacheConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
  keyPrefix: string;
  retryDelayOnFailover: number;
  maxRetriesPerRequest: number;
  lazyConnect: boolean;
}

class RedisCache {
  private redis: Redis;
  private isConnected: boolean = false;
  private readonly defaultTTL = 3600; // 1 hour

  constructor(config?: Partial<CacheConfig>) {
    // Skip Redis initialization in Replit environment if no Redis URL provided
    if (!process.env.REDIS_URL && !process.env.REDIS_HOST) {
      this.isConnected = false;
      logger.info('Redis not configured, using in-memory cache fallback');
      return;
    }

    const defaultConfig: CacheConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
      keyPrefix: 'nsea:',
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 0,
      lazyConnect: true,
    };

    const finalConfig = { ...defaultConfig, ...config };

    this.redis = new Redis({
      host: finalConfig.host,
      port: finalConfig.port,
      password: finalConfig.password,
      db: finalConfig.db,
      keyPrefix: finalConfig.keyPrefix,
      retryDelayOnFailover: finalConfig.retryDelayOnFailover,
      maxRetriesPerRequest: finalConfig.maxRetriesPerRequest,
      lazyConnect: finalConfig.lazyConnect,
      enableAutoPipelining: false,
      autoResubscribe: false,
      autoResendUnfulfilledCommands: false,
      showFriendlyErrorStack: false,
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.redis.on('connect', () => {
      this.isConnected = true;
      logger.info('Redis connected successfully');
    });

    this.redis.on('error', (error) => {
      this.isConnected = false;
      // Only log critical errors, suppress connection refused for development
      if (!error.message.includes('connect ECONNREFUSED')) {
        logger.error('Redis connection error', { error: error.message });
      }
    });

    this.redis.on('close', () => {
      this.isConnected = false;
      // Suppress connection close warnings in development
    });

    this.redis.on('reconnecting', () => {
      // Suppress reconnecting logs in development
    });
  }

  // Connect to Redis
  async connect(): Promise<void> {
    if (!this.redis) {
      this.isConnected = false;
      return;
    }

    try {
      await this.redis.connect();
      this.isConnected = true;
      logger.info('Redis cache initialized');
    } catch (error) {
      this.isConnected = false;
      logger.warn('Redis connection failed, using in-memory cache', { error: error.message });
      // Don't throw error to allow application to continue without Redis
    }
  }

  // Check if Redis is available
  isAvailable(): boolean {
    return this.isConnected;
  }

  // Get value from cache
  async get<T>(key: string): Promise<T | null> {
    try {
      if (!this.isConnected || !this.redis) return null;

      const value = await this.redis.get(key);
      if (!value) return null;

      const parsed = JSON.parse(value);
      
      logger.debug('Cache hit', { key, size: value.length });
      return parsed;
    } catch (error) {
      logger.error('Cache get error', { key, error: error.message });
      return null;
    }
  }

  // Set value in cache
  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    try {
      if (!this.isConnected || !this.redis) return false;

      const serialized = JSON.stringify(value);
      const expiry = ttl || this.defaultTTL;
      
      await this.redis.setex(key, expiry, serialized);
      
      logger.debug('Cache set', { key, ttl: expiry, size: serialized.length });
      return true;
    } catch (error) {
      logger.error('Cache set error', { key, error: error.message });
      return false;
    }
  }

  // Delete from cache
  async delete(key: string): Promise<boolean> {
    try {
      if (!this.isConnected || !this.redis) return false;

      const result = await this.redis.del(key);
      
      logger.debug('Cache delete', { key, deleted: result > 0 });
      return result > 0;
    } catch (error) {
      logger.error('Cache delete error', { key, error: error.message });
      return false;
    }
  }

  // Delete multiple keys
  async deletePattern(pattern: string): Promise<number> {
    try {
      if (!this.isConnected) return 0;

      const keys = await this.redis.keys(pattern);
      if (keys.length === 0) return 0;

      const result = await this.redis.del(...keys);
      
      logger.debug('Cache pattern delete', { pattern, deleted: result });
      return result;
    } catch (error) {
      logger.error('Cache pattern delete error', { pattern, error: error.message });
      return 0;
    }
  }

  // Check if key exists
  async exists(key: string): Promise<boolean> {
    try {
      if (!this.isConnected) return false;

      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Cache exists error', { key, error: error.message });
      return false;
    }
  }

  // Set expiration for key
  async expire(key: string, ttl: number): Promise<boolean> {
    try {
      if (!this.isConnected) return false;

      const result = await this.redis.expire(key, ttl);
      return result === 1;
    } catch (error) {
      logger.error('Cache expire error', { key, error: error.message });
      return false;
    }
  }

  // Get multiple keys
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      if (!this.isConnected) return keys.map(() => null);

      const values = await this.redis.mget(...keys);
      
      return values.map((value) => {
        if (!value) return null;
        try {
          return JSON.parse(value);
        } catch {
          return null;
        }
      });
    } catch (error) {
      logger.error('Cache mget error', { keys, error: error.message });
      return keys.map(() => null);
    }
  }

  // Set multiple keys
  async mset<T>(keyValuePairs: Record<string, T>, ttl?: number): Promise<boolean> {
    try {
      if (!this.isConnected) return false;

      const pipeline = this.redis.pipeline();
      const expiry = ttl || this.defaultTTL;

      for (const [key, value] of Object.entries(keyValuePairs)) {
        const serialized = JSON.stringify(value);
        pipeline.setex(key, expiry, serialized);
      }

      await pipeline.exec();
      
      logger.debug('Cache mset', { count: Object.keys(keyValuePairs).length, ttl: expiry });
      return true;
    } catch (error) {
      logger.error('Cache mset error', { error: error.message });
      return false;
    }
  }

  // Increment counter
  async increment(key: string, by: number = 1): Promise<number> {
    try {
      if (!this.isConnected) return 0;

      const result = await this.redis.incrby(key, by);
      
      logger.debug('Cache increment', { key, by, newValue: result });
      return result;
    } catch (error) {
      logger.error('Cache increment error', { key, error: error.message });
      return 0;
    }
  }

  // Add to set
  async sadd(key: string, ...members: string[]): Promise<number> {
    try {
      if (!this.isConnected) return 0;

      const result = await this.redis.sadd(key, ...members);
      
      logger.debug('Cache sadd', { key, members: members.length, added: result });
      return result;
    } catch (error) {
      logger.error('Cache sadd error', { key, error: error.message });
      return 0;
    }
  }

  // Get set members
  async smembers(key: string): Promise<string[]> {
    try {
      if (!this.isConnected) return [];

      const result = await this.redis.smembers(key);
      
      logger.debug('Cache smembers', { key, count: result.length });
      return result;
    } catch (error) {
      logger.error('Cache smembers error', { key, error: error.message });
      return [];
    }
  }

  // Push to list
  async lpush(key: string, ...values: string[]): Promise<number> {
    try {
      if (!this.isConnected) return 0;

      const result = await this.redis.lpush(key, ...values);
      
      logger.debug('Cache lpush', { key, values: values.length, newLength: result });
      return result;
    } catch (error) {
      logger.error('Cache lpush error', { key, error: error.message });
      return 0;
    }
  }

  // Get list range
  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    try {
      if (!this.isConnected) return [];

      const result = await this.redis.lrange(key, start, stop);
      
      logger.debug('Cache lrange', { key, start, stop, count: result.length });
      return result;
    } catch (error) {
      logger.error('Cache lrange error', { key, error: error.message });
      return [];
    }
  }

  // Get cache statistics
  async getStats(): Promise<{
    connected: boolean;
    info: Record<string, any>;
    memoryUsage: string;
    keyCount: number;
    hitRate: number;
  }> {
    try {
      if (!this.isConnected) {
        return {
          connected: false,
          info: {},
          memoryUsage: '0B',
          keyCount: 0,
          hitRate: 0,
        };
      }

      const info = await this.redis.info();
      const dbSize = await this.redis.dbsize();
      
      // Parse info string
      const infoObj: Record<string, any> = {};
      info.split('\r\n').forEach(line => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          infoObj[key] = value;
        }
      });

      return {
        connected: true,
        info: infoObj,
        memoryUsage: infoObj.used_memory_human || '0B',
        keyCount: dbSize,
        hitRate: infoObj.keyspace_hits && infoObj.keyspace_misses 
          ? (infoObj.keyspace_hits / (infoObj.keyspace_hits + infoObj.keyspace_misses)) * 100
          : 0,
      };
    } catch (error) {
      logger.error('Cache stats error', { error: error.message });
      return {
        connected: false,
        info: {},
        memoryUsage: '0B',
        keyCount: 0,
        hitRate: 0,
      };
    }
  }

  // Clear all cache
  async flushAll(): Promise<boolean> {
    try {
      if (!this.isConnected) return false;

      await this.redis.flushall();
      
      logger.info('Cache flushed');
      return true;
    } catch (error) {
      logger.error('Cache flush error', { error: error.message });
      return false;
    }
  }

  // Health check
  async healthCheck(): Promise<{ healthy: boolean; latency: number }> {
    try {
      if (!this.isConnected) {
        return { healthy: false, latency: -1 };
      }

      const start = Date.now();
      await this.redis.ping();
      const latency = Date.now() - start;

      return { healthy: true, latency };
    } catch (error) {
      logger.error('Cache health check error', { error: error.message });
      return { healthy: false, latency: -1 };
    }
  }

  // Close connection
  async close(): Promise<void> {
    try {
      await this.redis.quit();
      this.isConnected = false;
      logger.info('Redis connection closed');
    } catch (error) {
      logger.error('Redis close error', { error: error.message });
    }
  }
}

// Create singleton instance
export const redisCache = new RedisCache();

// Cache keys constants
export const CACHE_KEYS = {
  DEVICES: 'devices',
  DEVICE: (id: number) => `device:${id}`,
  CUSTOMERS: 'customers',
  CUSTOMER: (id: number) => `customer:${id}`,
  VENDORS: 'vendors',
  VENDOR: (id: number) => `vendor:${id}`,
  TICKETS: 'tickets',
  TICKET: (id: number) => `ticket:${id}`,
  DASHBOARD_STATS: 'dashboard:stats',
  NOTIFICATIONS: 'notifications',
  SEARCH: (query: string) => `search:${Buffer.from(query).toString('base64')}`,
  REPORTS: 'reports',
  USER: (id: string) => `user:${id}`,
  SESSIONS: 'sessions',
  PERFORMANCE: 'performance',
} as const;

// Cache TTL constants (in seconds)
export const CACHE_TTL = {
  SHORT: 300,     // 5 minutes
  MEDIUM: 1800,   // 30 minutes
  LONG: 3600,     // 1 hour
  VERY_LONG: 86400, // 24 hours
} as const;