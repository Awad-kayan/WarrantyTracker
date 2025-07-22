import { 
  pgTable, 
  text, 
  serial, 
  timestamp, 
  varchar,
  integer,
  boolean,
  pgEnum,
  jsonb,
  index
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Simplified Enums for core functionality
export const userRoleEnum = pgEnum("user_role", ["admin", "support", "technician"]);
export const deviceStatusEnum = pgEnum("device_status", [
  "received_from_customer",
  "sent_to_vendor",
  "received_from_vendor",
  "delivered_to_customer"
]);
export const warrantyStatusEnum = pgEnum("warranty_status", [
  "under_warranty",
  "warranty_expired"
]);

// Session storage table (required for auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table (required for auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  password: varchar("password"),
  role: userRoleEnum("role").default("support").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Customers table
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  phone: varchar("phone").notNull(),
  email: varchar("email"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vendors table
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  contactPerson: varchar("contact_person"),
  phone: varchar("phone"),
  email: varchar("email"),
  address: text("address"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Brands table
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Devices table
export const devices = pgTable("devices", {
  id: serial("id").primaryKey(),
  serialNumber: varchar("serial_number").notNull(),
  deviceModel: varchar("device_model").notNull(),
  brand: varchar("brand").notNull(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  vendorId: integer("vendor_id").references(() => vendors.id),
  issueDescription: text("issue_description").notNull(),
  status: deviceStatusEnum("status").default("received_from_customer").notNull(),
  warrantyStatus: warrantyStatusEnum("warranty_status").default("under_warranty").notNull(),
  purchaseDate: timestamp("purchase_date"),
  warrantyExpiryDate: timestamp("warranty_expiry_date"),
  receivedDate: timestamp("received_date").defaultNow(),
  sentToVendorDate: timestamp("sent_to_vendor_date"),
  receivedFromVendorDate: timestamp("received_from_vendor_date"),
  deliveredDate: timestamp("delivered_date"),
  notes: text("notes"),
  assignedTechnicianId: varchar("assigned_technician_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Status logs for tracking device status changes
export const statusLogs = pgTable("status_logs", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
  previousStatus: deviceStatusEnum("previous_status"),
  newStatus: deviceStatusEnum("new_status").notNull(),
  changedBy: varchar("changed_by").notNull().references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Deliveries table for tracking customer deliveries
export const deliveries = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
  deliveryDate: timestamp("delivery_date").defaultNow(),
  collectorName: varchar("collector_name").notNull(),
  collectorPhone: varchar("collector_phone"),
  notes: text("notes"),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const userRelations = relations(users, ({ many }) => ({
  assignedDevices: many(devices, { relationName: "technician" }),
  statusLogs: many(statusLogs),
  deliveries: many(deliveries),
}));

export const customerRelations = relations(customers, ({ many }) => ({
  devices: many(devices),
}));

export const vendorRelations = relations(vendors, ({ many }) => ({
  devices: many(devices),
}));

export const brandRelations = relations(brands, ({ many }) => ({
  devices: many(devices),
}));

export const deviceRelations = relations(devices, ({ one, many }) => ({
  customer: one(customers, {
    fields: [devices.customerId],
    references: [customers.id],
  }),
  vendor: one(vendors, {
    fields: [devices.vendorId],
    references: [vendors.id],
  }),
  assignedTechnician: one(users, {
    fields: [devices.assignedTechnicianId],
    references: [users.id],
    relationName: "technician",
  }),
  statusLogs: many(statusLogs),
  deliveries: many(deliveries),
}));

export const statusLogRelations = relations(statusLogs, ({ one }) => ({
  device: one(devices, {
    fields: [statusLogs.deviceId],
    references: [devices.id],
  }),
  technician: one(users, {
    fields: [statusLogs.changedBy],
    references: [users.id],
  }),
}));

export const deliveryRelations = relations(deliveries, ({ one }) => ({
  device: one(devices, {
    fields: [deliveries.deviceId],
    references: [devices.id],
  }),
  createdBy: one(users, {
    fields: [deliveries.createdBy],
    references: [users.id],
  }),
}));

// Schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type Vendor = typeof vendors.$inferSelect;

export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  receivedDate: z.union([z.string(), z.date()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ).optional(),
});
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Device = typeof devices.$inferSelect;

export const insertStatusLogSchema = createInsertSchema(statusLogs).omit({
  id: true,
  createdAt: true,
});
export type InsertStatusLog = z.infer<typeof insertStatusLogSchema>;
export type StatusLog = typeof statusLogs.$inferSelect;

export const insertDeliverySchema = createInsertSchema(deliveries).omit({
  id: true,
  createdAt: true,
});
export type InsertDelivery = z.infer<typeof insertDeliverySchema>;
export type Delivery = typeof deliveries.$inferSelect;

export const insertBrandSchema = createInsertSchema(brands).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type Brand = typeof brands.$inferSelect;

// Device with relations type
export type DeviceWithRelations = Device & {
  customer: Customer;
  vendor: Vendor | null;
  assignedTechnician: User | null;
  statusLogs: (StatusLog & { technician: User })[];
  deliveries: (Delivery & { createdBy: User })[];
};

// Status update type
export type UpdateDeviceStatus = {
  deviceId: number;
  newStatus: string;
  changedBy: string;
  notes?: string;
};

// For auth (required)
export type UpsertUser = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
};