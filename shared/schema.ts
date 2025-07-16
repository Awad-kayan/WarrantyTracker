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
  index,
  unique,
  numeric
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRoleEnum = pgEnum("user_role", ["admin", "technician", "support"]);
export const deviceStatusEnum = pgEnum("device_status", [
  "under_review",
  "repair_in_progress", 
  "repaired_ready",
  "sent_to_agent",
  "awaiting_replacement",
  "replaced_ready",
  "delivered_to_customer",
  "archived"
]);
export const warrantyStatusEnum = pgEnum("warranty_status", [
  "under_warranty",
  "warranty_expired", 
  "extended_warranty"
]);

// AI Predictive Maintenance Engine Enums
export const riskLevelEnum = pgEnum("risk_level", ["low", "medium", "high", "critical"]);
export const alertTypeEnum = pgEnum("alert_type", ["maintenance_due", "failure_predicted", "performance_degradation", "warranty_expiry"]);
export const alertSeverityEnum = pgEnum("alert_severity", ["low", "medium", "high", "critical"]);

// Advanced Workflow Automation Enums
export const triggerTypeEnum = pgEnum("trigger_type", ["device_status_change", "time_based", "performance_threshold", "manual_trigger"]);
export const workflowPriorityEnum = pgEnum("workflow_priority", ["low", "medium", "high", "critical"]);
export const executionStatusEnum = pgEnum("execution_status", ["pending", "running", "completed", "failed", "cancelled"]);
export const actionStatusEnum = pgEnum("action_status", ["pending", "completed", "failed", "skipped"]);

// CRM Quotation System Enums
export const productCategoryEnum = pgEnum("product_category", ["routers", "switches", "access_points", "firewalls", "cables", "adapters", "accessories"]);
export const quotationStatusEnum = pgEnum("quotation_status", ["draft", "sent", "accepted", "rejected", "expired", "converted"]);
export const quotationValidityEnum = pgEnum("quotation_validity", ["7_days", "15_days", "30_days", "60_days", "90_days"]);
export const paymentTermsEnum = pgEnum("payment_terms", ["net_30", "net_60", "net_90", "cash_on_delivery", "advance_payment"]);

// CRM Sales Pipeline Enums
export const orderStatusEnum = pgEnum("order_status", ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"]);
export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "sent", "paid", "overdue", "cancelled", "refunded"]);
export const shippingStatusEnum = pgEnum("shipping_status", ["pending", "preparing", "shipped", "in_transit", "delivered", "returned"]);
export const fulfillmentStatusEnum = pgEnum("fulfillment_status", ["pending", "processing", "partially_fulfilled", "fulfilled", "cancelled"]);

// Session storage table (mandatory for auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  password: varchar("password"), // For user management
  role: userRoleEnum("role").default("support").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Customers
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 255 }),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vendors
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  address: text("address"),
  website: varchar("website", { length: 255 }),
  notes: text("notes"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Devices
export const devices = pgTable("devices", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  vendorId: integer("vendor_id").references(() => vendors.id),
  model: varchar("model", { length: 255 }).notNull(),
  serialNumber: varchar("serial_number", { length: 255 }).notNull(),
  issueDescription: text("issue_description").notNull(),
  status: deviceStatusEnum("status").default("under_review").notNull(),
  warrantyStatus: warrantyStatusEnum("warranty_status").default("under_warranty").notNull(),
  receivedDate: timestamp("received_date").notNull(),
  statusHistory: jsonb("status_history").default([]).notNull(),
  assignedTechnicianId: varchar("assigned_technician_id").references(() => users.id),
  replacementIssued: boolean("replacement_issued").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique().on(table.serialNumber),
]);

// Status Logs
export const statusLogs = pgTable("status_logs", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  oldStatus: deviceStatusEnum("old_status"),
  newStatus: deviceStatusEnum("new_status").notNull(),
  notes: text("notes"),
  technicianId: varchar("technician_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Agent Tickets
export const agentTickets = pgTable("agent_tickets", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  message: text("message").notNull(),
  priority: varchar("priority", { length: 50 }).default("medium").notNull(),
  status: varchar("status", { length: 50 }).default("open").notNull(),
  notes: text("notes"), // Additional notes field
  attachmentUrl: text("attachment_url"), // URL to uploaded attachment
  attachmentType: varchar("attachment_type", { length: 20 }), // 'pdf' or 'image'
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Deliveries
export const deliveries = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  recipientName: varchar("recipient_name", { length: 255 }).notNull(),
  recipientPhone: varchar("recipient_phone", { length: 50 }),
  deliveryAddress: text("delivery_address").notNull(),
  deliveryDate: timestamp("delivery_date").notNull(),
  deliveredDate: timestamp("delivered_date"),
  deliveredBy: varchar("delivered_by", { length: 255 }),
  signature: text("signature"), // Base64 encoded signature
  attachmentUrl: text("attachment_url"), // URL to uploaded attachment
  attachmentType: varchar("attachment_type", { length: 20 }), // 'pdf' or 'image'
  notes: text("notes"),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tickets
export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  ticketNumber: varchar("ticket_number", { length: 50 }).unique().notNull(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  status: varchar("status", { length: 50 }).default("open").notNull(),
  notes: text("notes"),
  attachmentUrl: text("attachment_url"), // URL to uploaded attachment
  attachmentType: varchar("attachment_type", { length: 20 }), // 'pdf' or 'image'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Internal Notes
export const internalNotes = pgTable("internal_notes", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  content: text("content").notNull(),
  priority: varchar("priority", { length: 20 }),
  attachmentUrl: text("attachment_url"),
  attachmentType: varchar("attachment_type", { length: 100 }),
  attachmentName: varchar("attachment_name", { length: 255 }),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// API Keys table for token-based authentication
export const apiKeys = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  keyHash: varchar("key_hash", { length: 255 }).notNull(),
  keyPrefix: varchar("key_prefix", { length: 32 }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  permissions: jsonb("permissions").default([]).notNull(), // Array of permissions like ["devices:read", "devices:write", "tickets:read"]
  isActive: boolean("is_active").default(true).notNull(),
  lastUsed: timestamp("last_used"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System settings table for branding customization
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  logoUrl: varchar("logo_url"),
  primaryColor: varchar("primary_color").default("#2563eb"),
  accentColor: varchar("accent_color").default("#7c3aed"),
  showLogoInHeader: boolean("show_logo_in_header").default(true),
  darkMode: boolean("dark_mode").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CRM Product Management Tables
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: productCategoryEnum("category").notNull(),
  sku: varchar("sku", { length: 100 }).unique().notNull(),
  price: numeric("price").notNull(), // Price in decimal
  costPrice: numeric("cost_price"), // Cost price in decimal
  brand: varchar("brand", { length: 100 }),
  model: varchar("model", { length: 100 }),
  specifications: jsonb("specifications"), // JSON field for technical specs
  stockQuantity: integer("stock_quantity").default(0),
  minimumStock: integer("minimum_stock").default(0),
  isActive: boolean("is_active").default(true),
  imageUrl: varchar("image_url"),
  warrantyPeriod: integer("warranty_period"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CRM Quotation Management Tables
export const quotations = pgTable("quotations", {
  id: serial("id").primaryKey(),
  quotationNumber: varchar("quotation_number", { length: 50 }).unique().notNull(),
  title: varchar("title", { length: 255 }).notNull(), // Quotation Title
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  clientName: varchar("client_name", { length: 255 }).notNull(), // Client Name
  clientEmail: varchar("client_email", { length: 255 }).notNull(), // Email Address
  clientPhone: varchar("client_phone", { length: 50 }).notNull(), // Phone Number
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  status: quotationStatusEnum("status").default("draft").notNull(),
  validityPeriod: quotationValidityEnum("validity_period").default("30_days").notNull(),
  paymentTerms: paymentTermsEnum("payment_terms").default("net_30").notNull(),
  subtotal: integer("subtotal").notNull(), // Subtotal in cents
  taxRate: integer("tax_rate").default(0), // Tax rate in basis points (e.g., 1500 = 15%)
  taxAmount: integer("tax_amount").default(0), // Tax amount in cents
  discountType: varchar("discount_type", { length: 20 }).default("amount"), // "percentage" or "amount"
  discountValue: integer("discount_value").default(0), // Discount value (percentage or amount in cents)
  discountAmount: integer("discount_amount").default(0), // Calculated discount amount in cents
  totalAmount: integer("total_amount").notNull(), // Total amount in cents
  notes: text("notes"),
  internalNotes: text("internal_notes"),
  sentDate: timestamp("sent_date"),
  expiryDate: timestamp("expiry_date"),
  acceptedDate: timestamp("accepted_date"),
  rejectedDate: timestamp("rejected_date"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CRM Quotation Items Table
export const quotationItems = pgTable("quotation_items", {
  id: serial("id").primaryKey(),
  quotationId: integer("quotation_id").references(() => quotations.id, { onDelete: "cascade" }).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  modelNumber: varchar("model_number", { length: 100 }).notNull(), // Model Number
  description: text("description").notNull(), // Description
  quantity: integer("quantity").notNull(), // Quantity
  unitPrice: integer("unit_price").notNull(), // Unit price in cents
  cost: integer("cost").notNull(), // Cost in cents
  itemDiscountType: varchar("item_discount_type", { length: 20 }).default("none"), // "none", "percentage", "amount"
  itemDiscountValue: integer("item_discount_value").default(0), // Item-level discount value
  itemDiscountAmount: integer("item_discount_amount").default(0), // Item-level discount amount in cents
  totalPrice: integer("total_price").notNull(), // Total price in cents (after item discount)
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// CRM Communication Log Table
export const communicationLogs = pgTable("communication_logs", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  quotationId: integer("quotation_id").references(() => quotations.id),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // email, call, meeting, note
  subject: varchar("subject", { length: 255 }),
  content: text("content").notNull(),
  attachmentUrl: varchar("attachment_url"),
  attachmentType: varchar("attachment_type", { length: 20 }),
  scheduledDate: timestamp("scheduled_date"),
  completedDate: timestamp("completed_date"),
  isFollowUp: boolean("is_follow_up").default(false),
  followUpDate: timestamp("follow_up_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

// CRM Follow-up Reminders Table
export const followUpReminders = pgTable("follow_up_reminders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  quotationId: integer("quotation_id").references(() => quotations.id),
  userId: varchar("user_id").references(() => users.id).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  reminderDate: timestamp("reminder_date").notNull(),
  isCompleted: boolean("is_completed").default(false),
  completedDate: timestamp("completed_date"),
  priority: varchar("priority", { length: 20 }).default("medium"), // high, medium, low
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CRM Sales Pipeline Tables
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: varchar("order_number", { length: 50 }).unique().notNull(),
  quotationId: integer("quotation_id").references(() => quotations.id),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  status: orderStatusEnum("status").default("pending").notNull(),
  fulfillmentStatus: fulfillmentStatusEnum("fulfillment_status").default("pending").notNull(),
  shippingStatus: shippingStatusEnum("shipping_status").default("pending").notNull(),
  paymentTerms: paymentTermsEnum("payment_terms").default("net_30").notNull(),
  subtotal: integer("subtotal").notNull(), // Subtotal in cents
  taxRate: integer("tax_rate").default(0), // Tax rate in basis points
  taxAmount: integer("tax_amount").default(0), // Tax amount in cents
  shippingCost: integer("shipping_cost").default(0), // Shipping cost in cents
  discountAmount: integer("discount_amount").default(0), // Discount in cents
  totalAmount: integer("total_amount").notNull(), // Total amount in cents
  notes: text("notes"),
  internalNotes: text("internal_notes"),
  expectedDeliveryDate: timestamp("expected_delivery_date"),
  shippedDate: timestamp("shipped_date"),
  deliveredDate: timestamp("delivered_date"),
  cancelledDate: timestamp("cancelled_date"),
  cancellationReason: text("cancellation_reason"),
  shippingAddress: jsonb("shipping_address"), // Address object
  billingAddress: jsonb("billing_address"), // Address object
  trackingNumber: varchar("tracking_number", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(), // Unit price in cents
  totalPrice: integer("total_price").notNull(), // Total price in cents
  description: text("description"), // Custom description override
  notes: text("notes"),
  fulfilledQuantity: integer("fulfilled_quantity").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: varchar("invoice_number", { length: 50 }).unique().notNull(),
  orderId: integer("order_id").references(() => orders.id),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  status: invoiceStatusEnum("status").default("draft").notNull(),
  paymentTerms: paymentTermsEnum("payment_terms").default("net_30").notNull(),
  subtotal: integer("subtotal").notNull(), // Subtotal in cents
  taxRate: integer("tax_rate").default(0), // Tax rate in basis points
  taxAmount: integer("tax_amount").default(0), // Tax amount in cents
  discountAmount: integer("discount_amount").default(0), // Discount in cents
  totalAmount: integer("total_amount").notNull(), // Total amount in cents
  paidAmount: integer("paid_amount").default(0), // Paid amount in cents
  notes: text("notes"),
  internalNotes: text("internal_notes"),
  issueDate: timestamp("issue_date").defaultNow(),
  dueDate: timestamp("due_date").notNull(),
  paidDate: timestamp("paid_date"),
  reminderSentDate: timestamp("reminder_sent_date"),
  billingAddress: jsonb("billing_address"), // Address object
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").references(() => invoices.id, { onDelete: "cascade" }).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(), // Unit price in cents
  totalPrice: integer("total_price").notNull(), // Total price in cents
  description: text("description"), // Custom description override
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// AI Predictive Maintenance Engine Tables
export const deviceHealthAnalysis = pgTable("device_health_analysis", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  healthScore: integer("health_score").notNull(), // 0-100
  riskLevel: riskLevelEnum("risk_level").notNull(),
  failureProbability: integer("failure_probability").notNull(), // 0-100
  timeToFailure: integer("time_to_failure"), // days
  confidence: integer("confidence").notNull(), // 0-100
  mainFactors: jsonb("main_factors").default([]).notNull(), // Array of strings
  recommendations: jsonb("recommendations").default([]).notNull(), // Array of strings
  analysisDate: timestamp("analysis_date").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique().on(table.deviceId, table.analysisDate),
]);

export const predictiveAlerts = pgTable("predictive_alerts", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  alertType: alertTypeEnum("alert_type").notNull(),
  severity: alertSeverityEnum("severity").notNull(),
  message: text("message").notNull(),
  description: text("description"),
  recommendedActions: jsonb("recommended_actions").default([]).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  acknowledgedAt: timestamp("acknowledged_at"),
  acknowledgedBy: varchar("acknowledged_by").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Advanced Workflow Automation Tables
export const workflowRules = pgTable("workflow_rules", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  triggerType: triggerTypeEnum("trigger_type").notNull(),
  triggerConditions: jsonb("trigger_conditions").default({}).notNull(),
  actions: jsonb("actions").default([]).notNull(),
  priority: workflowPriorityEnum("priority").default("medium").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  executionCount: integer("execution_count").default(0).notNull(),
  lastTriggered: timestamp("last_triggered"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowExecutions = pgTable("workflow_executions", {
  id: serial("id").primaryKey(),
  ruleId: integer("rule_id").references(() => workflowRules.id, { onDelete: "cascade" }).notNull(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }),
  triggerData: jsonb("trigger_data").default({}).notNull(),
  status: executionStatusEnum("status").default("pending").notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  results: jsonb("results").default({}).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowActions = pgTable("workflow_actions", {
  id: serial("id").primaryKey(),
  executionId: integer("execution_id").references(() => workflowExecutions.id, { onDelete: "cascade" }).notNull(),
  actionType: varchar("action_type", { length: 100 }).notNull(),
  actionData: jsonb("action_data").default({}).notNull(),
  status: actionStatusEnum("status").default("pending").notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  result: jsonb("result").default({}).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const customersRelations = relations(customers, ({ many }) => ({
  devices: many(devices),
}));

export const vendorsRelations = relations(vendors, ({ many }) => ({
  devices: many(devices),
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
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
  }),
  statusLogs: many(statusLogs),
  agentTickets: many(agentTickets),
  deliveries: many(deliveries),
  tickets: many(tickets),
  internalNotes: many(internalNotes),
}));

export const statusLogsRelations = relations(statusLogs, ({ one }) => ({
  device: one(devices, {
    fields: [statusLogs.deviceId],
    references: [devices.id],
  }),
  technician: one(users, {
    fields: [statusLogs.technicianId],
    references: [users.id],
  }),
}));

export const agentTicketsRelations = relations(agentTickets, ({ one }) => ({
  device: one(devices, {
    fields: [agentTickets.deviceId],
    references: [devices.id],
  }),
  createdBy: one(users, {
    fields: [agentTickets.createdById],
    references: [users.id],
  }),
}));

export const deliveriesRelations = relations(deliveries, ({ one }) => ({
  device: one(devices, {
    fields: [deliveries.deviceId],
    references: [devices.id],
  }),
  createdBy: one(users, {
    fields: [deliveries.createdById],
    references: [users.id],
  }),
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
  device: one(devices, {
    fields: [tickets.deviceId],
    references: [devices.id],
  }),
  createdBy: one(users, {
    fields: [tickets.createdById],
    references: [users.id],
  }),
}));

export const internalNotesRelations = relations(internalNotes, ({ one }) => ({
  device: one(devices, {
    fields: [internalNotes.deviceId],
    references: [devices.id],
  }),
  createdBy: one(users, {
    fields: [internalNotes.createdById],
    references: [users.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  user: one(users, {
    fields: [apiKeys.userId],
    references: [users.id],
  }),
}));

// AI Relations
export const deviceHealthAnalysisRelations = relations(deviceHealthAnalysis, ({ one }) => ({
  device: one(devices, {
    fields: [deviceHealthAnalysis.deviceId],
    references: [devices.id],
  }),
}));

export const predictiveAlertsRelations = relations(predictiveAlerts, ({ one }) => ({
  device: one(devices, {
    fields: [predictiveAlerts.deviceId],
    references: [devices.id],
  }),
  acknowledgedBy: one(users, {
    fields: [predictiveAlerts.acknowledgedBy],
    references: [users.id],
  }),
  resolvedBy: one(users, {
    fields: [predictiveAlerts.resolvedBy],
    references: [users.id],
  }),
}));

export const workflowRulesRelations = relations(workflowRules, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [workflowRules.createdBy],
    references: [users.id],
  }),
  executions: many(workflowExecutions),
}));

export const workflowExecutionsRelations = relations(workflowExecutions, ({ one, many }) => ({
  rule: one(workflowRules, {
    fields: [workflowExecutions.ruleId],
    references: [workflowRules.id],
  }),
  device: one(devices, {
    fields: [workflowExecutions.deviceId],
    references: [devices.id],
  }),
  actions: many(workflowActions),
}));

export const workflowActionsRelations = relations(workflowActions, ({ one }) => ({
  execution: one(workflowExecutions, {
    fields: [workflowActions.executionId],
    references: [workflowExecutions.id],
  }),
}));

// CRM Relations
export const productsRelations = relations(products, ({ many }) => ({
  quotationItems: many(quotationItems),
  orderItems: many(orderItems),
  invoiceItems: many(invoiceItems),
}));

export const quotationsRelations = relations(quotations, ({ one, many }) => ({
  customer: one(customers, {
    fields: [quotations.customerId],
    references: [customers.id],
  }),
  createdBy: one(users, {
    fields: [quotations.createdById],
    references: [users.id],
  }),
  items: many(quotationItems),
  orders: many(orders),
  communicationLogs: many(communicationLogs),
  followUpReminders: many(followUpReminders),
}));

export const quotationItemsRelations = relations(quotationItems, ({ one }) => ({
  quotation: one(quotations, {
    fields: [quotationItems.quotationId],
    references: [quotations.id],
  }),
  product: one(products, {
    fields: [quotationItems.productId],
    references: [products.id],
  }),
}));

export const communicationLogsRelations = relations(communicationLogs, ({ one }) => ({
  customer: one(customers, {
    fields: [communicationLogs.customerId],
    references: [customers.id],
  }),
  quotation: one(quotations, {
    fields: [communicationLogs.quotationId],
    references: [quotations.id],
  }),
  user: one(users, {
    fields: [communicationLogs.userId],
    references: [users.id],
  }),
}));

export const followUpRemindersRelations = relations(followUpReminders, ({ one }) => ({
  customer: one(customers, {
    fields: [followUpReminders.customerId],
    references: [customers.id],
  }),
  quotation: one(quotations, {
    fields: [followUpReminders.quotationId],
    references: [quotations.id],
  }),
  user: one(users, {
    fields: [followUpReminders.userId],
    references: [users.id],
  }),
}));

// Sales Pipeline Relations
export const ordersRelations = relations(orders, ({ one, many }) => ({
  quotation: one(quotations, {
    fields: [orders.quotationId],
    references: [quotations.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  createdBy: one(users, {
    fields: [orders.createdById],
    references: [users.id],
  }),
  items: many(orderItems),
  invoices: many(invoices),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  order: one(orders, {
    fields: [invoices.orderId],
    references: [orders.id],
  }),
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
  createdBy: one(users, {
    fields: [invoices.createdById],
    references: [users.id],
  }),
  items: many(invoiceItems),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
  product: one(products, {
    fields: [invoiceItems.productId],
    references: [products.id],
  }),
}));

// Insert schemas
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format"),
  phone: z.string().min(1, "Phone is required"),
});

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Vendor name is required"),
  contactEmail: z.string().email("Invalid email format").optional(),
  contactPhone: z.string().optional(),
  address: z.string().optional(),
  website: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  receivedDate: z.coerce.date(),
  vendorId: z.number().optional(),
  assignedTechnicianId: z.string().optional(),
});

export const insertStatusLogSchema = createInsertSchema(statusLogs).omit({
  id: true,
  createdAt: true,
});

export const insertAgentTicketSchema = createInsertSchema(agentTickets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  deviceId: z.number().min(1, "Device is required"),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Message is required"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).default("open"),
  notes: z.string().optional(),
  attachmentUrl: z.string().optional(),
  attachmentType: z.enum(["pdf", "image"]).optional(),
});

export const insertDeliverySchema = createInsertSchema(deliveries).omit({
  id: true,
  createdAt: true,
}).extend({
  deliveryDate: z.coerce.date(),
  deliveredDate: z.coerce.date().optional(),
  attachmentUrl: z.string().optional(),
  attachmentType: z.string().optional(),
});

export const insertTicketSchema = createInsertSchema(tickets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  deviceId: z.number().min(1, "Device is required"),
  notes: z.string().min(1, "Notes are required"),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).default("open"),
});

export const insertInternalNoteSchema = createInsertSchema(internalNotes).omit({
  id: true,
  createdAt: true,
}).extend({
  deviceId: z.number().min(1, "Device is required"),
  content: z.string().min(1, "Content is required"),
  priority: z.enum(["high", "medium", "low"]).optional(),
  attachmentUrl: z.string().optional(),
  attachmentType: z.string().optional(),
  attachmentName: z.string().optional(),
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastUsed: true,
}).extend({
  name: z.string().min(1, "API key name is required"),
  permissions: z.array(z.string()).default([]),
  expiresAt: z.coerce.date().optional(),
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
  accentColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color format"),
});

// CRM Insert Schemas
export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Product name is required"),
  category: z.enum(["routers", "switches", "access_points", "firewalls", "cables", "adapters", "accessories"]),
  sku: z.string().min(1, "SKU is required"),
  price: z.coerce.number().min(0, "Price must be positive"),
  costPrice: z.coerce.number().min(0, "Cost price must be positive").optional(),
  stockQuantity: z.coerce.number().min(0, "Stock quantity must be non-negative").default(0),
  minimumStock: z.coerce.number().min(0, "Minimum stock must be non-negative").default(0),
  warrantyPeriod: z.coerce.number().min(0, "Warranty period must be non-negative").optional(),
});

export const insertQuotationSchema = createInsertSchema(quotations).omit({
  id: true,
  quotationNumber: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customerId: z.coerce.number().min(1, "Customer is required"),
  validityPeriod: z.enum(["7_days", "15_days", "30_days", "60_days", "90_days"]).default("30_days"),
  paymentTerms: z.enum(["net_30", "net_60", "net_90", "cash_on_delivery", "advance_payment"]).default("net_30"),
  taxRate: z.coerce.number().min(0).max(10000).default(0), // In basis points
  discountAmount: z.coerce.number().min(0).default(0),
  subtotal: z.coerce.number().min(0).default(0),
  taxAmount: z.coerce.number().min(0).default(0),
  totalAmount: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
  internalNotes: z.string().optional(),
});

export const insertQuotationItemSchema = createInsertSchema(quotationItems).omit({
  id: true,
  createdAt: true,
}).extend({
  quotationId: z.coerce.number().min(1, "Quotation is required"),
  productId: z.coerce.number().min(1, "Product is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0, "Unit price must be positive"),
  totalPrice: z.coerce.number().min(0, "Total price must be positive"),
  notes: z.string().optional(),
});

export const insertCommunicationLogSchema = createInsertSchema(communicationLogs).omit({
  id: true,
  createdAt: true,
}).extend({
  customerId: z.number().min(1, "Customer is required"),
  type: z.enum(["email", "call", "meeting", "note"]),
  content: z.string().min(1, "Content is required"),
  scheduledDate: z.coerce.date().optional(),
  completedDate: z.coerce.date().optional(),
  followUpDate: z.coerce.date().optional(),
});

export const insertFollowUpReminderSchema = createInsertSchema(followUpReminders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customerId: z.number().min(1, "Customer is required"),
  title: z.string().min(1, "Title is required"),
  reminderDate: z.coerce.date(),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
});

// Sales Pipeline Insert Schemas
export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customerId: z.number().min(1, "Customer is required"),
  subtotal: z.number().min(0, "Subtotal must be positive"),
  totalAmount: z.number().min(0, "Total amount must be positive"),
  taxRate: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  shippingCost: z.number().min(0).default(0),
  discountAmount: z.number().min(0).default(0),
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  createdAt: true,
}).extend({
  orderId: z.number().min(1, "Order is required"),
  productId: z.number().min(1, "Product is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.number().min(0, "Unit price must be positive"),
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customerId: z.number().min(1, "Customer is required"),
  subtotal: z.number().min(0, "Subtotal must be positive"),
  totalAmount: z.number().min(0, "Total amount must be positive"),
  taxRate: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  discountAmount: z.number().min(0).default(0),
  paidAmount: z.number().min(0).default(0),
  dueDate: z.coerce.date(),
});

export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({
  id: true,
  createdAt: true,
}).extend({
  invoiceId: z.number().min(1, "Invoice is required"),
  productId: z.number().min(1, "Product is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.number().min(0, "Unit price must be positive"),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type Vendor = typeof vendors.$inferSelect;

export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Device = typeof devices.$inferSelect;

export type InsertStatusLog = z.infer<typeof insertStatusLogSchema>;
export type StatusLog = typeof statusLogs.$inferSelect;

export type InsertAgentTicket = z.infer<typeof insertAgentTicketSchema>;
export type AgentTicket = typeof agentTickets.$inferSelect;

export type InsertDelivery = z.infer<typeof insertDeliverySchema>;
export type Delivery = typeof deliveries.$inferSelect;

export type InsertTicket = z.infer<typeof insertTicketSchema>;
export type Ticket = typeof tickets.$inferSelect;

export type InsertInternalNote = z.infer<typeof insertInternalNoteSchema>;
export type InternalNote = typeof internalNotes.$inferSelect;

export type InsertApiKey = z.infer<typeof insertApiKeySchema>;
export type ApiKey = typeof apiKeys.$inferSelect;

export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;
export type SystemSettings = typeof systemSettings.$inferSelect;

// CRM Types
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

export type InsertQuotation = z.infer<typeof insertQuotationSchema>;
export type Quotation = typeof quotations.$inferSelect;

export type InsertQuotationItem = z.infer<typeof insertQuotationItemSchema>;
export type QuotationItem = typeof quotationItems.$inferSelect;

export type InsertCommunicationLog = z.infer<typeof insertCommunicationLogSchema>;
export type CommunicationLog = typeof communicationLogs.$inferSelect;

export type InsertFollowUpReminder = z.infer<typeof insertFollowUpReminderSchema>;
export type FollowUpReminder = typeof followUpReminders.$inferSelect;

// Sales Pipeline Types
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItems.$inferSelect;

export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;

export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type InvoiceItem = typeof invoiceItems.$inferSelect;

// CRM Types with Relations
export type QuotationWithRelations = Quotation & {
  customer: Customer;
  createdBy: User;
  items: (QuotationItem & { product: Product })[];
  orders: Order[];
  communicationLogs: (CommunicationLog & { user: User })[];
  followUpReminders: (FollowUpReminder & { user: User })[];
};

// Sales Pipeline Types with Relations
export type OrderWithRelations = Order & {
  quotation?: Quotation;
  customer: Customer;
  createdBy: User;
  items: (OrderItem & { product: Product })[];
  invoices: Invoice[];
};

export type InvoiceWithRelations = Invoice & {
  order?: Order;
  customer: Customer;
  createdBy: User;
  items: (InvoiceItem & { product: Product })[];
};

// Device with relations
export type DeviceWithRelations = Device & {
  customer: Customer;
  vendor?: Vendor;
  assignedTechnician?: User;
  statusLogs: (StatusLog & { technician: User })[];
  agentTickets: (AgentTicket & { createdBy: User })[];
  deliveries: (Delivery & { createdBy: User })[];
  tickets: (Ticket & { createdBy: User })[];
  internalNotes: (InternalNote & { createdBy: User })[];
};

// Status update schema
export const updateDeviceStatusSchema = z.object({
  deviceId: z.number(),
  newStatus: z.enum([
    "under_review",
    "repair_in_progress", 
    "repaired_ready",
    "sent_to_agent",
    "awaiting_replacement",
    "replaced_ready",
    "delivered_to_customer"
  ]),
  notes: z.string().optional(),
  technicianId: z.string(),
});

export type UpdateDeviceStatus = z.infer<typeof updateDeviceStatusSchema>;

// User management schemas
export const createUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  password: z.string().min(6),
  role: z.enum(["admin", "technician", "support"]).default("support"),
});

export const updateUserSchema = createUserSchema.partial().extend({
  id: z.string(),
});

export type CreateUser = z.infer<typeof createUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;

// Status History interfaces
export interface StatusHistoryEntry {
  status: string;
  changedAt: string;
  changedBy: string;
  notes?: string;
}

export type StatusHistory = StatusHistoryEntry[];
