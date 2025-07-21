import {
  users,
  customers,
  vendors,
  devices,
  statusLogs,
  agentTickets,
  deliveries,
  tickets,
  internalNotes,
  apiKeys,
  systemSettings,
  auditLogs,
  type User,
  type UpsertUser,
  type Customer,
  type InsertCustomer,
  type Vendor,
  type InsertVendor,
  type Device,
  type InsertDevice,
  type DeviceWithRelations,
  type StatusLog,
  type InsertStatusLog,
  type AgentTicket,
  type InsertAgentTicket,
  type Delivery,
  type InsertDelivery,
  type Ticket,
  type InsertTicket,
  type InternalNote,
  type InsertInternalNote,
  type ApiKey,
  type InsertApiKey,
  type SystemSettings,
  type InsertSystemSettings,
  type UpdateDeviceStatus,
  type InsertFollowUpReminder,
  type AuditLog,
  type InsertAuditLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, like, and, or, count, asc, gte, ne, lte, isNull, isNotNull } from "drizzle-orm";
import { getCached, setCached, cacheKeys, invalidateDeviceCache, invalidateCustomerCache, invalidateVendorCache, invalidateProductCache, invalidateQuotationCache } from "./cache";
import { getBusinessDaysDifference } from "./utils/businessDays";
import { logger } from "./utils/logger";
import { AppError, DatabaseError, NotFoundError, ConflictError } from "./utils/errorHandler";

export interface IStorage {
  // User operations (mandatory for auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // User management operations
  getAllUsers(): Promise<User[]>;
  createUser(user: { email: string; firstName: string; lastName: string; password: string; role: string }): Promise<User>;
  updateUser(id: string, user: Partial<{ email: string; firstName: string; lastName: string; password: string; role: string }>): Promise<User>;
  deleteUser(id: string): Promise<boolean>;

  // Customer operations
  getCustomers(search?: string): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer>;
  deleteCustomer(id: number): Promise<boolean>;

  // Vendor operations
  getVendors(search?: string): Promise<Vendor[]>;
  getVendor(id: number): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor>;
  deleteVendor(id: number): Promise<boolean>;
  getVendorDeviceCounts(): Promise<Record<number, { total: number; returned: number }>>;

  // Device operations
  getDevices(search?: string, status?: string, userId?: string, userRole?: string): Promise<DeviceWithRelations[]>;
  getDevice(id: number, userId?: string, userRole?: string): Promise<DeviceWithRelations | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: number, device: Partial<InsertDevice>): Promise<Device>;
  updateDeviceStatus(update: UpdateDeviceStatus): Promise<Device>;
  deleteDevice(id: number, userId?: string, userRole?: string): Promise<boolean>;
  getDevicesByStatus(userId?: string, userRole?: string): Promise<{ status: string; count: number }[]>;
  getReplacementIssuedDevices(userId?: string, userRole?: string): Promise<DeviceWithRelations[]>;

  // Status log operations
  getStatusLogs(deviceId?: number): Promise<(StatusLog & { technician: User })[]>;
  createStatusLog(statusLog: InsertStatusLog): Promise<StatusLog>;

  // Agent ticket operations
  getAgentTickets(deviceId?: number): Promise<(AgentTicket & { createdBy: User; device: Device & { customer: Customer } })[]>;
  getAgentTicket(id: number): Promise<AgentTicket | undefined>;
  createAgentTicket(ticket: InsertAgentTicket): Promise<AgentTicket>;
  updateAgentTicket(id: number, ticket: Partial<InsertAgentTicket>): Promise<AgentTicket>;
  deleteAgentTicket(id: number): Promise<boolean>;

  // Delivery operations
  getDeliveries(deviceId?: number): Promise<(Delivery & { createdBy: User; device: Device & { customer: Customer } })[]>;
  getDelivery(id: number): Promise<Delivery | undefined>;
  createDelivery(delivery: InsertDelivery): Promise<Delivery>;
  updateDelivery(id: number, delivery: Partial<InsertDelivery>): Promise<Delivery>;
  deleteDelivery(id: number): Promise<boolean>;

  // Ticket operations
  getTickets(deviceId?: number): Promise<(Ticket & { createdBy: User; device: Device & { customer: Customer } })[]>;
  getTicket(id: number): Promise<Ticket | undefined>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: number, ticket: Partial<InsertTicket>): Promise<Ticket>;
  deleteTicket(id: number): Promise<boolean>;

  // Dashboard operations
  getRecentActivity(): Promise<any[]>;
  getStatusCounts(): Promise<{ status: string; count: number; description: string }[]>;
  getDelayedDevicesCount(): Promise<number>;
  getReplacementIssuedDevicesCount(): Promise<number>;
  getReplacementIssuedDevices(): Promise<DeviceWithRelations[]>;
  getTopReturnedModels(): Promise<{ model: string; brand: string; count: number }[]>;
  
  // Vendor performance operations
  getVendorPerformanceReport(): Promise<{
    vendorId: number;
    vendorName: string;
    totalDevices: number;
    totalTickets: number;
    averageProcessingDays: number;
    overdueTicketsCount: number;
    overduePercentage: number;
  }[]>;

  // Technician performance operations
  getTechnicianPerformanceReport(): Promise<{
    technicianId: string;
    technicianName: string;
    totalDevicesHandled: number;
    devicesDelivered: number;
    deliveryRate: number;
    averageProcessingDays: number;
    devicesInProgress: number;
    recentActivity: number;
  }[]>;

  // Notifications operations
  getNotifications(): Promise<{
    id: string;
    type: 'delayed_device' | 'overdue_ticket' | 'technician_overload';
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    deviceId?: number;
    ticketId?: number;
    technicianId?: string;
    createdAt: Date;
    actionUrl?: string;
  }[]>;

  // Internal notes operations
  getInternalNotes(deviceId: number): Promise<(InternalNote & { createdBy: User })[]>;
  createInternalNote(note: InsertInternalNote): Promise<InternalNote>;
  updateInternalNote(id: number, note: Partial<InsertInternalNote>): Promise<InternalNote>;
  deleteInternalNote(id: number): Promise<boolean>;

  // API Keys operations
  getApiKeys(userId: string): Promise<(ApiKey & { user: User })[]>;
  getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  updateApiKey(id: number, apiKey: Partial<InsertApiKey>): Promise<ApiKey>;
  updateApiKeyLastUsed(id: number): Promise<void>;
  deleteApiKey(id: number): Promise<boolean>;

  // System Settings operations
  getSystemSettings(): Promise<SystemSettings | undefined>;
  updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings>;

  // Global search operation
  globalSearch(query: string): Promise<{
    id: string;
    type: 'device' | 'customer' | 'ticket' | 'vendor';
    title: string;
    subtitle: string;
    description: string;
    url: string;
    metadata?: Record<string, any>;
    relevance: number;
    createdAt?: string;
    updatedAt?: string;
  }[]>;

  // CRM - Product operations
  getProducts(search?: string): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<boolean>;

  // CRM - Quotation operations
  getQuotations(search?: string): Promise<QuotationWithRelations[]>;
  getQuotation(id: number): Promise<QuotationWithRelations | undefined>;
  createQuotation(quotation: InsertQuotation): Promise<Quotation>;
  updateQuotation(id: number, quotation: Partial<InsertQuotation>): Promise<Quotation>;
  deleteQuotation(id: number): Promise<boolean>;

  // CRM - Quotation item operations
  getQuotationItems(quotationId: number): Promise<(QuotationItem & { product: Product })[]>;
  createQuotationItem(item: InsertQuotationItem): Promise<QuotationItem>;
  updateQuotationItem(id: number, item: Partial<InsertQuotationItem>): Promise<QuotationItem>;
  deleteQuotationItem(id: number): Promise<boolean>;

  // Sales Pipeline - Order operations
  getOrders(search?: string): Promise<OrderWithRelations[]>;
  getOrder(id: number): Promise<OrderWithRelations | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order>;
  deleteOrder(id: number): Promise<boolean>;
  convertQuotationToOrder(quotationId: number, userId: string): Promise<Order>;

  // Sales Pipeline - Order item operations
  getOrderItems(orderId: number): Promise<(OrderItem & { product: Product })[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;
  updateOrderItem(id: number, item: Partial<InsertOrderItem>): Promise<OrderItem>;
  deleteOrderItem(id: number): Promise<boolean>;

  // Sales Pipeline - Invoice operations
  getInvoices(search?: string): Promise<InvoiceWithRelations[]>;
  getInvoice(id: number): Promise<InvoiceWithRelations | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: number, invoice: Partial<InsertInvoice>): Promise<Invoice>;
  deleteInvoice(id: number): Promise<boolean>;
  generateInvoiceFromOrder(orderId: number, userId: string): Promise<Invoice>;

  // Sales Pipeline - Invoice item operations
  getInvoiceItems(invoiceId: number): Promise<(InvoiceItem & { product: Product })[]>;
  createInvoiceItem(item: InsertInvoiceItem): Promise<InvoiceItem>;
  updateInvoiceItem(id: number, item: Partial<InsertInvoiceItem>): Promise<InvoiceItem>;
  deleteInvoiceItem(id: number): Promise<boolean>;

  // CRM - Communication log operations
  getCommunicationLogs(customerId?: number, quotationId?: number): Promise<(CommunicationLog & { user: User })[]>;
  createCommunicationLog(log: InsertCommunicationLog): Promise<CommunicationLog>;
  updateCommunicationLog(id: number, log: Partial<InsertCommunicationLog>): Promise<CommunicationLog>;
  deleteCommunicationLog(id: number): Promise<boolean>;

  // Audit Log operations
  getAuditLogs(options?: { 
    userId?: string; 
    entity?: string; 
    action?: string; 
    limit?: number; 
    offset?: number; 
    startDate?: Date; 
    endDate?: Date; 
  }): Promise<AuditLog[]>;
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogsByEntity(entity: string, entityId: string): Promise<AuditLog[]>;
}



export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    } catch (error) {
      console.error("Error getting user:", error);
      return undefined;
    }
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      // First try to find existing user by email
      const [existingUser] = await db.select().from(users).where(eq(users.email, userData.email || ""));
      
      if (existingUser) {
        // Update existing user
        const [updatedUser] = await db
          .update(users)
          .set({
            firstName: userData.firstName,
            lastName: userData.lastName,
            role: userData.role,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingUser.id))
          .returning();
        return updatedUser;
      } else {
        // Insert new user
        const [newUser] = await db
          .insert(users)
          .values(userData)
          .returning();
        return newUser;
      }
    } catch (error) {
      console.error("Upsert error:", error);
      throw error;
    }
  }

  async getAllUsers(): Promise<User[]> {
    try {
      const allUsers = await db.select().from(users).orderBy(asc(users.createdAt));
      return allUsers;
    } catch (error) {
      console.error("Error getting all users:", error);
      return [];
    }
  }

  async createUser(userData: { email: string; firstName: string; lastName: string; password: string; role: string }): Promise<User> {
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const [user] = await db.insert(users).values({
      id: userId,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      password: userData.password, // In production, hash this password
      role: userData.role as "admin" | "technician" | "support",
    }).returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<{ email: string; firstName: string; lastName: string; password: string; role: string }>): Promise<User> {
    const updateData: any = {
      updatedAt: new Date(),
    };
    
    if (userData.email) updateData.email = userData.email;
    if (userData.firstName) updateData.firstName = userData.firstName;
    if (userData.lastName) updateData.lastName = userData.lastName;
    if (userData.password) updateData.password = userData.password;
    if (userData.role) updateData.role = userData.role as "admin" | "technician" | "support";
    
    const [user] = await db.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Customer operations
  async getCustomers(search?: string): Promise<Customer[]> {
    try {
      const cacheKey = search ? `${cacheKeys.CUSTOMERS}:${search}` : cacheKeys.CUSTOMERS;
      
      // Check cache first
      const cached = getCached<Customer[]>(cacheKey);
      if (cached) {
        logger.debug('Customers loaded from cache', { search, count: cached.length });
        return cached;
      }

      const query = db.select().from(customers);
      
      if (search) {
        query.where(
          or(
            like(customers.name, `%${search}%`),
            like(customers.email, `%${search}%`),
            like(customers.company, `%${search}%`)
          )
        );
      }
      
      const result = await query.orderBy(desc(customers.createdAt));
      
      // Cache the result
      setCached(cacheKey, result);
      logger.debug('Customers loaded from database', { search, count: result.length });
      
      return result;
    } catch (error) {
      logger.error("Error fetching customers", { error, search });
      throw new DatabaseError("Failed to fetch customers", error as Error);
    }
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    try {
      const [newCustomer] = await db.insert(customers).values(customer).returning();
      
      // Invalidate cache
      invalidateCustomerCache();
      
      logger.audit('Customer created', 'system', { 
        customerId: newCustomer.id, 
        name: newCustomer.name,
        email: newCustomer.email 
      });
      
      return newCustomer;
    } catch (error) {
      logger.error("Error creating customer", { error, customer });
      throw new DatabaseError("Failed to create customer", error as Error);
    }
  }

  async updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer> {
    console.log('Storage.updateCustomer - ID:', id);
    console.log('Storage.updateCustomer - Customer data:', customer);
    
    const updateData = { ...customer, updatedAt: new Date() };
    console.log('Storage.updateCustomer - Update data:', updateData);
    
    const [updatedCustomer] = await db
      .update(customers)
      .set(updateData)
      .where(eq(customers.id, id))
      .returning();
    
    console.log('Storage.updateCustomer - Updated customer:', updatedCustomer);
    
    if (!updatedCustomer) {
      throw new Error(`Customer with ID ${id} not found`);
    }
    
    return updatedCustomer;
  }

  async deleteCustomer(id: number): Promise<boolean> {
    const result = await db.delete(customers).where(eq(customers.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Vendor operations
  async getVendors(search?: string): Promise<Vendor[]> {
    try {
      let query = db.select().from(vendors);
      
      if (search) {
        query = query.where(
          or(
            ilike(vendors.name, `%${search}%`),
            ilike(vendors.contactEmail, `%${search}%`)
          )
        );
      }
      
      const result = await query.orderBy(vendors.name);
      return result;
    } catch (error) {
      console.error("Error fetching vendors:", error);
      return [];
    }
  }

  async getVendor(id: number): Promise<Vendor | undefined> {
    try {
      const [vendor] = await db.select().from(vendors).where(eq(vendors.id, id));
      return vendor;
    } catch (error) {
      console.error("Error fetching vendor:", error);
      return undefined;
    }
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const [newVendor] = await db.insert(vendors).values(vendor).returning();
    return newVendor;
  }

  async updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor> {
    const [updatedVendor] = await db
      .update(vendors)
      .set({ ...vendor, updatedAt: new Date() })
      .where(eq(vendors.id, id))
      .returning();
    return updatedVendor;
  }

  async deleteVendor(id: number): Promise<boolean> {
    const result = await db.delete(vendors).where(eq(vendors.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getVendorDeviceCounts(): Promise<Record<number, { total: number; returned: number }>> {
    try {
      // Get total device counts
      const totalResult = await db.select({
        vendorId: devices.vendorId,
        count: sql<number>`count(*)`.as('count')
      })
      .from(devices)
      .where(isNotNull(devices.vendorId))
      .groupBy(devices.vendorId);

      // Get returned device counts (delivered to customer)
      const returnedResult = await db.select({
        vendorId: devices.vendorId,
        count: sql<number>`count(*)`.as('count')
      })
      .from(devices)
      .where(and(
        isNotNull(devices.vendorId),
        eq(devices.status, 'delivered_to_customer')
      ))
      .groupBy(devices.vendorId);

      const counts: Record<number, { total: number; returned: number }> = {};
      
      // Initialize total counts
      totalResult.forEach(row => {
        if (row.vendorId) {
          counts[row.vendorId] = { total: row.count, returned: 0 };
        }
      });

      // Add returned counts
      returnedResult.forEach(row => {
        if (row.vendorId && counts[row.vendorId]) {
          counts[row.vendorId].returned = row.count;
        }
      });

      return counts;
    } catch (error) {
      console.error("Error fetching vendor device counts:", error);
      return {};
    }
  }

  // Device operations
  async getDevices(search?: string, status?: string, userId?: string, userRole?: string): Promise<DeviceWithRelations[]> {
    const query = db
      .select()
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(vendors, eq(devices.vendorId, vendors.id))
      .leftJoin(statusLogs, eq(devices.id, statusLogs.deviceId))
      .leftJoin(users, eq(statusLogs.technicianId, users.id));

    const conditions = [];
    
    // Role-based filtering
    if (userRole === 'technician' && userId) {
      // Technicians can only see devices assigned to them
      conditions.push(eq(devices.assignedTechnicianId, userId));
    }
    // Admin and Support can see all devices
    
    if (search) {
      conditions.push(
        or(
          like(devices.model, `%${search}%`),
          like(devices.serialNumber, `%${search}%`),
          like(customers.name, `%${search}%`),
          like(customers.company, `%${search}%`),
          like(vendors.name, `%${search}%`)
        )
      );
    }
    if (status) {
      conditions.push(eq(devices.status, status as any));
    }

    if (conditions.length > 0) {
      query.where(and(...conditions));
    }

    const results = await query.orderBy(desc(devices.updatedAt));
    
    // Group results by device
    const deviceMap = new Map<number, DeviceWithRelations>();
    
    for (const row of results) {
      const device = row.devices;
      const customer = row.customers;
      const vendor = row.vendors;
      const statusLog = row.status_logs;
      const technician = row.users;

      if (!deviceMap.has(device.id)) {
        // Get assigned technician info
        const assignedTechnician = device.assignedTechnicianId ? await this.getUser(device.assignedTechnicianId) : undefined;
        
        deviceMap.set(device.id, {
          ...device,
          customer: customer!,
          vendor: vendor || undefined,
          assignedTechnician,
          statusLogs: [],
          agentTickets: [],
          deliveries: [],
          tickets: [],
          internalNotes: [],
        });
      }

      const deviceEntry = deviceMap.get(device.id)!;
      if (statusLog && technician) {
        deviceEntry.statusLogs.push({
          ...statusLog,
          technician,
        });
      }
    }

    return Array.from(deviceMap.values());
  }

  async getDevice(id: number, userId?: string, userRole?: string): Promise<DeviceWithRelations | undefined> {
    const [device] = await db
      .select()
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(vendors, eq(devices.vendorId, vendors.id))
      .where(eq(devices.id, id));

    if (!device) return undefined;

    // Role-based access control
    if (userRole === 'technician' && userId) {
      // Technicians can only see devices assigned to them
      if (device.devices.assignedTechnicianId !== userId) {
        return undefined;
      }
    }
    // Admin and Support can see all devices

    const statusLogsData = await db
      .select()
      .from(statusLogs)
      .leftJoin(users, eq(statusLogs.technicianId, users.id))
      .where(eq(statusLogs.deviceId, id))
      .orderBy(desc(statusLogs.createdAt));

    const agentTicketsData = await db
      .select()
      .from(agentTickets)
      .leftJoin(users, eq(agentTickets.createdById, users.id))
      .where(eq(agentTickets.deviceId, id))
      .orderBy(desc(agentTickets.createdAt));

    const deliveriesData = await db
      .select()
      .from(deliveries)
      .leftJoin(users, eq(deliveries.createdById, users.id))
      .where(eq(deliveries.deviceId, id))
      .orderBy(desc(deliveries.createdAt));

    const ticketsData = await db
      .select()
      .from(tickets)
      .leftJoin(users, eq(tickets.createdById, users.id))
      .where(eq(tickets.deviceId, id))
      .orderBy(desc(tickets.createdAt));

    const internalNotesData = await db
      .select()
      .from(internalNotes)
      .leftJoin(users, eq(internalNotes.createdById, users.id))
      .where(eq(internalNotes.deviceId, id))
      .orderBy(desc(internalNotes.createdAt));

    // Get assigned technician
    const assignedTechnician = device.devices.assignedTechnicianId ? 
      await this.getUser(device.devices.assignedTechnicianId) : undefined;

    return {
      ...device.devices,
      customer: device.customers!,
      vendor: device.vendors || undefined,
      assignedTechnician,
      statusLogs: statusLogsData.map(row => ({
        ...row.status_logs,
        technician: row.users!,
      })),
      agentTickets: agentTicketsData.map(row => ({
        ...row.agent_tickets,
        createdBy: row.users!,
      })),
      deliveries: deliveriesData.map(row => ({
        ...row.deliveries,
        createdBy: row.users!,
      })),
      tickets: ticketsData.map(row => ({
        ...row.tickets,
        createdBy: row.users!,
      })),
      internalNotes: internalNotesData.map(row => ({
        ...row.internal_notes,
        createdBy: row.users!,
      })),
    };
  }

  async createDevice(device: InsertDevice): Promise<Device> {
    // Create initial status history entry
    const initialHistoryEntry = {
      status: device.status || "under_review",
      changedAt: new Date().toISOString(),
      changedBy: "System",
      notes: "Device registered"
    };

    const [newDevice] = await db.insert(devices).values({
      ...device,
      statusHistory: [initialHistoryEntry]
    }).returning();
    return newDevice;
  }

  async updateDevice(id: number, device: Partial<InsertDevice>): Promise<Device> {
    const [updatedDevice] = await db
      .update(devices)
      .set({ ...device, updatedAt: new Date() })
      .where(eq(devices.id, id))
      .returning();
    return updatedDevice;
  }

  async updateDeviceStatus(update: UpdateDeviceStatus): Promise<Device> {
    const { deviceId, newStatus, notes, technicianId } = update;
    
    // Get current device
    const [currentDevice] = await db
      .select()
      .from(devices)
      .where(eq(devices.id, deviceId));

    if (!currentDevice) {
      throw new Error("Device not found");
    }

    // Get technician info
    const [technician] = await db
      .select()
      .from(users)
      .where(eq(users.id, technicianId));

    const technicianName = technician ? `${technician.firstName} ${technician.lastName}` : technicianId;

    // Create new status history entry
    const newHistoryEntry = {
      status: newStatus,
      changedAt: new Date().toISOString(),
      changedBy: technicianName,
      notes: notes || undefined
    };

    // Get current status history and append new entry
    const currentHistory = Array.isArray(currentDevice.statusHistory) ? currentDevice.statusHistory : [];
    const updatedHistory = [...currentHistory, newHistoryEntry];

    // Update device status and status history
    const [updatedDevice] = await db
      .update(devices)
      .set({ 
        status: newStatus, 
        statusHistory: updatedHistory,
        updatedAt: new Date() 
      })
      .where(eq(devices.id, deviceId))
      .returning();

    // Create status log entry
    await this.createStatusLog({
      deviceId,
      oldStatus: currentDevice.status,
      newStatus,
      notes,
      technicianId,
    });

    return updatedDevice;
  }

  async deleteDevice(id: number, userId?: string, userRole?: string): Promise<boolean> {
    try {
      // Role-based access control
      if (userRole === 'technician' && userId) {
        // Technicians can only delete devices assigned to them
        const device = await this.getDevice(id, userId, userRole);
        if (!device) return false; // Access denied or device not found
      }
      if (userRole === 'support') {
        // Support cannot delete devices
        return false;
      }
      // Admin can delete any device
      
      // Delete related records first (foreign key constraints)
      await db.delete(deliveries).where(eq(deliveries.deviceId, id));
      await db.delete(agentTickets).where(eq(agentTickets.deviceId, id));
      await db.delete(statusLogs).where(eq(statusLogs.deviceId, id));
      
      // Then delete the device
      const result = await db.delete(devices).where(eq(devices.id, id));
      return (result.rowCount || 0) > 0;
    } catch (error) {
      console.error("Error deleting device:", error);
      throw error;
    }
  }

  async getDevicesByStatus(userId?: string, userRole?: string): Promise<{ status: string; count: number }[]> {
    let query = db
      .select({
        status: devices.status,
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(devices);

    // Role-based filtering
    if (userRole === 'technician' && userId) {
      query = query.where(eq(devices.assignedTechnicianId, userId));
    }
    // Admin and Support can see all devices

    const results = await query.groupBy(devices.status);

    return results;
  }

  // Status log operations
  async getStatusLogs(deviceId?: number): Promise<(StatusLog & { technician: User })[]> {
    const query = db
      .select()
      .from(statusLogs)
      .leftJoin(users, eq(statusLogs.technicianId, users.id));

    if (deviceId) {
      query.where(eq(statusLogs.deviceId, deviceId));
    }

    const results = await query.orderBy(desc(statusLogs.createdAt));
    
    return results.map(row => ({
      ...row.status_logs,
      technician: row.users!,
    }));
  }

  async createStatusLog(statusLog: InsertStatusLog): Promise<StatusLog> {
    const [newStatusLog] = await db.insert(statusLogs).values(statusLog).returning();
    return newStatusLog;
  }

  // Agent ticket operations
  async getAgentTickets(deviceId?: number): Promise<(AgentTicket & { createdBy: User; device: Device & { customer: Customer } })[]> {
    const query = db
      .select()
      .from(agentTickets)
      .leftJoin(users, eq(agentTickets.createdById, users.id))
      .leftJoin(devices, eq(agentTickets.deviceId, devices.id))
      .leftJoin(customers, eq(devices.customerId, customers.id));

    if (deviceId) {
      query.where(eq(agentTickets.deviceId, deviceId));
    }

    const results = await query.orderBy(desc(agentTickets.createdAt));
    
    return results.map(row => ({
      ...row.agent_tickets,
      createdBy: row.users!,
      device: {
        ...row.devices!,
        customer: row.customers!,
      },
    }));
  }

  async getAgentTicket(id: number): Promise<AgentTicket | undefined> {
    const [ticket] = await db.select().from(agentTickets).where(eq(agentTickets.id, id));
    return ticket;
  }

  async createAgentTicket(ticket: InsertAgentTicket): Promise<AgentTicket> {
    const [newTicket] = await db.insert(agentTickets).values(ticket).returning();
    return newTicket;
  }

  async updateAgentTicket(id: number, ticket: Partial<InsertAgentTicket>): Promise<AgentTicket> {
    const [updatedTicket] = await db
      .update(agentTickets)
      .set({ ...ticket, updatedAt: new Date() })
      .where(eq(agentTickets.id, id))
      .returning();
    return updatedTicket;
  }

  async deleteAgentTicket(id: number): Promise<boolean> {
    const result = await db.delete(agentTickets).where(eq(agentTickets.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Delivery operations
  async getDeliveries(deviceId?: number): Promise<(Delivery & { createdBy: User; device: Device & { customer: Customer } })[]> {
    // Get formal delivery records
    const deliveryQuery = db
      .select()
      .from(deliveries)
      .leftJoin(users, eq(deliveries.createdById, users.id))
      .leftJoin(devices, eq(deliveries.deviceId, devices.id))
      .leftJoin(customers, eq(devices.customerId, customers.id));

    if (deviceId) {
      deliveryQuery.where(eq(deliveries.deviceId, deviceId));
    }

    const deliveryResults = await deliveryQuery.orderBy(desc(deliveries.createdAt));
    
    const formalDeliveries = deliveryResults.map(row => ({
      ...row.deliveries,
      createdBy: row.users!,
      device: {
        ...row.devices!,
        customer: row.customers!,
      },
    }));

    // Get devices with "delivered_to_customer" status that don't have formal delivery records
    const devicesQuery = db
      .select()
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .where(eq(devices.status, "delivered_to_customer"));

    if (deviceId) {
      devicesQuery.where(eq(devices.id, deviceId));
    }

    const deviceResults = await devicesQuery.orderBy(desc(devices.updatedAt));
    
    // Filter out devices that already have formal delivery records
    const existingDeliveryDeviceIds = formalDeliveries.map(d => d.deviceId);
    const deliveredDevices = deviceResults
      .filter(row => !existingDeliveryDeviceIds.includes(row.devices!.id))
      .map(row => ({
        id: 0, // Pseudo ID for status-based deliveries
        deviceId: row.devices!.id,
        createdById: "system",
        recipientName: row.customers!.name,
        recipientPhone: row.customers!.phone || "",
        deliveryAddress: row.customers!.address || "",
        deliveryDate: row.devices!.updatedAt,
        deliveredDate: row.devices!.updatedAt,
        deliveredBy: "System Status Update",
        signature: null,
        notes: `Device marked as delivered via status update`,
        createdAt: row.devices!.updatedAt,
        updatedAt: row.devices!.updatedAt,
        createdBy: {
          id: "system",
          email: "system@example.com",
          firstName: "System",
          lastName: "Update",
          role: "system",
          profileImageUrl: null,
          password: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        device: {
          ...row.devices!,
          customer: row.customers!,
        },
      }));

    // Combine formal deliveries and status-based deliveries
    const allDeliveries = [...formalDeliveries, ...deliveredDevices];
    
    // Sort by most recent first
    return allDeliveries.sort((a, b) => 
      new Date(b.deliveredDate || b.createdAt).getTime() - 
      new Date(a.deliveredDate || a.createdAt).getTime()
    );
  }

  async getDelivery(id: number): Promise<Delivery | undefined> {
    const [delivery] = await db.select().from(deliveries).where(eq(deliveries.id, id));
    return delivery;
  }

  async createDelivery(delivery: InsertDelivery): Promise<Delivery> {
    const [newDelivery] = await db
      .insert(deliveries)
      .values({
        deviceId: delivery.deviceId,
        createdById: delivery.createdById,
        recipientName: delivery.recipientName,
        recipientPhone: delivery.recipientPhone,
        deliveryAddress: delivery.deliveryAddress,
        deliveryDate: delivery.deliveryDate,
        deliveredDate: delivery.deliveredDate,
        deliveredBy: delivery.deliveredBy,
        signature: delivery.signature,
        notes: delivery.notes,
      })
      .returning();
    return newDelivery;
  }

  async updateDelivery(id: number, delivery: Partial<InsertDelivery>): Promise<Delivery> {
    const [updatedDelivery] = await db
      .update(deliveries)
      .set(delivery)
      .where(eq(deliveries.id, id))
      .returning();
    return updatedDelivery;
  }

  async deleteDelivery(id: number): Promise<boolean> {
    const result = await db.delete(deliveries).where(eq(deliveries.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Dashboard operations
  async getRecentActivity(): Promise<any[]> {
    const recentStatusLogs = await db
      .select({
        type: sql<string>`'status_change'`,
        description: sql<string>`'Status updated for device ' || ${devices.model}`,
        timestamp: statusLogs.createdAt,
        user: users.firstName,
        deviceModel: devices.model,
        newStatus: statusLogs.newStatus,
      })
      .from(statusLogs)
      .leftJoin(devices, eq(statusLogs.deviceId, devices.id))
      .leftJoin(users, eq(statusLogs.technicianId, users.id))
      .orderBy(desc(statusLogs.createdAt))
      .limit(10);

    const recentTickets = await db
      .select({
        type: sql<string>`'ticket_created'`,
        description: sql<string>`'Agent ticket created for ' || ${agentTickets.subject}`,
        timestamp: agentTickets.createdAt,
        user: users.firstName,
        subject: agentTickets.subject,
      })
      .from(agentTickets)
      .leftJoin(users, eq(agentTickets.createdById, users.id))
      .orderBy(desc(agentTickets.createdAt))
      .limit(5);

    const recentDeliveries = await db
      .select({
        type: sql<string>`'delivery_made'`,
        description: sql<string>`'Device delivered to ' || ${customers.name}`,
        timestamp: deliveries.createdAt,
        user: users.firstName,
        customer: customers.name,
      })
      .from(deliveries)
      .leftJoin(devices, eq(deliveries.deviceId, devices.id))
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(users, eq(deliveries.createdById, users.id))
      .orderBy(desc(deliveries.createdAt))
      .limit(5);

    const allActivity = [...recentStatusLogs, ...recentTickets, ...recentDeliveries];
    return allActivity
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 10);
  }

  async getStatusCounts(): Promise<{ status: string; count: number; description: string }[]> {
    const counts = await db
      .select({
        status: devices.status,
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(devices)
      .groupBy(devices.status);

    const statusDescriptions = {
      under_review: "Devices awaiting initial assessment",
      repair_in_progress: "Currently being repaired",
      repaired_ready: "Ready for collection/delivery",
      sent_to_agent: "Sent to agent for processing",
      awaiting_replacement: "Waiting for replacement unit",
      replaced_ready: "Replacement ready for delivery",
      delivered_to_customer: "Successfully delivered to customer",
    };

    return counts.map(item => ({
      status: item.status,
      count: item.count,
      description: statusDescriptions[item.status] || "Unknown status",
    }));
  }

  // Use the optimized business days calculation
  private getBusinessDaysDifference = getBusinessDaysDifference;

  async getDelayedDevicesCount(): Promise<number> {
    const allDevices = await db
      .select({
        id: devices.id,
        updatedAt: devices.updatedAt,
      })
      .from(devices);

    const currentDate = new Date();
    let delayedCount = 0;

    for (const device of allDevices) {
      const businessDaysDiff = this.getBusinessDaysDifference(
        new Date(device.updatedAt),
        currentDate
      );
      
      if (businessDaysDiff > 10) {
        delayedCount++;
      }
    }

    return delayedCount;
  }

  async getReplacementIssuedDevicesCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(devices)
      .where(
        and(
          eq(devices.replacementIssued, true),
          ne(devices.status, 'delivered_to_customer'),
          ne(devices.status, 'archived')
        )
      );
    
    return result[0].count;
  }

  async getReplacementIssuedDevices(userId?: string, userRole?: string): Promise<DeviceWithRelations[]> {
    let query = db
      .select()
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(vendors, eq(devices.vendorId, vendors.id));

    // Build conditions
    const conditions = [
      eq(devices.replacementIssued, true),
      ne(devices.status, 'delivered_to_customer'),
      ne(devices.status, 'archived')
    ];

    // Role-based filtering
    if (userRole === 'technician' && userId) {
      conditions.push(eq(devices.assignedTechnicianId, userId));
    }
    // Admin and Support can see all devices
    
    const devicesWithRelations = await query
      .where(and(...conditions))
      .orderBy(desc(devices.createdAt));

    return devicesWithRelations.map(row => ({
      ...row.devices,
      customer: row.customers!,
      vendor: row.vendors || undefined,
      statusLogs: [],
      agentTickets: [],
      deliveries: [],
      tickets: [],
      internalNotes: [],
      assignedTechnician: undefined,
    }));
  }

  async getTopReturnedModels(): Promise<{ model: string; brand: string; count: number }[]> {
    // Calculate date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Get devices from the last 30 days that have been returned/delivered
    const returnedDevices = await db
      .select({
        model: devices.model,
        brand: devices.brand,
        receivedDate: devices.receivedDate,
        status: devices.status
      })
      .from(devices)
      .where(
        and(
          gte(devices.receivedDate, thirtyDaysAgo.toISOString()),
          eq(devices.status, 'delivered_to_customer')
        )
      );
    
    // Group by model and count occurrences
    const modelCounts = new Map<string, number>();
    
    returnedDevices.forEach(device => {
      const model = device.model || 'Unknown';
      const currentCount = modelCounts.get(model) || 0;
      modelCounts.set(model, currentCount + 1);
    });
    
    // Convert to array and sort by count descending
    const sortedModels = Array.from(modelCounts.entries())
      .map(([model, count]) => {
        // Find the brand from the returned devices
        const deviceWithBrand = returnedDevices.find(d => d.model === model);
        const brand = deviceWithBrand?.brand || model.split(/[-\s]/)[0] || 'Unknown';
        return { model, brand, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 models
    
    return sortedModels;
  }

  // Ticket operations
  async getTickets(deviceId?: number): Promise<(Ticket & { createdBy: User; device: Device & { customer: Customer } })[]> {
    const query = db
      .select({
        id: tickets.id,
        ticketNumber: tickets.ticketNumber,
        deviceId: tickets.deviceId,
        createdById: tickets.createdById,
        status: tickets.status,
        notes: tickets.notes,
        attachmentUrl: tickets.attachmentUrl,
        attachmentType: tickets.attachmentType,
        createdAt: tickets.createdAt,
        updatedAt: tickets.updatedAt,
        createdBy: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
          role: users.role,
        },
        device: {
          id: devices.id,
          model: devices.model,
          serialNumber: devices.serialNumber,
          status: devices.status,
          customer: {
            id: customers.id,
            name: customers.name,
            email: customers.email,
            phone: customers.phone,
            company: customers.company,
          },
        },
      })
      .from(tickets)
      .innerJoin(users, eq(tickets.createdById, users.id))
      .innerJoin(devices, eq(tickets.deviceId, devices.id))
      .innerJoin(customers, eq(devices.customerId, customers.id))
      .orderBy(desc(tickets.createdAt));

    const result = deviceId 
      ? await query.where(eq(tickets.deviceId, deviceId))
      : await query;

    return result.map(row => ({
      ...row,
      createdBy: {
        id: row.createdBy.id,
        firstName: row.createdBy.firstName,
        lastName: row.createdBy.lastName,
        email: row.createdBy.email,
        role: row.createdBy.role,
      },
      device: {
        ...row.device,
        customer: row.device.customer,
      },
    }));
  }

  async getTicket(id: number): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    return ticket;
  }

  async createTicket(ticket: InsertTicket): Promise<Ticket> {
    // Generate unique ticket number
    const ticketNumber = `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    
    const [newTicket] = await db
      .insert(tickets)
      .values({
        ...ticket,
        ticketNumber,
      })
      .returning();

    return newTicket;
  }

  async updateTicket(id: number, ticket: Partial<InsertTicket>): Promise<Ticket> {
    const [updatedTicket] = await db
      .update(tickets)
      .set({
        ...ticket,
        updatedAt: new Date(),
      })
      .where(eq(tickets.id, id))
      .returning();

    return updatedTicket;
  }

  async deleteTicket(id: number): Promise<boolean> {
    const result = await db.delete(tickets).where(eq(tickets.id, id));
    return result.rowCount > 0;
  }

  async getVendorPerformanceReport(): Promise<{
    vendorId: number;
    vendorName: string;
    totalDevices: number;
    totalTickets: number;
    averageProcessingDays: number;
    overdueTicketsCount: number;
    overduePercentage: number;
  }[]> {
    try {
      // Get all vendors with their devices and tickets
      const vendorData = await db
        .select({
          vendorId: vendors.id,
          vendorName: vendors.name,
          deviceId: devices.id,
          deviceReceivedDate: devices.receivedDate,
          deviceStatus: devices.status,
          ticketId: agentTickets.id,
          ticketCreatedAt: agentTickets.createdAt,
          ticketUpdatedAt: agentTickets.updatedAt,
        })
        .from(vendors)
        .leftJoin(devices, eq(vendors.id, devices.vendorId))
        .leftJoin(agentTickets, eq(devices.id, agentTickets.deviceId))
        .where(eq(vendors.isActive, true))
        .orderBy(vendors.name);

      // Group by vendor and calculate metrics
      const vendorMetrics = new Map<number, {
        vendorId: number;
        vendorName: string;
        deviceIds: Set<number>;
        ticketIds: Set<number>;
        processingTimes: number[];
        overdueTickets: number;
        totalTickets: number;
      }>();

      for (const row of vendorData) {
        if (!vendorMetrics.has(row.vendorId)) {
          vendorMetrics.set(row.vendorId, {
            vendorId: row.vendorId,
            vendorName: row.vendorName,
            deviceIds: new Set(),
            ticketIds: new Set(),
            processingTimes: [],
            overdueTickets: 0,
            totalTickets: 0,
          });
        }

        const vendor = vendorMetrics.get(row.vendorId)!;

        // Count devices
        if (row.deviceId) {
          vendor.deviceIds.add(row.deviceId);
          
          // Calculate processing time for delivered devices
          if (row.deviceStatus === 'delivered_to_customer' && row.deviceReceivedDate) {
            const receivedDate = new Date(row.deviceReceivedDate);
            const deliveredDate = new Date(); // For now, use current date - in real system, get actual delivery date
            const processingDays = Math.floor((deliveredDate.getTime() - receivedDate.getTime()) / (1000 * 60 * 60 * 24));
            vendor.processingTimes.push(processingDays);
          }
        }

        // Count tickets and calculate overdue
        if (row.ticketId) {
          vendor.ticketIds.add(row.ticketId);
          vendor.totalTickets++;
          
          // Check if ticket is overdue (more than 7 days old)
          if (row.ticketCreatedAt) {
            const ticketAge = Math.floor((new Date().getTime() - new Date(row.ticketCreatedAt).getTime()) / (1000 * 60 * 60 * 24));
            if (ticketAge > 7) {
              vendor.overdueTickets++;
            }
          }
        }
      }

      // Convert to final format
      const result = Array.from(vendorMetrics.values()).map(vendor => ({
        vendorId: vendor.vendorId,
        vendorName: vendor.vendorName,
        totalDevices: vendor.deviceIds.size,
        totalTickets: vendor.ticketIds.size,
        averageProcessingDays: vendor.processingTimes.length > 0 
          ? Math.round(vendor.processingTimes.reduce((sum, days) => sum + days, 0) / vendor.processingTimes.length)
          : 0,
        overdueTicketsCount: vendor.overdueTickets,
        overduePercentage: vendor.totalTickets > 0 
          ? Math.round((vendor.overdueTickets / vendor.totalTickets) * 100)
          : 0,
      }));

      return result;
    } catch (error) {
      console.error("Error fetching vendor performance report:", error);
      return [];
    }
  }

  async getTechnicianPerformanceReport(): Promise<{
    technicianId: string;
    technicianName: string;
    totalDevicesHandled: number;
    devicesDelivered: number;
    deliveryRate: number;
    averageProcessingDays: number;
    devicesInProgress: number;
    recentActivity: number;
  }[]> {
    try {
      // Get all technicians and their activities
      const technicianData = await db
        .select({
          technicianId: users.id,
          technicianName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`.as('technician_name'),
          deviceId: statusLogs.deviceId,
          deviceStatus: devices.status,
          deviceReceivedDate: devices.receivedDate,
          logCreatedAt: statusLogs.createdAt,
          logNewStatus: statusLogs.newStatus,
          isDelivered: sql<boolean>`${devices.status} = 'delivered_to_customer'`.as('is_delivered'),
        })
        .from(users)
        .leftJoin(statusLogs, eq(users.id, statusLogs.technicianId))
        .leftJoin(devices, eq(statusLogs.deviceId, devices.id))
        .where(or(eq(users.role, 'technician'), eq(users.role, 'admin')))
        .orderBy(users.firstName, users.lastName);

      // Group by technician and calculate metrics
      const technicianMetrics = new Map<string, {
        technicianId: string;
        technicianName: string;
        deviceIds: Set<number>;
        deliveredDevices: Set<number>;
        processingTimes: number[];
        inProgressDevices: Set<number>;
        recentActivityCount: number;
      }>();

      // Initialize all technicians
      const allTechnicians = await db
        .select({
          id: users.id,
          name: sql<string>`${users.firstName} || ' ' || ${users.lastName}`.as('name'),
        })
        .from(users)
        .where(or(eq(users.role, 'technician'), eq(users.role, 'admin')));

      for (const tech of allTechnicians) {
        technicianMetrics.set(tech.id, {
          technicianId: tech.id,
          technicianName: tech.name,
          deviceIds: new Set(),
          deliveredDevices: new Set(),
          processingTimes: [],
          inProgressDevices: new Set(),
          recentActivityCount: 0,
        });
      }

      // Process the data
      for (const row of technicianData) {
        if (!row.technicianId) continue;

        const technician = technicianMetrics.get(row.technicianId);
        if (!technician) continue;

        if (row.deviceId) {
          // Count devices handled
          technician.deviceIds.add(row.deviceId);

          // Count delivered devices
          if (row.isDelivered) {
            technician.deliveredDevices.add(row.deviceId);
          }

          // Calculate processing times for delivered devices
          if (row.isDelivered && row.deviceReceivedDate) {
            const receivedDate = new Date(row.deviceReceivedDate);
            const currentDate = new Date();
            const processingDays = this.getBusinessDaysDifference(receivedDate, currentDate);
            technician.processingTimes.push(processingDays);
          }

          // Count in-progress devices
          if (row.deviceStatus && row.deviceStatus !== 'delivered_to_customer') {
            technician.inProgressDevices.add(row.deviceId);
          }

          // Count recent activity (last 30 days)
          if (row.logCreatedAt) {
            const logDate = new Date(row.logCreatedAt);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            if (logDate >= thirtyDaysAgo) {
              technician.recentActivityCount++;
            }
          }
        }
      }

      // Convert to final format
      const result = Array.from(technicianMetrics.values()).map(technician => {
        const deliveryRate = technician.deviceIds.size > 0 
          ? Math.round((technician.deliveredDevices.size / technician.deviceIds.size) * 100)
          : 0;

        const averageProcessingDays = technician.processingTimes.length > 0 
          ? Math.round(technician.processingTimes.reduce((sum, days) => sum + days, 0) / technician.processingTimes.length)
          : 0;

        return {
          technicianId: technician.technicianId,
          technicianName: technician.technicianName,
          totalDevicesHandled: technician.deviceIds.size,
          devicesDelivered: technician.deliveredDevices.size,
          deliveryRate,
          averageProcessingDays,
          devicesInProgress: technician.inProgressDevices.size,
          recentActivity: technician.recentActivityCount,
        };
      });

      // Sort by total devices handled (descending)
      return result.sort((a, b) => b.totalDevicesHandled - a.totalDevicesHandled);
    } catch (error) {
      console.error("Error fetching technician performance report:", error);
      return [];
    }
  }

  async getNotifications(): Promise<{
    id: string;
    type: 'delayed_device' | 'overdue_ticket' | 'technician_overload';
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    deviceId?: number;
    ticketId?: number;
    technicianId?: string;
    createdAt: Date;
    actionUrl?: string;
  }[]> {
    try {
      const notifications: any[] = [];
      const now = new Date();

      // 1. Check for delayed devices (no status update for more than 10 business days)
      const delayedDevices = await db
        .select({
          id: devices.id,
          serialNumber: devices.serialNumber,
          model: devices.model,
          status: devices.status,
          receivedDate: devices.receivedDate,
          updatedAt: devices.updatedAt,
          customerName: customers.name,
        })
        .from(devices)
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(and(
          sql`${devices.status} != 'delivered_to_customer'`,
          gte(devices.receivedDate, sql`NOW() - INTERVAL '60 days'`) // Only check recent devices
        ));

      for (const device of delayedDevices) {
        const lastUpdateDate = new Date(device.updatedAt || device.receivedDate);
        const businessDaysStale = this.getBusinessDaysDifference(lastUpdateDate, now);
        
        if (businessDaysStale > 10) {
          notifications.push({
            id: `delayed_device_${device.id}`,
            type: 'delayed_device',
            title: 'Device Status Update Overdue',
            description: `${device.model} (${device.serialNumber}) from ${device.customerName} has no status update for ${businessDaysStale} business days`,
            priority: businessDaysStale > 20 ? 'high' : businessDaysStale > 15 ? 'medium' : 'low',
            deviceId: device.id,
            createdAt: now,
            actionUrl: `/devices/${device.id}`,
          });
        }
      }

      // 2. Check for overdue tickets (open tickets created more than 7 days ago)
      const overdueTickets = await db
        .select({
          id: agentTickets.id,
          subject: agentTickets.subject,
          priority: agentTickets.priority,
          status: agentTickets.status,
          createdAt: agentTickets.createdAt,
          deviceId: agentTickets.deviceId,
          deviceModel: devices.model,
          deviceSerial: devices.serialNumber,
          customerName: customers.name,
        })
        .from(agentTickets)
        .leftJoin(devices, eq(agentTickets.deviceId, devices.id))
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(and(
          sql`${agentTickets.status} = 'open'`,
          sql`${agentTickets.createdAt} < NOW() - INTERVAL '7 days'`
        ));

      for (const ticket of overdueTickets) {
        const daysOld = Math.floor((now.getTime() - new Date(ticket.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        notifications.push({
          id: `overdue_ticket_${ticket.id}`,
          type: 'overdue_ticket',
          title: 'Overdue Agent Ticket',
          description: `Ticket "${ticket.subject}" for ${ticket.deviceModel} (${ticket.deviceSerial}) has been open for ${daysOld} days`,
          priority: daysOld > 14 ? 'high' : daysOld > 10 ? 'medium' : 'low',
          deviceId: ticket.deviceId,
          ticketId: ticket.id,
          createdAt: now,
          actionUrl: `/devices/${ticket.deviceId}`,
        });
      }

      // 3. Check for technician overload (more than 5 devices in "Repair In Progress")
      const technicianWorkload = await db
        .select({
          technicianId: users.id,
          technicianName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
          deviceCount: sql<number>`COUNT(DISTINCT ${devices.id})`,
        })
        .from(users)
        .leftJoin(statusLogs, eq(users.id, statusLogs.technicianId))
        .leftJoin(devices, eq(statusLogs.deviceId, devices.id))
        .where(and(
          or(eq(users.role, 'technician'), eq(users.role, 'admin')),
          eq(devices.status, 'repair_in_progress')
        ))
        .groupBy(users.id, users.firstName, users.lastName)
        .having(sql`COUNT(DISTINCT ${devices.id}) > 5`);

      for (const technician of technicianWorkload) {
        notifications.push({
          id: `technician_overload_${technician.technicianId}`,
          type: 'technician_overload',
          title: 'Technician Workload Alert',
          description: `${technician.technicianName} has ${technician.deviceCount} devices in "Repair In Progress" status`,
          priority: technician.deviceCount > 10 ? 'high' : technician.deviceCount > 7 ? 'medium' : 'low',
          technicianId: technician.technicianId,
          createdAt: now,
          actionUrl: `/reports?tab=technicians`,
        });
      }

      // Sort notifications by priority (high > medium > low) and creation date
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      notifications.sort((a, b) => {
        const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      return notifications;
    } catch (error) {
      console.error("Error fetching notifications:", error);
      return [];
    }
  }

  // Internal notes operations
  async getInternalNotes(deviceId: number): Promise<(InternalNote & { createdBy: User })[]> {
    try {
      const notes = await db
        .select({
          id: internalNotes.id,
          deviceId: internalNotes.deviceId,
          content: internalNotes.content,
          priority: internalNotes.priority,
          attachmentUrl: internalNotes.attachmentUrl,
          attachmentType: internalNotes.attachmentType,
          attachmentName: internalNotes.attachmentName,
          createdById: internalNotes.createdById,
          createdAt: internalNotes.createdAt,
          createdBy: {
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            role: users.role,
          },
        })
        .from(internalNotes)
        .leftJoin(users, eq(internalNotes.createdById, users.id))
        .where(eq(internalNotes.deviceId, deviceId))
        .orderBy(desc(internalNotes.createdAt));

      return notes as (InternalNote & { createdBy: User })[];
    } catch (error) {
      console.error("Error fetching internal notes:", error);
      return [];
    }
  }

  async createInternalNote(note: InsertInternalNote): Promise<InternalNote> {
    try {
      const [newNote] = await db
        .insert(internalNotes)
        .values(note)
        .returning();
      return newNote;
    } catch (error) {
      console.error("Error creating internal note:", error);
      throw error;
    }
  }

  async updateInternalNote(id: number, note: Partial<InsertInternalNote>): Promise<InternalNote> {
    try {
      const [updatedNote] = await db
        .update(internalNotes)
        .set(note)
        .where(eq(internalNotes.id, id))
        .returning();
      return updatedNote;
    } catch (error) {
      console.error("Error updating internal note:", error);
      throw error;
    }
  }

  async deleteInternalNote(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(internalNotes)
        .where(eq(internalNotes.id, id))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error("Error deleting internal note:", error);
      return false;
    }
  }

  // API Keys operations
  async getApiKeys(userId: string): Promise<(ApiKey & { user: User })[]> {
    try {
      const keys = await db
        .select({
          id: apiKeys.id,
          name: apiKeys.name,
          keyHash: apiKeys.keyHash,
          keyPrefix: apiKeys.keyPrefix,
          userId: apiKeys.userId,
          permissions: apiKeys.permissions,
          isActive: apiKeys.isActive,
          lastUsed: apiKeys.lastUsed,
          expiresAt: apiKeys.expiresAt,
          createdAt: apiKeys.createdAt,
          updatedAt: apiKeys.updatedAt,
          user: {
            id: users.id,
            email: users.email,
            firstName: users.firstName,
            lastName: users.lastName,
            role: users.role,
            profileImageUrl: users.profileImageUrl,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
          },
        })
        .from(apiKeys)
        .leftJoin(users, eq(apiKeys.userId, users.id))
        .where(eq(apiKeys.userId, userId))
        .orderBy(desc(apiKeys.createdAt));

      return keys as (ApiKey & { user: User })[];
    } catch (error) {
      console.error('Error getting API keys:', error);
      return [];
    }
  }

  async getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined> {
    try {
      const [key] = await db
        .select()
        .from(apiKeys)
        .where(eq(apiKeys.keyHash, keyHash))
        .limit(1);
      return key;
    } catch (error) {
      console.error('Error getting API key by hash:', error);
      return undefined;
    }
  }

  async createApiKey(apiKey: InsertApiKey): Promise<ApiKey> {
    const [key] = await db
      .insert(apiKeys)
      .values(apiKey)
      .returning();
    return key;
  }

  async updateApiKey(id: number, apiKey: Partial<InsertApiKey>): Promise<ApiKey> {
    const [key] = await db
      .update(apiKeys)
      .set({ ...apiKey, updatedAt: new Date() })
      .where(eq(apiKeys.id, id))
      .returning();
    return key;
  }

  async updateApiKeyLastUsed(id: number): Promise<void> {
    await db
      .update(apiKeys)
      .set({ lastUsed: new Date() })
      .where(eq(apiKeys.id, id));
  }

  async deleteApiKey(id: number): Promise<boolean> {
    try {
      const [deleted] = await db
        .delete(apiKeys)
        .where(eq(apiKeys.id, id))
        .returning();
      return !!deleted;
    } catch (error) {
      console.error('Error deleting API key:', error);
      return false;
    }
  }

  // System Settings operations
  async getSystemSettings(): Promise<SystemSettings | undefined> {
    try {
      const [settings] = await db
        .select()
        .from(systemSettings)
        .limit(1);
      return settings;
    } catch (error) {
      console.error('Error getting system settings:', error);
      return undefined;
    }
  }

  async updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    try {
      // Check if settings exist
      const existing = await this.getSystemSettings();
      
      if (existing) {
        // Update existing settings
        const [updated] = await db
          .update(systemSettings)
          .set({ ...settings, updatedAt: new Date() })
          .where(eq(systemSettings.id, existing.id))
          .returning();
        return updated;
      } else {
        // Create new settings
        const [created] = await db
          .insert(systemSettings)
          .values(settings)
          .returning();
        return created;
      }
    } catch (error) {
      console.error('Error updating system settings:', error);
      throw error;
    }
  }

  // Global search implementation
  async globalSearch(query: string): Promise<{
    id: string;
    type: 'device' | 'customer' | 'ticket' | 'vendor';
    title: string;
    subtitle: string;
    description: string;
    url: string;
    metadata?: Record<string, any>;
    relevance: number;
    createdAt?: string;
    updatedAt?: string;
  }[]> {
    try {
      const results: any[] = [];
      const searchTerm = `%${query.toLowerCase()}%`;

      // Search devices
      const deviceResults = await db
        .select({
          id: devices.id,
          serialNumber: devices.serialNumber,
          model: devices.model,
          brand: devices.brand,
          status: devices.status,
          createdAt: devices.createdAt,
          updatedAt: devices.updatedAt,
          customerName: customers.name,
          customerEmail: customers.email,
        })
        .from(devices)
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(or(
          like(sql`LOWER(${devices.serialNumber})`, searchTerm),
          like(sql`LOWER(${devices.model})`, searchTerm),
          like(sql`LOWER(${devices.brand})`, searchTerm),
          like(sql`LOWER(${customers.name})`, searchTerm)
        ))
        .limit(10);

      for (const device of deviceResults) {
        results.push({
          id: `device_${device.id}`,
          type: 'device',
          title: `${device.brand} ${device.model}`,
          subtitle: device.serialNumber,
          description: `Status: ${device.status} | Customer: ${device.customerName}`,
          url: `/devices/${device.id}`,
          metadata: {
            deviceId: device.id,
            serialNumber: device.serialNumber,
            model: device.model,
            brand: device.brand,
            status: device.status,
            customerName: device.customerName,
            customerEmail: device.customerEmail,
          },
          relevance: this.calculateRelevance(query, `${device.brand} ${device.model} ${device.serialNumber}`),
          createdAt: device.createdAt.toISOString(),
          updatedAt: device.updatedAt?.toISOString(),
        });
      }

      // Search customers
      const customerResults = await db
        .select({
          id: customers.id,
          name: customers.name,
          email: customers.email,
          company: customers.company,
          phone: customers.phone,
          createdAt: customers.createdAt,
          updatedAt: customers.updatedAt,
        })
        .from(customers)
        .where(or(
          like(sql`LOWER(${customers.name})`, searchTerm),
          like(sql`LOWER(${customers.email})`, searchTerm),
          like(sql`LOWER(${customers.company})`, searchTerm),
          like(sql`LOWER(${customers.phone})`, searchTerm)
        ))
        .limit(10);

      for (const customer of customerResults) {
        results.push({
          id: `customer_${customer.id}`,
          type: 'customer',
          title: customer.name,
          subtitle: customer.email,
          description: `Company: ${customer.company || 'N/A'} | Phone: ${customer.phone || 'N/A'}`,
          url: `/customers/${customer.id}`,
          metadata: {
            customerId: customer.id,
            name: customer.name,
            email: customer.email,
            company: customer.company,
            phone: customer.phone,
          },
          relevance: this.calculateRelevance(query, `${customer.name} ${customer.email} ${customer.company || ''}`),
          createdAt: customer.createdAt.toISOString(),
          updatedAt: customer.updatedAt?.toISOString(),
        });
      }

      // Search agent tickets
      const ticketResults = await db
        .select({
          id: agentTickets.id,
          subject: agentTickets.subject,
          priority: agentTickets.priority,
          status: agentTickets.status,
          createdAt: agentTickets.createdAt,
          updatedAt: agentTickets.updatedAt,
          deviceModel: devices.model,
          deviceSerial: devices.serialNumber,
          customerName: customers.name,
        })
        .from(agentTickets)
        .leftJoin(devices, eq(agentTickets.deviceId, devices.id))
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(or(
          like(sql`LOWER(${agentTickets.subject})`, searchTerm),
          like(sql`LOWER(${devices.model})`, searchTerm),
          like(sql`LOWER(${devices.serialNumber})`, searchTerm),
          like(sql`LOWER(${customers.name})`, searchTerm)
        ))
        .limit(10);

      for (const ticket of ticketResults) {
        results.push({
          id: `ticket_${ticket.id}`,
          type: 'ticket',
          title: ticket.subject,
          subtitle: `${ticket.deviceModel} (${ticket.deviceSerial})`,
          description: `Priority: ${ticket.priority} | Status: ${ticket.status} | Customer: ${ticket.customerName}`,
          url: `/agent-tickets/${ticket.id}`,
          metadata: {
            ticketId: ticket.id,
            subject: ticket.subject,
            priority: ticket.priority,
            status: ticket.status,
            deviceModel: ticket.deviceModel,
            deviceSerial: ticket.deviceSerial,
            customerName: ticket.customerName,
          },
          relevance: this.calculateRelevance(query, `${ticket.subject} ${ticket.deviceModel} ${ticket.deviceSerial}`),
          createdAt: ticket.createdAt.toISOString(),
          updatedAt: ticket.updatedAt?.toISOString(),
        });
      }

      // Search vendors
      const vendorResults = await db
        .select({
          id: vendors.id,
          name: vendors.name,
          email: vendors.email,
          phone: vendors.phone,
          website: vendors.website,
          createdAt: vendors.createdAt,
          updatedAt: vendors.updatedAt,
        })
        .from(vendors)
        .where(or(
          like(sql`LOWER(${vendors.name})`, searchTerm),
          like(sql`LOWER(${vendors.email})`, searchTerm),
          like(sql`LOWER(${vendors.phone})`, searchTerm)
        ))
        .limit(10);

      for (const vendor of vendorResults) {
        results.push({
          id: `vendor_${vendor.id}`,
          type: 'vendor',
          title: vendor.name,
          subtitle: vendor.email,
          description: `Phone: ${vendor.phone || 'N/A'} | Website: ${vendor.website || 'N/A'}`,
          url: `/vendors/${vendor.id}`,
          metadata: {
            vendorId: vendor.id,
            name: vendor.name,
            email: vendor.email,
            phone: vendor.phone,
            website: vendor.website,
          },
          relevance: this.calculateRelevance(query, `${vendor.name} ${vendor.email || ''}`),
          createdAt: vendor.createdAt.toISOString(),
          updatedAt: vendor.updatedAt?.toISOString(),
        });
      }

      // Sort by relevance
      results.sort((a, b) => b.relevance - a.relevance);

      return results;
    } catch (error) {
      logger.error("Error performing global search", { error, query });
      throw new DatabaseError("Failed to perform global search", error as Error);
    }
  }

  // Calculate search relevance score
  private calculateRelevance(query: string, text: string): number {
    const queryLower = query.toLowerCase();
    const textLower = text.toLowerCase();
    
    // Exact match gets highest score
    if (textLower.includes(queryLower)) {
      return 10;
    }
    
    // Check for partial matches
    const queryWords = queryLower.split(' ').filter(word => word.length > 0);
    let score = 0;
    
    for (const word of queryWords) {
      if (textLower.includes(word)) {
        score += 5;
      }
    }
    
    return score;
  }

  // CRM - Product operations
  async getProducts(search?: string): Promise<Product[]> {
    try {
      const cacheKey = cacheKeys.products(search);
      let productsList = await getCached<Product[]>(cacheKey);
      
      if (!productsList) {
        const query = db.select().from(products);
        if (search) {
          query.where(
            or(
              like(products.name, `%${search}%`),
              like(products.sku, `%${search}%`),
              like(products.brand, `%${search}%`)
            )
          );
        }
        productsList = await query.orderBy(asc(products.name));
        await setCached(cacheKey, productsList, 300); // 5 minutes
      }
      
      logger.debug('Products loaded', { search, count: productsList.length });
      return productsList;
    } catch (error) {
      logger.error('Error loading products', { error });
      throw new DatabaseError('Failed to load products');
    }
  }

  async getProduct(id: number): Promise<Product | undefined> {
    try {
      const [product] = await db.select().from(products).where(eq(products.id, id));
      return product;
    } catch (error) {
      logger.error('Error loading product', { id, error });
      throw new DatabaseError('Failed to load product');
    }
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    try {
      // Convert numeric fields to strings for the database
      const productData = {
        ...product,
        price: product.price?.toString() || '0',
        costPrice: product.costPrice?.toString() || null,
      };
      
      const [newProduct] = await db.insert(products).values(productData).returning();
      invalidateProductCache();
      logger.info('Product created', { id: newProduct.id, name: newProduct.name });
      return newProduct;
    } catch (error) {
      logger.error('Error creating product', { error });
      throw new DatabaseError('Failed to create product');
    }
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product> {
    try {
      const [updatedProduct] = await db.update(products).set(product).where(eq(products.id, id)).returning();
      if (!updatedProduct) {
        throw new NotFoundError('Product not found');
      }
      invalidateProductCache();
      logger.info('Product updated', { id, name: updatedProduct.name });
      return updatedProduct;
    } catch (error) {
      logger.error('Error updating product', { id, error });
      throw new DatabaseError('Failed to update product');
    }
  }

  async deleteProduct(id: number): Promise<boolean> {
    try {
      const result = await db.delete(products).where(eq(products.id, id));
      invalidateProductCache();
      logger.info('Product deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting product', { id, error });
      throw new DatabaseError('Failed to delete product');
    }
  }

  // CRM - Quotation operations
  async getQuotations(search?: string): Promise<QuotationWithRelations[]> {
    try {
      const cacheKey = cacheKeys.quotations(search);
      let quotationsList = await getCached<QuotationWithRelations[]>(cacheKey);
      
      if (!quotationsList) {
        const query = db.select({
          id: quotations.id,
          quotationNumber: quotations.quotationNumber,
          customerId: quotations.customerId,
          status: quotations.status,
          totalAmount: quotations.totalAmount,
          discountAmount: quotations.discountAmount,
          taxRate: quotations.taxRate,
          validityPeriod: quotations.validityPeriod,
          paymentTerms: quotations.paymentTerms,
          notes: quotations.notes,
          createdById: quotations.createdById,
          createdAt: quotations.createdAt,
          updatedAt: quotations.updatedAt,
          customer: customers,
          createdBy: users,
        })
        .from(quotations)
        .leftJoin(customers, eq(quotations.customerId, customers.id))
        .leftJoin(users, eq(quotations.createdById, users.id));
        
        if (search) {
          query.where(
            or(
              like(quotations.quotationNumber, `%${search}%`),
              like(customers.name, `%${search}%`),
              like(customers.email, `%${search}%`)
            )
          );
        }
        
        const results = await query.orderBy(desc(quotations.createdAt));
        
        // Get items for each quotation
        quotationsList = await Promise.all(results.map(async (quotation) => {
          try {
            const items = await this.getQuotationItems(quotation.id);
            return {
              ...quotation,
              items,
              communicationLogs: [],
              followUpReminders: [],
            };
          } catch (error) {
            logger.error('Error loading quotation items', { quotationId: quotation.id, error });
            return {
              ...quotation,
              items: [],
              communicationLogs: [],
              followUpReminders: [],
            };
          }
        }));
        
        await setCached(cacheKey, quotationsList, 300);
      }
      
      logger.debug('Quotations loaded', { search, count: quotationsList.length });
      return quotationsList;
    } catch (error) {
      logger.error('Error loading quotations', { error });
      throw new DatabaseError('Failed to load quotations');
    }
  }

  async getQuotation(id: number): Promise<QuotationWithRelations | undefined> {
    try {
      const [quotation] = await db.select({
        id: quotations.id,
        quotationNumber: quotations.quotationNumber,
        customerId: quotations.customerId,
        status: quotations.status,
        totalAmount: quotations.totalAmount,
        discountAmount: quotations.discountAmount,
        taxRate: quotations.taxRate,
        validityPeriod: quotations.validityPeriod,
        paymentTerms: quotations.paymentTerms,
        notes: quotations.notes,
        createdById: quotations.createdById,
        createdAt: quotations.createdAt,
        updatedAt: quotations.updatedAt,
        customer: customers,
        createdBy: users,
      })
      .from(quotations)
      .leftJoin(customers, eq(quotations.customerId, customers.id))
      .leftJoin(users, eq(quotations.createdById, users.id))
      .where(eq(quotations.id, id));

      if (!quotation) {
        return undefined;
      }

      try {
        const items = await this.getQuotationItems(quotation.id);
        return {
          ...quotation,
          items,
          communicationLogs: [],
          followUpReminders: [],
        };
      } catch (error) {
        logger.error('Error loading quotation items', { quotationId: quotation.id, error });
        return {
          ...quotation,
          items: [],
          communicationLogs: [],
          followUpReminders: [],
        };
      }
    } catch (error) {
      logger.error('Error loading quotation', { id, error });
      throw new DatabaseError('Failed to load quotation');
    }
  }

  async createQuotation(quotation: InsertQuotation): Promise<Quotation> {
    try {
      // Generate quotation number
      const quotationNumber = `Q${Date.now()}`;
      
      // Convert numeric fields to integers for the database
      const quotationData = {
        quotationNumber,
        title: quotation.title,
        customerId: quotation.customerId,
        clientName: quotation.clientName,
        clientEmail: quotation.clientEmail,
        clientPhone: quotation.clientPhone,
        createdById: quotation.createdById,
        status: quotation.status || 'draft',
        validityPeriod: quotation.validityPeriod || '30_days',
        paymentTerms: quotation.paymentTerms || 'net_30',
        subtotal: Math.round((quotation.subtotal || 0) * 100), // Convert to cents
        taxRate: Math.round((quotation.taxRate || 0) * 100), // Convert percentage to basis points
        taxAmount: Math.round((quotation.taxAmount || 0) * 100), // Convert to cents
        discountType: quotation.discountType || 'amount',
        discountValue: Math.round((quotation.discountValue || 0) * 100), // Convert to cents
        discountAmount: Math.round((quotation.discountAmount || 0) * 100), // Convert to cents
        totalAmount: Math.round((quotation.totalAmount || 0) * 100), // Convert to cents
        notes: quotation.notes || null,
        internalNotes: quotation.internalNotes || null,
      };
      
      const [newQuotation] = await db.insert(quotations).values(quotationData).returning();
      
      invalidateQuotationCache();
      logger.info('Quotation created', { id: newQuotation.id, quotationNumber });
      return newQuotation;
    } catch (error) {
      logger.error('Error creating quotation', { error });
      throw new DatabaseError('Failed to create quotation');
    }
  }

  async updateQuotation(id: number, quotation: Partial<InsertQuotation>): Promise<Quotation> {
    try {
      const [updatedQuotation] = await db.update(quotations).set(quotation).where(eq(quotations.id, id)).returning();
      if (!updatedQuotation) {
        throw new NotFoundError('Quotation not found');
      }
      invalidateQuotationCache();
      logger.info('Quotation updated', { id, quotationNumber: updatedQuotation.quotationNumber });
      return updatedQuotation;
    } catch (error) {
      logger.error('Error updating quotation', { id, error });
      throw new DatabaseError('Failed to update quotation');
    }
  }

  async deleteQuotation(id: number): Promise<boolean> {
    try {
      const result = await db.delete(quotations).where(eq(quotations.id, id));
      invalidateQuotationCache();
      logger.info('Quotation deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting quotation', { id, error });
      throw new DatabaseError('Failed to delete quotation');
    }
  }

  // CRM - Quotation item operations
  async getQuotationItems(quotationId: number): Promise<(QuotationItem & { product: Product })[]> {
    try {
      const items = await db.select({
        id: quotationItems.id,
        quotationId: quotationItems.quotationId,
        productId: quotationItems.productId,
        quantity: quotationItems.quantity,
        unitPrice: quotationItems.unitPrice,
        totalPrice: quotationItems.totalPrice,
        createdAt: quotationItems.createdAt,
        product: products,
      })
      .from(quotationItems)
      .leftJoin(products, eq(quotationItems.productId, products.id))
      .where(eq(quotationItems.quotationId, quotationId))
      .orderBy(asc(quotationItems.createdAt));
      
      return items;
    } catch (error) {
      logger.error('Error loading quotation items', { quotationId, error });
      throw new DatabaseError('Failed to load quotation items');
    }
  }

  async createQuotationItem(item: InsertQuotationItem): Promise<QuotationItem> {
    try {
      // Calculate item-level discount amount
      const unitPriceInCents = Math.round(item.unitPrice * 100);
      const costInCents = Math.round(item.cost * 100);
      let itemDiscountAmount = 0;
      
      if (item.itemDiscountType === 'percentage') {
        itemDiscountAmount = Math.round((unitPriceInCents * item.quantity * item.itemDiscountValue) / 100);
      } else if (item.itemDiscountType === 'amount') {
        itemDiscountAmount = Math.round(item.itemDiscountValue * 100);
      }
      
      const totalPrice = Math.round(item.quantity * unitPriceInCents) - itemDiscountAmount;
      
      const [newItem] = await db.insert(quotationItems).values({
        quotationId: item.quotationId,
        productId: item.productId,
        modelNumber: item.modelNumber,
        description: item.description,
        quantity: item.quantity,
        unitPrice: unitPriceInCents,
        cost: costInCents,
        itemDiscountType: item.itemDiscountType || 'none',
        itemDiscountValue: Math.round((item.itemDiscountValue || 0) * 100),
        itemDiscountAmount,
        totalPrice,
        notes: item.notes || null,
      }).returning();
      
      invalidateQuotationCache();
      logger.info('Quotation item created', { id: newItem.id, quotationId: newItem.quotationId });
      return newItem;
    } catch (error) {
      logger.error('Error creating quotation item', { error });
      throw new DatabaseError('Failed to create quotation item');
    }
  }

  async updateQuotationItem(id: number, item: Partial<InsertQuotationItem>): Promise<QuotationItem> {
    try {
      const updateData: any = { ...item };
      
      if (item.quantity !== undefined || item.unitPrice !== undefined) {
        const [existingItem] = await db.select().from(quotationItems).where(eq(quotationItems.id, id));
        if (existingItem) {
          const quantity = item.quantity !== undefined ? item.quantity : existingItem.quantity;
          const unitPrice = item.unitPrice !== undefined ? item.unitPrice : existingItem.unitPrice;
          updateData.totalPrice = quantity * unitPrice;
        }
      }
      
      const [updatedItem] = await db.update(quotationItems).set(updateData).where(eq(quotationItems.id, id)).returning();
      if (!updatedItem) {
        throw new NotFoundError('Quotation item not found');
      }
      
      invalidateQuotationCache();
      logger.info('Quotation item updated', { id });
      return updatedItem;
    } catch (error) {
      logger.error('Error updating quotation item', { id, error });
      throw new DatabaseError('Failed to update quotation item');
    }
  }

  async deleteQuotationItem(id: number): Promise<boolean> {
    try {
      const result = await db.delete(quotationItems).where(eq(quotationItems.id, id));
      invalidateQuotationCache();
      logger.info('Quotation item deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting quotation item', { id, error });
      throw new DatabaseError('Failed to delete quotation item');
    }
  }

  // CRM - Communication log operations
  async getCommunicationLogs(customerId?: number, quotationId?: number): Promise<(CommunicationLog & { user: User })[]> {
    try {
      const query = db.select({
        id: communicationLogs.id,
        customerId: communicationLogs.customerId,
        quotationId: communicationLogs.quotationId,
        userId: communicationLogs.userId,
        type: communicationLogs.type,
        subject: communicationLogs.subject,
        content: communicationLogs.content,
        direction: communicationLogs.direction,
        scheduledDate: communicationLogs.scheduledDate,
        completedDate: communicationLogs.completedDate,
        followUpDate: communicationLogs.followUpDate,
        createdAt: communicationLogs.createdAt,
        user: users,
      })
      .from(communicationLogs)
      .leftJoin(users, eq(communicationLogs.userId, users.id));
      
      if (customerId) {
        query.where(eq(communicationLogs.customerId, customerId));
      }
      
      if (quotationId) {
        query.where(eq(communicationLogs.quotationId, quotationId));
      }
      
      const logs = await query.orderBy(desc(communicationLogs.createdAt));
      return logs;
    } catch (error) {
      logger.error('Error loading communication logs', { customerId, quotationId, error });
      throw new DatabaseError('Failed to load communication logs');
    }
  }

  async createCommunicationLog(log: InsertCommunicationLog): Promise<CommunicationLog> {
    try {
      const [newLog] = await db.insert(communicationLogs).values(log).returning();
      logger.info('Communication log created', { id: newLog.id, type: newLog.type });
      return newLog;
    } catch (error) {
      logger.error('Error creating communication log', { error });
      throw new DatabaseError('Failed to create communication log');
    }
  }

  async updateCommunicationLog(id: number, log: Partial<InsertCommunicationLog>): Promise<CommunicationLog> {
    try {
      const [updatedLog] = await db.update(communicationLogs).set(log).where(eq(communicationLogs.id, id)).returning();
      if (!updatedLog) {
        throw new NotFoundError('Communication log not found');
      }
      logger.info('Communication log updated', { id });
      return updatedLog;
    } catch (error) {
      logger.error('Error updating communication log', { id, error });
      throw new DatabaseError('Failed to update communication log');
    }
  }

  async deleteCommunicationLog(id: number): Promise<boolean> {
    try {
      const result = await db.delete(communicationLogs).where(eq(communicationLogs.id, id));
      logger.info('Communication log deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting communication log', { id, error });
      throw new DatabaseError('Failed to delete communication log');
    }
  }

  // CRM - Follow-up reminder operations
  async getFollowUpReminders(customerId?: number, quotationId?: number): Promise<(FollowUpReminder & { user: User })[]> {
    try {
      const query = db.select({
        id: followUpReminders.id,
        customerId: followUpReminders.customerId,
        quotationId: followUpReminders.quotationId,
        userId: followUpReminders.userId,
        title: followUpReminders.title,
        description: followUpReminders.description,
        reminderDate: followUpReminders.reminderDate,
        priority: followUpReminders.priority,
        isCompleted: followUpReminders.isCompleted,
        completedAt: followUpReminders.completedAt,
        createdAt: followUpReminders.createdAt,
        updatedAt: followUpReminders.updatedAt,
        user: users,
      })
      .from(followUpReminders)
      .leftJoin(users, eq(followUpReminders.userId, users.id));
      
      if (customerId) {
        query.where(eq(followUpReminders.customerId, customerId));
      }
      
      if (quotationId) {
        query.where(eq(followUpReminders.quotationId, quotationId));
      }
      
      const reminders = await query.orderBy(desc(followUpReminders.reminderDate));
      return reminders;
    } catch (error) {
      logger.error('Error loading follow-up reminders', { customerId, quotationId, error });
      throw new DatabaseError('Failed to load follow-up reminders');
    }
  }

  async createFollowUpReminder(reminder: InsertFollowUpReminder): Promise<FollowUpReminder> {
    try {
      const [newReminder] = await db.insert(followUpReminders).values(reminder).returning();
      logger.info('Follow-up reminder created', { id: newReminder.id, title: newReminder.title });
      return newReminder;
    } catch (error) {
      logger.error('Error creating follow-up reminder', { error });
      throw new DatabaseError('Failed to create follow-up reminder');
    }
  }

  async updateFollowUpReminder(id: number, reminder: Partial<InsertFollowUpReminder>): Promise<FollowUpReminder> {
    try {
      const [updatedReminder] = await db.update(followUpReminders).set(reminder).where(eq(followUpReminders.id, id)).returning();
      if (!updatedReminder) {
        throw new NotFoundError('Follow-up reminder not found');
      }
      logger.info('Follow-up reminder updated', { id });
      return updatedReminder;
    } catch (error) {
      logger.error('Error updating follow-up reminder', { id, error });
      throw new DatabaseError('Failed to update follow-up reminder');
    }
  }

  async deleteFollowUpReminder(id: number): Promise<boolean> {
    try {
      const result = await db.delete(followUpReminders).where(eq(followUpReminders.id, id));
      logger.info('Follow-up reminder deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting follow-up reminder', { id, error });
      throw new DatabaseError('Failed to delete follow-up reminder');
    }
  }

  // Sales Pipeline - Order operations
  async getOrders(search?: string): Promise<OrderWithRelations[]> {
    try {
      const cacheKey = `orders:${search || 'all'}`;
      let ordersList = await getCached<OrderWithRelations[]>(cacheKey);
      
      if (!ordersList) {
        const query = db.select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          quotationId: orders.quotationId,
          customerId: orders.customerId,
          createdById: orders.createdById,
          status: orders.status,
          fulfillmentStatus: orders.fulfillmentStatus,
          shippingStatus: orders.shippingStatus,
          paymentTerms: orders.paymentTerms,
          subtotal: orders.subtotal,
          taxRate: orders.taxRate,
          taxAmount: orders.taxAmount,
          shippingCost: orders.shippingCost,
          discountAmount: orders.discountAmount,
          totalAmount: orders.totalAmount,
          notes: orders.notes,
          internalNotes: orders.internalNotes,
          expectedDeliveryDate: orders.expectedDeliveryDate,
          shippedDate: orders.shippedDate,
          deliveredDate: orders.deliveredDate,
          cancelledDate: orders.cancelledDate,
          cancellationReason: orders.cancellationReason,
          shippingAddress: orders.shippingAddress,
          billingAddress: orders.billingAddress,
          trackingNumber: orders.trackingNumber,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
          customer: customers,
          createdBy: users,
          quotation: quotations,
        })
        .from(orders)
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .leftJoin(users, eq(orders.createdById, users.id))
        .leftJoin(quotations, eq(orders.quotationId, quotations.id));
        
        if (search) {
          query.where(
            or(
              like(orders.orderNumber, `%${search}%`),
              like(customers.name, `%${search}%`),
              like(customers.email, `%${search}%`)
            )
          );
        }
        
        const results = await query.orderBy(desc(orders.createdAt));
        
        // Get items for each order
        ordersList = await Promise.all(results.map(async (order) => {
          try {
            const items = await this.getOrderItems(order.id);
            return {
              ...order,
              items,
              invoices: [],
            };
          } catch (error) {
            logger.error('Error loading order items', { orderId: order.id, error });
            return {
              ...order,
              items: [],
              invoices: [],
            };
          }
        }));
        
        await setCached(cacheKey, ordersList, 300);
      }
      
      logger.debug('Orders loaded', { search, count: ordersList.length });
      return ordersList;
    } catch (error) {
      logger.error('Error loading orders', { error });
      throw new DatabaseError('Failed to load orders');
    }
  }

  async getOrder(id: number): Promise<OrderWithRelations | undefined> {
    try {
      const [order] = await db.select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        quotationId: orders.quotationId,
        customerId: orders.customerId,
        createdById: orders.createdById,
        status: orders.status,
        fulfillmentStatus: orders.fulfillmentStatus,
        shippingStatus: orders.shippingStatus,
        paymentTerms: orders.paymentTerms,
        subtotal: orders.subtotal,
        taxRate: orders.taxRate,
        taxAmount: orders.taxAmount,
        shippingCost: orders.shippingCost,
        discountAmount: orders.discountAmount,
        totalAmount: orders.totalAmount,
        notes: orders.notes,
        internalNotes: orders.internalNotes,
        expectedDeliveryDate: orders.expectedDeliveryDate,
        shippedDate: orders.shippedDate,
        deliveredDate: orders.deliveredDate,
        cancelledDate: orders.cancelledDate,
        cancellationReason: orders.cancellationReason,
        shippingAddress: orders.shippingAddress,
        billingAddress: orders.billingAddress,
        trackingNumber: orders.trackingNumber,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
        customer: customers,
        createdBy: users,
        quotation: quotations,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(users, eq(orders.createdById, users.id))
      .leftJoin(quotations, eq(orders.quotationId, quotations.id))
      .where(eq(orders.id, id));

      if (!order) {
        return undefined;
      }

      try {
        const items = await this.getOrderItems(order.id);
        return {
          ...order,
          items,
          invoices: [],
        };
      } catch (error) {
        logger.error('Error loading order items', { orderId: order.id, error });
        return {
          ...order,
          items: [],
          invoices: [],
        };
      }
    } catch (error) {
      logger.error('Error loading order', { id, error });
      throw new DatabaseError('Failed to load order');
    }
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    try {
      // Generate order number
      const orderNumber = `O${Date.now()}`;
      
      const [newOrder] = await db.insert(orders).values({
        ...order,
        orderNumber,
      }).returning();
      
      logger.info('Order created', { id: newOrder.id, orderNumber });
      return newOrder;
    } catch (error) {
      logger.error('Error creating order', { error });
      throw new DatabaseError('Failed to create order');
    }
  }

  async updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order> {
    try {
      const [updatedOrder] = await db.update(orders).set(order).where(eq(orders.id, id)).returning();
      if (!updatedOrder) {
        throw new NotFoundError('Order not found');
      }
      logger.info('Order updated', { id, orderNumber: updatedOrder.orderNumber });
      return updatedOrder;
    } catch (error) {
      logger.error('Error updating order', { id, error });
      throw new DatabaseError('Failed to update order');
    }
  }

  async deleteOrder(id: number): Promise<boolean> {
    try {
      const result = await db.delete(orders).where(eq(orders.id, id));
      logger.info('Order deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting order', { id, error });
      throw new DatabaseError('Failed to delete order');
    }
  }

  async convertQuotationToOrder(quotationId: number, userId: string): Promise<Order> {
    try {
      const quotation = await this.getQuotation(quotationId);
      if (!quotation) {
        throw new NotFoundError('Quotation not found');
      }

      const newOrder = await this.createOrder({
        quotationId,
        customerId: quotation.customerId,
        createdById: userId,
        subtotal: quotation.totalAmount - quotation.discountAmount,
        taxRate: quotation.taxRate,
        taxAmount: 0,
        shippingCost: 0,
        discountAmount: quotation.discountAmount,
        totalAmount: quotation.totalAmount,
        paymentTerms: quotation.paymentTerms,
        notes: quotation.notes,
      });

      // Copy quotation items to order items
      for (const item of quotation.items) {
        await this.createOrderItem({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          description: item.description,
          notes: item.notes,
        });
      }

      logger.info('Quotation converted to order', { quotationId, orderId: newOrder.id });
      return newOrder;
    } catch (error) {
      logger.error('Error converting quotation to order', { quotationId, error });
      throw new DatabaseError('Failed to convert quotation to order');
    }
  }

  // Sales Pipeline - Order item operations
  async getOrderItems(orderId: number): Promise<(OrderItem & { product: Product })[]> {
    try {
      const items = await db.select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        totalPrice: orderItems.totalPrice,
        description: orderItems.description,
        notes: orderItems.notes,
        fulfilledQuantity: orderItems.fulfilledQuantity,
        createdAt: orderItems.createdAt,
        product: products,
      })
      .from(orderItems)
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, orderId))
      .orderBy(asc(orderItems.createdAt));
      
      return items;
    } catch (error) {
      logger.error('Error loading order items', { orderId, error });
      throw new DatabaseError('Failed to load order items');
    }
  }

  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    try {
      const totalPrice = item.quantity * item.unitPrice;
      
      const [newItem] = await db.insert(orderItems).values({
        ...item,
        totalPrice,
      }).returning();
      
      logger.info('Order item created', { id: newItem.id, orderId: newItem.orderId });
      return newItem;
    } catch (error) {
      logger.error('Error creating order item', { error });
      throw new DatabaseError('Failed to create order item');
    }
  }

  async updateOrderItem(id: number, item: Partial<InsertOrderItem>): Promise<OrderItem> {
    try {
      const updateData: any = { ...item };
      
      if (item.quantity !== undefined || item.unitPrice !== undefined) {
        const [existingItem] = await db.select().from(orderItems).where(eq(orderItems.id, id));
        if (existingItem) {
          const quantity = item.quantity !== undefined ? item.quantity : existingItem.quantity;
          const unitPrice = item.unitPrice !== undefined ? item.unitPrice : existingItem.unitPrice;
          updateData.totalPrice = quantity * unitPrice;
        }
      }
      
      const [updatedItem] = await db.update(orderItems).set(updateData).where(eq(orderItems.id, id)).returning();
      if (!updatedItem) {
        throw new NotFoundError('Order item not found');
      }
      
      logger.info('Order item updated', { id });
      return updatedItem;
    } catch (error) {
      logger.error('Error updating order item', { id, error });
      throw new DatabaseError('Failed to update order item');
    }
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    try {
      const result = await db.delete(orderItems).where(eq(orderItems.id, id));
      logger.info('Order item deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting order item', { id, error });
      throw new DatabaseError('Failed to delete order item');
    }
  }

  // Helper method to get order invoices
  async getOrderInvoices(orderId: number): Promise<Invoice[]> {
    try {
      const invoicesList = await db.select().from(invoices).where(eq(invoices.orderId, orderId));
      return invoicesList;
    } catch (error) {
      logger.error('Error loading order invoices', { orderId, error });
      throw new DatabaseError('Failed to load order invoices');
    }
  }

  // Sales Pipeline - Invoice operations
  async getInvoices(search?: string): Promise<InvoiceWithRelations[]> {
    try {
      const cacheKey = `invoices:${search || 'all'}`;
      let invoicesList = await getCached<InvoiceWithRelations[]>(cacheKey);
      
      if (!invoicesList) {
        const query = db.select({
          id: invoices.id,
          invoiceNumber: invoices.invoiceNumber,
          orderId: invoices.orderId,
          customerId: invoices.customerId,
          createdById: invoices.createdById,
          status: invoices.status,
          paymentTerms: invoices.paymentTerms,
          subtotal: invoices.subtotal,
          taxRate: invoices.taxRate,
          taxAmount: invoices.taxAmount,
          discountAmount: invoices.discountAmount,
          totalAmount: invoices.totalAmount,
          paidAmount: invoices.paidAmount,
          notes: invoices.notes,
          internalNotes: invoices.internalNotes,
          issueDate: invoices.issueDate,
          dueDate: invoices.dueDate,
          paidDate: invoices.paidDate,
          reminderSentDate: invoices.reminderSentDate,
          billingAddress: invoices.billingAddress,
          createdAt: invoices.createdAt,
          updatedAt: invoices.updatedAt,
          customer: customers,
          createdBy: users,
          order: orders,
        })
        .from(invoices)
        .leftJoin(customers, eq(invoices.customerId, customers.id))
        .leftJoin(users, eq(invoices.createdById, users.id))
        .leftJoin(orders, eq(invoices.orderId, orders.id));
        
        if (search) {
          query.where(
            or(
              like(invoices.invoiceNumber, `%${search}%`),
              like(customers.name, `%${search}%`),
              like(customers.email, `%${search}%`)
            )
          );
        }
        
        const results = await query.orderBy(desc(invoices.createdAt));
        
        // Get items for each invoice
        invoicesList = await Promise.all(results.map(async (invoice) => {
          const items = await this.getInvoiceItems(invoice.id);
          
          return {
            ...invoice,
            items,
          };
        }));
        
        await setCached(cacheKey, invoicesList, 300);
      }
      
      logger.debug('Invoices loaded', { search, count: invoicesList.length });
      return invoicesList;
    } catch (error) {
      logger.error('Error loading invoices', { error });
      throw new DatabaseError('Failed to load invoices');
    }
  }

  async getInvoice(id: number): Promise<InvoiceWithRelations | undefined> {
    try {
      const [invoice] = await db.select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        orderId: invoices.orderId,
        customerId: invoices.customerId,
        createdById: invoices.createdById,
        status: invoices.status,
        paymentTerms: invoices.paymentTerms,
        subtotal: invoices.subtotal,
        taxRate: invoices.taxRate,
        taxAmount: invoices.taxAmount,
        discountAmount: invoices.discountAmount,
        totalAmount: invoices.totalAmount,
        paidAmount: invoices.paidAmount,
        notes: invoices.notes,
        internalNotes: invoices.internalNotes,
        issueDate: invoices.issueDate,
        dueDate: invoices.dueDate,
        paidDate: invoices.paidDate,
        reminderSentDate: invoices.reminderSentDate,
        billingAddress: invoices.billingAddress,
        createdAt: invoices.createdAt,
        updatedAt: invoices.updatedAt,
        customer: customers,
        createdBy: users,
        order: orders,
      })
      .from(invoices)
      .leftJoin(customers, eq(invoices.customerId, customers.id))
      .leftJoin(users, eq(invoices.createdById, users.id))
      .leftJoin(orders, eq(invoices.orderId, orders.id))
      .where(eq(invoices.id, id));

      if (!invoice) {
        return undefined;
      }

      const items = await this.getInvoiceItems(invoice.id);

      return {
        ...invoice,
        items,
      };
    } catch (error) {
      logger.error('Error loading invoice', { id, error });
      throw new DatabaseError('Failed to load invoice');
    }
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    try {
      // Generate invoice number
      const invoiceNumber = `INV${Date.now()}`;
      
      const [newInvoice] = await db.insert(invoices).values({
        ...invoice,
        invoiceNumber,
      }).returning();
      
      logger.info('Invoice created', { id: newInvoice.id, invoiceNumber });
      return newInvoice;
    } catch (error) {
      logger.error('Error creating invoice', { error });
      throw new DatabaseError('Failed to create invoice');
    }
  }

  async updateInvoice(id: number, invoice: Partial<InsertInvoice>): Promise<Invoice> {
    try {
      const [updatedInvoice] = await db.update(invoices).set(invoice).where(eq(invoices.id, id)).returning();
      if (!updatedInvoice) {
        throw new NotFoundError('Invoice not found');
      }
      logger.info('Invoice updated', { id, invoiceNumber: updatedInvoice.invoiceNumber });
      return updatedInvoice;
    } catch (error) {
      logger.error('Error updating invoice', { id, error });
      throw new DatabaseError('Failed to update invoice');
    }
  }

  async deleteInvoice(id: number): Promise<boolean> {
    try {
      const result = await db.delete(invoices).where(eq(invoices.id, id));
      logger.info('Invoice deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting invoice', { id, error });
      throw new DatabaseError('Failed to delete invoice');
    }
  }

  async generateInvoiceFromOrder(orderId: number, userId: string): Promise<Invoice> {
    try {
      const order = await this.getOrder(orderId);
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      // Calculate due date based on payment terms
      const dueDate = new Date();
      switch (order.paymentTerms) {
        case 'net_30':
          dueDate.setDate(dueDate.getDate() + 30);
          break;
        case 'net_60':
          dueDate.setDate(dueDate.getDate() + 60);
          break;
        case 'net_90':
          dueDate.setDate(dueDate.getDate() + 90);
          break;
        default:
          dueDate.setDate(dueDate.getDate() + 30);
      }

      const newInvoice = await this.createInvoice({
        orderId,
        customerId: order.customerId,
        createdById: userId,
        paymentTerms: order.paymentTerms,
        subtotal: order.subtotal,
        taxRate: order.taxRate,
        taxAmount: order.taxAmount,
        discountAmount: order.discountAmount,
        totalAmount: order.totalAmount,
        notes: order.notes,
        dueDate,
        billingAddress: order.billingAddress,
      });

      // Copy order items to invoice items
      for (const item of order.items) {
        await this.createInvoiceItem({
          invoiceId: newInvoice.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          description: item.description,
          notes: item.notes,
        });
      }

      logger.info('Invoice generated from order', { orderId, invoiceId: newInvoice.id });
      return newInvoice;
    } catch (error) {
      logger.error('Error generating invoice from order', { orderId, error });
      throw new DatabaseError('Failed to generate invoice from order');
    }
  }

  // Sales Pipeline - Invoice item operations
  async getInvoiceItems(invoiceId: number): Promise<(InvoiceItem & { product: Product })[]> {
    try {
      const items = await db.select({
        id: invoiceItems.id,
        invoiceId: invoiceItems.invoiceId,
        productId: invoiceItems.productId,
        quantity: invoiceItems.quantity,
        unitPrice: invoiceItems.unitPrice,
        totalPrice: invoiceItems.totalPrice,
        description: invoiceItems.description,
        notes: invoiceItems.notes,
        createdAt: invoiceItems.createdAt,
        product: products,
      })
      .from(invoiceItems)
      .leftJoin(products, eq(invoiceItems.productId, products.id))
      .where(eq(invoiceItems.invoiceId, invoiceId))
      .orderBy(asc(invoiceItems.createdAt));
      
      return items;
    } catch (error) {
      logger.error('Error loading invoice items', { invoiceId, error });
      throw new DatabaseError('Failed to load invoice items');
    }
  }

  async createInvoiceItem(item: InsertInvoiceItem): Promise<InvoiceItem> {
    try {
      const totalPrice = item.quantity * item.unitPrice;
      
      const [newItem] = await db.insert(invoiceItems).values({
        ...item,
        totalPrice,
      }).returning();
      
      logger.info('Invoice item created', { id: newItem.id, invoiceId: newItem.invoiceId });
      return newItem;
    } catch (error) {
      logger.error('Error creating invoice item', { error });
      throw new DatabaseError('Failed to create invoice item');
    }
  }

  async updateInvoiceItem(id: number, item: Partial<InsertInvoiceItem>): Promise<InvoiceItem> {
    try {
      const updateData: any = { ...item };
      
      if (item.quantity !== undefined || item.unitPrice !== undefined) {
        const [existingItem] = await db.select().from(invoiceItems).where(eq(invoiceItems.id, id));
        if (existingItem) {
          const quantity = item.quantity !== undefined ? item.quantity : existingItem.quantity;
          const unitPrice = item.unitPrice !== undefined ? item.unitPrice : existingItem.unitPrice;
          updateData.totalPrice = quantity * unitPrice;
        }
      }
      
      const [updatedItem] = await db.update(invoiceItems).set(updateData).where(eq(invoiceItems.id, id)).returning();
      if (!updatedItem) {
        throw new NotFoundError('Invoice item not found');
      }
      
      logger.info('Invoice item updated', { id });
      return updatedItem;
    } catch (error) {
      logger.error('Error updating invoice item', { id, error });
      throw new DatabaseError('Failed to update invoice item');
    }
  }

  async deleteInvoiceItem(id: number): Promise<boolean> {
    try {
      const result = await db.delete(invoiceItems).where(eq(invoiceItems.id, id));
      logger.info('Invoice item deleted', { id });
      return result.rowCount > 0;
    } catch (error) {
      logger.error('Error deleting invoice item', { id, error });
      throw new DatabaseError('Failed to delete invoice item');
    }
  }

  // Audit Log operations
  async getAuditLogs(options: { 
    userId?: string; 
    entity?: string; 
    action?: string; 
    limit?: number; 
    offset?: number; 
    startDate?: Date; 
    endDate?: Date; 
  } = {}): Promise<AuditLog[]> {
    try {
      const { userId, entity, action, limit = 100, offset = 0, startDate, endDate } = options;
      
      let query = db.select({
        id: auditLogs.id,
        action: auditLogs.action,
        entity: auditLogs.entity,
        entityId: auditLogs.entityId,
        userId: auditLogs.userId,
        userName: auditLogs.userName,
        userRole: auditLogs.userRole,
        details: auditLogs.details,
        ipAddress: auditLogs.ipAddress,
        userAgent: auditLogs.userAgent,
        timestamp: auditLogs.timestamp,
      }).from(auditLogs);

      const conditions = [];
      
      if (userId) {
        conditions.push(eq(auditLogs.userId, userId));
      }
      
      if (entity) {
        conditions.push(eq(auditLogs.entity, entity as any));
      }
      
      if (action) {
        conditions.push(eq(auditLogs.action, action as any));
      }
      
      if (startDate) {
        conditions.push(gte(auditLogs.timestamp, startDate));
      }
      
      if (endDate) {
        conditions.push(lte(auditLogs.timestamp, endDate));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }

      const results = await query
        .orderBy(desc(auditLogs.timestamp))
        .limit(limit)
        .offset(offset);

      logger.debug('Audit logs retrieved', { 
        userId, entity, action, limit, offset, 
        startDate, endDate, count: results.length 
      });
      
      return results;
    } catch (error) {
      logger.error('Error retrieving audit logs', { error, options });
      throw new DatabaseError('Failed to retrieve audit logs');
    }
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    try {
      const [newAuditLog] = await db.insert(auditLogs).values(log).returning();
      
      logger.debug('Audit log created', { 
        id: newAuditLog.id, 
        action: log.action, 
        entity: log.entity, 
        entityId: log.entityId, 
        userId: log.userId 
      });
      
      return newAuditLog;
    } catch (error) {
      logger.error('Error creating audit log', { error, log });
      throw new DatabaseError('Failed to create audit log');
    }
  }

  async getAuditLogsByEntity(entity: string, entityId: string): Promise<AuditLog[]> {
    try {
      const results = await db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.entity, entity as any),
            eq(auditLogs.entityId, entityId)
          )
        )
        .orderBy(desc(auditLogs.timestamp));

      logger.debug('Audit logs by entity retrieved', { entity, entityId, count: results.length });
      return results;
    } catch (error) {
      logger.error('Error retrieving audit logs by entity', { error, entity, entityId });
      throw new DatabaseError('Failed to retrieve audit logs by entity');
    }
  }
}

export const storage = new DatabaseStorage();
