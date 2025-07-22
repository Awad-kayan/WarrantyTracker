import { 
  users,
  customers, 
  vendors,
  brands,
  devices, 
  statusLogs,
  deliveries,
  sessions,
  type User,
  type UpsertUser,
  type InsertUser,
  type Customer,
  type InsertCustomer,
  type Vendor,
  type InsertVendor,
  type Brand,
  type InsertBrand,
  type Device,
  type InsertDevice,
  type DeviceWithRelations,
  type StatusLog,
  type InsertStatusLog,
  type Delivery,
  type InsertDelivery,
  type UpdateDeviceStatus
} from "@shared/schema";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc, and, ilike, or, sql } from "drizzle-orm";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const connection = neon(process.env.DATABASE_URL);
const db = drizzle(connection, { schema });

export interface IStorage {
  // User operations (required for auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  // User management operations
  getUsers(): Promise<User[]>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;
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

  // Brand operations
  getBrands(search?: string): Promise<Brand[]>;
  getBrand(id: number): Promise<Brand | undefined>;
  createBrand(brand: InsertBrand): Promise<Brand>;
  updateBrand(id: number, brand: Partial<InsertBrand>): Promise<Brand>;
  deleteBrand(id: number): Promise<boolean>;

  // Device operations
  getDevices(search?: string, status?: string, userId?: string, userRole?: string): Promise<DeviceWithRelations[]>;
  getDevice(id: number, userId?: string, userRole?: string): Promise<DeviceWithRelations | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: number, device: Partial<InsertDevice>): Promise<Device>;
  updateDeviceStatus(update: UpdateDeviceStatus): Promise<Device>;
  deleteDevice(id: number): Promise<boolean>;
  getDevicesByStatus(): Promise<{ status: string; count: number }[]>;

  // Status log operations
  getStatusLogs(deviceId?: number): Promise<(StatusLog & { technician: User })[]>;
  createStatusLog(statusLog: InsertStatusLog): Promise<StatusLog>;

  // Delivery operations
  getDeliveries(deviceId?: number): Promise<(Delivery & { createdBy: User; device: Device & { customer: Customer } })[]>;
  getDelivery(id: number): Promise<Delivery | undefined>;
  createDelivery(delivery: InsertDelivery): Promise<Delivery>;
  updateDelivery(id: number, delivery: Partial<InsertDelivery>): Promise<Delivery>;
  deleteDelivery(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.id, id));
    return results[0];
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    const existingUser = await this.getUser(user.id);
    
    if (existingUser) {
      const [updatedUser] = await db
        .update(users)
        .set({
          email: user.email || existingUser.email,
          firstName: user.firstName || existingUser.firstName,
          lastName: user.lastName || existingUser.lastName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();
      return updatedUser;
    } else {
      const [newUser] = await db
        .insert(users)
        .values({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        })
        .returning();
      return newUser;
    }
  }

  // User management operations
  async getUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.email, email));
    return results[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db
      .insert(users)
      .values({
        id: `user-${Date.now()}`,
        ...user,
      })
      .returning();
    return newUser;
  }

  async updateUser(id: string, user: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        ...user,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return result.rowCount > 0;
  }

  // Customer operations
  async getCustomers(search?: string): Promise<Customer[]> {
    const query = db.select().from(customers).orderBy(desc(customers.createdAt));
    
    if (search) {
      return query.where(
        or(
          ilike(customers.name, `%${search}%`),
          ilike(customers.phone, `%${search}%`),
          ilike(customers.email, `%${search}%`)
        )
      );
    }
    
    return query;
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const results = await db.select().from(customers).where(eq(customers.id, id));
    return results[0];
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updatedCustomer;
  }

  async deleteCustomer(id: number): Promise<boolean> {
    try {
      // First check if customer has devices
      const customerDevices = await db
        .select({ count: sql`count(*)` })
        .from(devices)
        .where(eq(devices.customerId, id));
      
      const deviceCount = Number(customerDevices[0]?.count || 0);
      if (deviceCount > 0) {
        throw new Error(`Cannot delete customer because they have ${deviceCount} devices associated with them. Please remove or reassign the devices first.`);
      }

      const result = await db.delete(customers).where(eq(customers.id, id));
      return result.rowCount > 0;
    } catch (error: any) {
      if (error.message.includes("Cannot delete customer")) {
        throw error; // Re-throw our custom error
      }
      console.error("Error deleting customer:", error);
      throw new Error("Failed to delete customer");
    }
  }

  // Vendor operations
  async getVendors(search?: string): Promise<Vendor[]> {
    const query = db.select().from(vendors).orderBy(desc(vendors.createdAt));
    
    if (search) {
      return query.where(
        or(
          ilike(vendors.name, `%${search}%`),
          ilike(vendors.contactPerson, `%${search}%`),
          ilike(vendors.phone, `%${search}%`),
          ilike(vendors.email, `%${search}%`)
        )
      );
    }
    
    return query;
  }

  async getVendor(id: number): Promise<Vendor | undefined> {
    const results = await db.select().from(vendors).where(eq(vendors.id, id));
    return results[0];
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
    try {
      // First check if vendor has devices
      const vendorDevices = await db
        .select({ count: sql`count(*)` })
        .from(devices)
        .where(eq(devices.vendorId, id));
      
      const deviceCount = Number(vendorDevices[0]?.count || 0);
      if (deviceCount > 0) {
        throw new Error(`Cannot delete vendor because they have ${deviceCount} devices associated with them. Please remove or reassign the devices first.`);
      }

      const result = await db.delete(vendors).where(eq(vendors.id, id));
      return result.rowCount > 0;
    } catch (error: any) {
      if (error.message.includes("Cannot delete vendor")) {
        throw error; // Re-throw our custom error
      }
      console.error("Error deleting vendor:", error);
      throw new Error("Failed to delete vendor");
    }
  }

  // Brand operations
  async getBrands(search?: string): Promise<Brand[]> {
    const query = db.select().from(brands).orderBy(desc(brands.createdAt));
    
    if (search) {
      return query.where(
        or(
          ilike(brands.name, `%${search}%`),
          ilike(brands.description, `%${search}%`)
        )
      );
    }
    
    return query;
  }

  async getBrand(id: number): Promise<Brand | undefined> {
    const results = await db.select().from(brands).where(eq(brands.id, id));
    return results[0];
  }

  async createBrand(brand: InsertBrand): Promise<Brand> {
    const [newBrand] = await db.insert(brands).values(brand).returning();
    return newBrand;
  }

  async updateBrand(id: number, brand: Partial<InsertBrand>): Promise<Brand> {
    const [updatedBrand] = await db
      .update(brands)
      .set({ ...brand, updatedAt: new Date() })
      .where(eq(brands.id, id))
      .returning();
    return updatedBrand;
  }

  async deleteBrand(id: number): Promise<boolean> {
    const result = await db.delete(brands).where(eq(brands.id, id));
    return result.rowCount > 0;
  }

  // Device operations
  async getDevices(search?: string, status?: string, userId?: string, userRole?: string): Promise<DeviceWithRelations[]> {
    let query = db
      .select({
        id: devices.id,
        serialNumber: devices.serialNumber,
        deviceModel: devices.deviceModel,
        brand: devices.brand,
        customerId: devices.customerId,
        vendorId: devices.vendorId,
        issueDescription: devices.issueDescription,
        status: devices.status,
        warrantyStatus: devices.warrantyStatus,
        purchaseDate: devices.purchaseDate,
        warrantyExpiryDate: devices.warrantyExpiryDate,
        receivedDate: devices.receivedDate,
        sentToVendorDate: devices.sentToVendorDate,
        receivedFromVendorDate: devices.receivedFromVendorDate,
        deliveredDate: devices.deliveredDate,
        notes: devices.notes,
        assignedTechnicianId: devices.assignedTechnicianId,
        createdAt: devices.createdAt,
        updatedAt: devices.updatedAt,
        customer: customers,
        vendor: vendors,
        assignedTechnician: users,
      })
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(vendors, eq(devices.vendorId, vendors.id))
      .leftJoin(users, eq(devices.assignedTechnicianId, users.id))
      .orderBy(desc(devices.createdAt));

    const conditions = [];

    if (search) {
      conditions.push(
        or(
          ilike(devices.serialNumber, `%${search}%`),
          ilike(devices.deviceModel, `%${search}%`),
          ilike(devices.brand, `%${search}%`),
          ilike(customers.name, `%${search}%`)
        )
      );
    }

    if (status) {
      conditions.push(eq(devices.status, status as any));
    }

    // Role-based filtering
    if (userRole === "technician" && userId) {
      conditions.push(eq(devices.assignedTechnicianId, userId));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query;
    
    // Get status logs and deliveries for each device
    const deviceIds = results.map(r => r.id);
    let statusLogsResults: any[] = [];
    let deliveriesResults: any[] = [];

    if (deviceIds.length > 0) {
      statusLogsResults = await db
        .select({
          statusLog: statusLogs,
          technician: users,
        })
        .from(statusLogs)
        .leftJoin(users, eq(statusLogs.changedBy, users.id))
        .where(sql`${statusLogs.deviceId} IN (${sql.join(deviceIds.map(id => sql`${id}`), sql`, `)})`);

      deliveriesResults = await db
        .select({
          delivery: deliveries,
          createdBy: users,
          device: devices,
          customer: customers,
        })
        .from(deliveries)
        .leftJoin(users, eq(deliveries.createdBy, users.id))
        .leftJoin(devices, eq(deliveries.deviceId, devices.id))
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(sql`${deliveries.deviceId} IN (${sql.join(deviceIds.map(id => sql`${id}`), sql`, `)})`);
    }

    return results.map(result => ({
      ...result,
      customer: result.customer!,
      statusLogs: statusLogsResults
        .filter(sl => sl.statusLog.deviceId === result.id)
        .map(sl => ({ ...sl.statusLog, technician: sl.technician! })),
      deliveries: deliveriesResults
        .filter(dl => dl.delivery.deviceId === result.id)
        .map(dl => ({ 
          ...dl.delivery, 
          createdBy: dl.createdBy!,
          device: { ...dl.device!, customer: dl.customer! }
        })),
    })) as DeviceWithRelations[];
  }

  async getDevice(id: number, userId?: string, userRole?: string): Promise<DeviceWithRelations | undefined> {
    const results = await this.getDevices(undefined, undefined, userId, userRole);
    return results.find(device => device.id === id);
  }

  async createDevice(device: InsertDevice): Promise<Device> {
    const [newDevice] = await db.insert(devices).values(device).returning();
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
    // Get current device status
    const currentDevice = await db.select().from(devices).where(eq(devices.id, update.deviceId));
    if (currentDevice.length === 0) {
      throw new Error("Device not found");
    }

    const previousStatus = currentDevice[0].status;

    // Update device status
    const [updatedDevice] = await db
      .update(devices)
      .set({ 
        status: update.newStatus as any,
        updatedAt: new Date(),
        ...(update.newStatus === "sent_to_vendor" && { sentToVendorDate: new Date() }),
        ...(update.newStatus === "received_from_vendor" && { receivedFromVendorDate: new Date() }),
        ...(update.newStatus === "delivered_to_customer" && { deliveredDate: new Date() }),
      })
      .where(eq(devices.id, update.deviceId))
      .returning();

    // Create status log
    await this.createStatusLog({
      deviceId: update.deviceId,
      previousStatus: previousStatus as any,
      newStatus: update.newStatus as any,
      changedBy: update.changedBy,
      notes: update.notes,
    });

    return updatedDevice;
  }

  async deleteDevice(id: number): Promise<boolean> {
    const result = await db.delete(devices).where(eq(devices.id, id));
    return result.rowCount > 0;
  }

  async getDevicesByStatus(): Promise<{ status: string; count: number }[]> {
    const results = await db
      .select({
        status: devices.status,
        count: sql<number>`count(*)::int`,
      })
      .from(devices)
      .groupBy(devices.status);

    return results;
  }

  // Status log operations
  async getStatusLogs(deviceId?: number): Promise<(StatusLog & { technician: User })[]> {
    let query = db
      .select({
        statusLog: statusLogs,
        technician: users,
      })
      .from(statusLogs)
      .leftJoin(users, eq(statusLogs.changedBy, users.id))
      .orderBy(desc(statusLogs.createdAt));

    if (deviceId) {
      query = query.where(eq(statusLogs.deviceId, deviceId)) as any;
    }

    const results = await query;
    return results.map(r => ({ ...r.statusLog, technician: r.technician! }));
  }

  async createStatusLog(statusLog: InsertStatusLog): Promise<StatusLog> {
    const [newStatusLog] = await db.insert(statusLogs).values(statusLog).returning();
    return newStatusLog;
  }

  // Delivery operations
  async getDeliveries(deviceId?: number): Promise<(Delivery & { createdBy: User; device: Device & { customer: Customer } })[]> {
    let query = db
      .select({
        delivery: deliveries,
        createdBy: users,
        device: devices,
        customer: customers,
      })
      .from(deliveries)
      .leftJoin(users, eq(deliveries.createdBy, users.id))
      .leftJoin(devices, eq(deliveries.deviceId, devices.id))
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .orderBy(desc(deliveries.createdAt));

    if (deviceId) {
      query = query.where(eq(deliveries.deviceId, deviceId)) as any;
    }

    const results = await query;
    return results.map(r => ({ 
      id: r.delivery.id,
      deviceId: r.delivery.deviceId,
      deliveryDate: r.delivery.deliveryDate,
      collectorName: r.delivery.collectorName,
      collectorPhone: r.delivery.collectorPhone,
      notes: r.delivery.notes,
      createdBy: r.createdBy!,
      createdAt: r.delivery.createdAt,
      device: { ...r.device!, customer: r.customer! }
    })) as (Delivery & { createdBy: User; device: Device & { customer: Customer } })[];
  }

  async getDelivery(id: number): Promise<Delivery | undefined> {
    const results = await db.select().from(deliveries).where(eq(deliveries.id, id));
    return results[0];
  }

  async createDelivery(delivery: InsertDelivery): Promise<Delivery> {
    const [newDelivery] = await db.insert(deliveries).values(delivery).returning();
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
    return result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();