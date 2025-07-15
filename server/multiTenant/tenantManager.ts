import { logger } from '../utils/logger';
import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import { pool } from '../db';
import { nanoid } from 'nanoid';

// Tenant configuration
interface TenantConfig {
  id: string;
  name: string;
  domain: string;
  subdomain: string;
  status: 'active' | 'inactive' | 'suspended';
  plan: 'starter' | 'professional' | 'enterprise';
  settings: {
    maxUsers: number;
    maxDevices: number;
    maxStorage: number; // in MB
    features: string[];
    customBranding: boolean;
    apiAccess: boolean;
    advancedReporting: boolean;
    multiLanguage: boolean;
  };
  database: {
    host: string;
    port: number;
    name: string;
    username: string;
    password: string;
    ssl: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

// Tenant context for request isolation
interface TenantContext {
  tenantId: string;
  config: TenantConfig;
  dbConnection: any;
  user?: any;
}

// Tenant usage statistics
interface TenantUsage {
  tenantId: string;
  period: string;
  users: number;
  devices: number;
  storage: number;
  apiCalls: number;
  features: Record<string, number>;
  lastUpdated: Date;
}

// Tenant billing information
interface TenantBilling {
  tenantId: string;
  plan: string;
  monthlyFee: number;
  usage: {
    users: number;
    devices: number;
    storage: number;
    apiCalls: number;
  };
  limits: {
    users: number;
    devices: number;
    storage: number;
    apiCalls: number;
  };
  overageCharges: number;
  nextBillingDate: Date;
}

class TenantManager {
  private tenants: Map<string, TenantConfig> = new Map();
  private tenantByDomain: Map<string, string> = new Map();
  private tenantConnections: Map<string, any> = new Map();

  constructor() {
    this.loadTenants();
  }

  // Load tenants from database
  private async loadTenants(): Promise<void> {
    try {
      const result = await pool.query('SELECT * FROM tenants WHERE status = $1', ['active']);
      
      for (const row of result.rows) {
        const config: TenantConfig = {
          id: row.id,
          name: row.name,
          domain: row.domain,
          subdomain: row.subdomain,
          status: row.status,
          plan: row.plan,
          settings: JSON.parse(row.settings || '{}'),
          database: JSON.parse(row.database_config || '{}'),
          createdAt: new Date(row.created_at),
          updatedAt: new Date(row.updated_at),
          expiresAt: row.expires_at ? new Date(row.expires_at) : undefined,
        };

        this.tenants.set(config.id, config);
        this.tenantByDomain.set(config.domain, config.id);
        this.tenantByDomain.set(config.subdomain, config.id);
      }

      logger.info('Tenants loaded successfully', { count: this.tenants.size });
    } catch (error) {
      logger.error('Failed to load tenants', { error: error.message });
    }
  }

  // Create new tenant
  async createTenant(data: {
    name: string;
    domain: string;
    subdomain: string;
    plan: 'starter' | 'professional' | 'enterprise';
    adminEmail: string;
    adminPassword: string;
  }): Promise<TenantConfig> {
    const tenantId = nanoid(12);
    
    const planSettings = this.getPlanSettings(data.plan);
    
    const config: TenantConfig = {
      id: tenantId,
      name: data.name,
      domain: data.domain,
      subdomain: data.subdomain,
      status: 'active',
      plan: data.plan,
      settings: planSettings,
      database: {
        host: process.env.TENANT_DB_HOST || 'localhost',
        port: parseInt(process.env.TENANT_DB_PORT || '5432'),
        name: `tenant_${tenantId}`,
        username: `tenant_${tenantId}`,
        password: nanoid(32),
        ssl: process.env.NODE_ENV === 'production',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    try {
      // Create tenant database
      await this.createTenantDatabase(config);
      
      // Store tenant configuration
      await pool.query(
        `INSERT INTO tenants (id, name, domain, subdomain, status, plan, settings, database_config, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          config.id,
          config.name,
          config.domain,
          config.subdomain,
          config.status,
          config.plan,
          JSON.stringify(config.settings),
          JSON.stringify(config.database),
          config.createdAt,
          config.updatedAt,
        ]
      );

      // Create admin user for tenant
      await this.createTenantAdmin(config, data.adminEmail, data.adminPassword);

      // Update in-memory cache
      this.tenants.set(config.id, config);
      this.tenantByDomain.set(config.domain, config.id);
      this.tenantByDomain.set(config.subdomain, config.id);

      // Cache tenant configuration
      await redisCache.set(`tenant:${config.id}`, config, CACHE_TTL.VERY_LONG);

      logger.info('Tenant created successfully', {
        tenantId: config.id,
        name: config.name,
        domain: config.domain,
        plan: config.plan,
      });

      return config;
    } catch (error) {
      logger.error('Failed to create tenant', { error: error.message, tenantId });
      throw error;
    }
  }

  // Get tenant by ID
  async getTenant(tenantId: string): Promise<TenantConfig | null> {
    const cached = await redisCache.get<TenantConfig>(`tenant:${tenantId}`);
    if (cached) return cached;

    const config = this.tenants.get(tenantId);
    if (config) {
      await redisCache.set(`tenant:${tenantId}`, config, CACHE_TTL.VERY_LONG);
    }

    return config || null;
  }

  // Get tenant by domain
  async getTenantByDomain(domain: string): Promise<TenantConfig | null> {
    const tenantId = this.tenantByDomain.get(domain);
    if (!tenantId) return null;

    return await this.getTenant(tenantId);
  }

  // Get tenant context for request
  async getTenantContext(req: any): Promise<TenantContext | null> {
    let tenantId: string | null = null;

    // Try to get tenant from subdomain
    const host = req.get('host') || '';
    const subdomain = host.split('.')[0];
    
    if (subdomain && subdomain !== 'www') {
      tenantId = this.tenantByDomain.get(subdomain);
    }

    // Try to get tenant from domain
    if (!tenantId) {
      tenantId = this.tenantByDomain.get(host);
    }

    // Try to get tenant from header
    if (!tenantId) {
      tenantId = req.get('x-tenant-id');
    }

    // Try to get tenant from user session
    if (!tenantId && req.user?.tenantId) {
      tenantId = req.user.tenantId;
    }

    if (!tenantId) {
      return null;
    }

    const config = await this.getTenant(tenantId);
    if (!config) {
      return null;
    }

    // Get database connection for tenant
    const dbConnection = await this.getTenantConnection(tenantId);

    return {
      tenantId,
      config,
      dbConnection,
      user: req.user,
    };
  }

  // Get tenant database connection
  private async getTenantConnection(tenantId: string): Promise<any> {
    if (this.tenantConnections.has(tenantId)) {
      return this.tenantConnections.get(tenantId);
    }

    const config = await this.getTenant(tenantId);
    if (!config) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    try {
      // In a real implementation, this would create a connection to the tenant's database
      // For now, we'll use the same connection pool but with tenant-specific schema
      const connection = pool;
      this.tenantConnections.set(tenantId, connection);
      
      return connection;
    } catch (error) {
      logger.error('Failed to create tenant connection', { tenantId, error: error.message });
      throw error;
    }
  }

  // Update tenant configuration
  async updateTenant(tenantId: string, updates: Partial<TenantConfig>): Promise<TenantConfig> {
    const config = await this.getTenant(tenantId);
    if (!config) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    const updatedConfig = { ...config, ...updates, updatedAt: new Date() };

    try {
      await pool.query(
        `UPDATE tenants SET name = $1, domain = $2, subdomain = $3, status = $4, plan = $5, 
         settings = $6, database_config = $7, updated_at = $8 WHERE id = $9`,
        [
          updatedConfig.name,
          updatedConfig.domain,
          updatedConfig.subdomain,
          updatedConfig.status,
          updatedConfig.plan,
          JSON.stringify(updatedConfig.settings),
          JSON.stringify(updatedConfig.database),
          updatedConfig.updatedAt,
          tenantId,
        ]
      );

      // Update in-memory cache
      this.tenants.set(tenantId, updatedConfig);
      
      // Update domain mappings if changed
      if (updates.domain || updates.subdomain) {
        this.tenantByDomain.delete(config.domain);
        this.tenantByDomain.delete(config.subdomain);
        this.tenantByDomain.set(updatedConfig.domain, tenantId);
        this.tenantByDomain.set(updatedConfig.subdomain, tenantId);
      }

      // Update cache
      await redisCache.set(`tenant:${tenantId}`, updatedConfig, CACHE_TTL.VERY_LONG);

      logger.info('Tenant updated successfully', { tenantId, updates });
      return updatedConfig;
    } catch (error) {
      logger.error('Failed to update tenant', { tenantId, error: error.message });
      throw error;
    }
  }

  // Delete tenant
  async deleteTenant(tenantId: string): Promise<void> {
    const config = await this.getTenant(tenantId);
    if (!config) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    try {
      // Remove from database
      await pool.query('UPDATE tenants SET status = $1, updated_at = $2 WHERE id = $3', ['inactive', new Date(), tenantId]);

      // Remove from memory
      this.tenants.delete(tenantId);
      this.tenantByDomain.delete(config.domain);
      this.tenantByDomain.delete(config.subdomain);
      this.tenantConnections.delete(tenantId);

      // Remove from cache
      await redisCache.delete(`tenant:${tenantId}`);

      logger.info('Tenant deleted successfully', { tenantId });
    } catch (error) {
      logger.error('Failed to delete tenant', { tenantId, error: error.message });
      throw error;
    }
  }

  // Get tenant usage statistics
  async getTenantUsage(tenantId: string): Promise<TenantUsage> {
    const cacheKey = `tenant_usage:${tenantId}`;
    const cached = await redisCache.get<TenantUsage>(cacheKey);
    if (cached) return cached;

    const connection = await this.getTenantConnection(tenantId);
    
    try {
      // Get usage statistics from tenant database
      const [usersResult, devicesResult, storageResult] = await Promise.all([
        connection.query('SELECT COUNT(*) as count FROM users'),
        connection.query('SELECT COUNT(*) as count FROM devices'),
        connection.query('SELECT SUM(LENGTH(attachment_url)) as storage FROM agent_tickets WHERE attachment_url IS NOT NULL'),
      ]);

      const usage: TenantUsage = {
        tenantId,
        period: new Date().toISOString().slice(0, 7), // YYYY-MM
        users: parseInt(usersResult.rows[0]?.count || '0'),
        devices: parseInt(devicesResult.rows[0]?.count || '0'),
        storage: parseInt(storageResult.rows[0]?.storage || '0'),
        apiCalls: 0, // Would be tracked separately
        features: {},
        lastUpdated: new Date(),
      };

      await redisCache.set(cacheKey, usage, CACHE_TTL.MEDIUM);
      return usage;
    } catch (error) {
      logger.error('Failed to get tenant usage', { tenantId, error: error.message });
      throw error;
    }
  }

  // Get tenant billing information
  async getTenantBilling(tenantId: string): Promise<TenantBilling> {
    const config = await this.getTenant(tenantId);
    if (!config) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    const usage = await this.getTenantUsage(tenantId);
    const planPricing = this.getPlanPricing(config.plan);

    const billing: TenantBilling = {
      tenantId,
      plan: config.plan,
      monthlyFee: planPricing.monthlyFee,
      usage: {
        users: usage.users,
        devices: usage.devices,
        storage: usage.storage,
        apiCalls: usage.apiCalls,
      },
      limits: {
        users: config.settings.maxUsers,
        devices: config.settings.maxDevices,
        storage: config.settings.maxStorage,
        apiCalls: planPricing.apiCallsLimit,
      },
      overageCharges: this.calculateOverageCharges(usage, config.settings, planPricing),
      nextBillingDate: this.getNextBillingDate(),
    };

    return billing;
  }

  // Create tenant database
  private async createTenantDatabase(config: TenantConfig): Promise<void> {
    // In a real implementation, this would create a separate database
    // For now, we'll create tenant-specific tables with prefixes
    const tenantPrefix = `tenant_${config.id}`;
    
    try {
      // Create tenant-specific schema
      await pool.query(`CREATE SCHEMA IF NOT EXISTS ${tenantPrefix}`);
      
      // Create tenant tables (simplified for demo)
      const createTables = `
        CREATE TABLE IF NOT EXISTS ${tenantPrefix}.users (
          id VARCHAR PRIMARY KEY,
          email VARCHAR UNIQUE NOT NULL,
          password_hash VARCHAR NOT NULL,
          first_name VARCHAR,
          last_name VARCHAR,
          role VARCHAR NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS ${tenantPrefix}.devices (
          id VARCHAR PRIMARY KEY,
          customer_id VARCHAR NOT NULL,
          model VARCHAR NOT NULL,
          serial_number VARCHAR,
          issue_description TEXT,
          status VARCHAR NOT NULL,
          received_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS ${tenantPrefix}.customers (
          id VARCHAR PRIMARY KEY,
          name VARCHAR NOT NULL,
          email VARCHAR,
          company VARCHAR,
          phone VARCHAR,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `;

      await pool.query(createTables);
      
      logger.info('Tenant database created successfully', { tenantId: config.id });
    } catch (error) {
      logger.error('Failed to create tenant database', { tenantId: config.id, error: error.message });
      throw error;
    }
  }

  // Create tenant admin user
  private async createTenantAdmin(config: TenantConfig, email: string, password: string): Promise<void> {
    const tenantPrefix = `tenant_${config.id}`;
    
    try {
      // Hash password (in real implementation, use bcrypt)
      const passwordHash = Buffer.from(password).toString('base64');
      
      await pool.query(
        `INSERT INTO ${tenantPrefix}.users (id, email, password_hash, first_name, last_name, role)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [nanoid(12), email, passwordHash, 'Admin', 'User', 'admin']
      );

      logger.info('Tenant admin user created', { tenantId: config.id, email });
    } catch (error) {
      logger.error('Failed to create tenant admin', { tenantId: config.id, error: error.message });
      throw error;
    }
  }

  // Get plan settings
  private getPlanSettings(plan: string): TenantConfig['settings'] {
    switch (plan) {
      case 'starter':
        return {
          maxUsers: 5,
          maxDevices: 100,
          maxStorage: 1024, // 1GB
          features: ['basic_reporting', 'email_notifications'],
          customBranding: false,
          apiAccess: false,
          advancedReporting: false,
          multiLanguage: false,
        };
      case 'professional':
        return {
          maxUsers: 25,
          maxDevices: 1000,
          maxStorage: 10240, // 10GB
          features: ['basic_reporting', 'advanced_reporting', 'email_notifications', 'push_notifications', 'custom_branding'],
          customBranding: true,
          apiAccess: true,
          advancedReporting: true,
          multiLanguage: true,
        };
      case 'enterprise':
        return {
          maxUsers: -1, // Unlimited
          maxDevices: -1, // Unlimited
          maxStorage: -1, // Unlimited
          features: ['all'],
          customBranding: true,
          apiAccess: true,
          advancedReporting: true,
          multiLanguage: true,
        };
      default:
        return {
          maxUsers: 5,
          maxDevices: 100,
          maxStorage: 1024,
          features: ['basic_reporting'],
          customBranding: false,
          apiAccess: false,
          advancedReporting: false,
          multiLanguage: false,
        };
    }
  }

  // Get plan pricing
  private getPlanPricing(plan: string): { monthlyFee: number; apiCallsLimit: number } {
    switch (plan) {
      case 'starter':
        return { monthlyFee: 29, apiCallsLimit: 1000 };
      case 'professional':
        return { monthlyFee: 99, apiCallsLimit: 10000 };
      case 'enterprise':
        return { monthlyFee: 299, apiCallsLimit: -1 };
      default:
        return { monthlyFee: 29, apiCallsLimit: 1000 };
    }
  }

  // Calculate overage charges
  private calculateOverageCharges(usage: TenantUsage, settings: TenantConfig['settings'], pricing: { monthlyFee: number; apiCallsLimit: number }): number {
    let overage = 0;

    if (settings.maxUsers > 0 && usage.users > settings.maxUsers) {
      overage += (usage.users - settings.maxUsers) * 10; // $10 per extra user
    }

    if (settings.maxDevices > 0 && usage.devices > settings.maxDevices) {
      overage += (usage.devices - settings.maxDevices) * 0.5; // $0.50 per extra device
    }

    if (settings.maxStorage > 0 && usage.storage > settings.maxStorage) {
      const extraGB = Math.ceil((usage.storage - settings.maxStorage) / 1024);
      overage += extraGB * 2; // $2 per extra GB
    }

    return overage;
  }

  // Get next billing date
  private getNextBillingDate(): Date {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return nextMonth;
  }

  // List all tenants
  async listTenants(): Promise<TenantConfig[]> {
    return Array.from(this.tenants.values());
  }

  // Get tenant statistics
  async getTenantStats(): Promise<{
    totalTenants: number;
    activeTenants: number;
    tenantsByPlan: Record<string, number>;
    totalRevenue: number;
    avgDevicesPerTenant: number;
  }> {
    const tenants = Array.from(this.tenants.values());
    const activeTenants = tenants.filter(t => t.status === 'active');
    
    const tenantsByPlan = tenants.reduce((acc, tenant) => {
      acc[tenant.plan] = (acc[tenant.plan] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalRevenue = tenants.reduce((sum, tenant) => {
      const pricing = this.getPlanPricing(tenant.plan);
      return sum + pricing.monthlyFee;
    }, 0);

    // Calculate average devices per tenant
    let totalDevices = 0;
    for (const tenant of tenants) {
      try {
        const usage = await this.getTenantUsage(tenant.id);
        totalDevices += usage.devices;
      } catch (error) {
        // Skip if can't get usage
      }
    }
    
    const avgDevicesPerTenant = tenants.length > 0 ? totalDevices / tenants.length : 0;

    return {
      totalTenants: tenants.length,
      activeTenants: activeTenants.length,
      tenantsByPlan,
      totalRevenue,
      avgDevicesPerTenant,
    };
  }

  // Middleware for tenant isolation
  tenantMiddleware() {
    return async (req: any, res: any, next: any) => {
      try {
        const tenantContext = await this.getTenantContext(req);
        
        if (!tenantContext) {
          return res.status(400).json({ message: 'Tenant not found or not specified' });
        }

        if (tenantContext.config.status !== 'active') {
          return res.status(403).json({ message: 'Tenant account is not active' });
        }

        // Check if tenant has expired
        if (tenantContext.config.expiresAt && tenantContext.config.expiresAt < new Date()) {
          return res.status(403).json({ message: 'Tenant account has expired' });
        }

        // Attach tenant context to request
        req.tenant = tenantContext;
        next();
      } catch (error) {
        logger.error('Tenant middleware error', { error: error.message });
        res.status(500).json({ message: 'Internal server error' });
      }
    };
  }
}

// Create singleton instance
export const tenantManager = new TenantManager();

// Export types for use in other modules
export type { TenantConfig, TenantContext, TenantUsage, TenantBilling };