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
  "warranty_check",
  "warranty_expired", 
  "sent_to_vendor",
  "with_vendor",
  "received_from_vendor",
  "ready_for_delivery",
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

// Audit Log Enums
export const auditActionEnum = pgEnum("audit_action", [
  "create", "update", "delete", "login", "logout", "status_change", "assign", "archive", "restore"
]);
export const auditEntityEnum = pgEnum("audit_entity", [
  "device", "customer", "user", "vendor", "ticket", "delivery", "internal_note", "system_settings"
]);

// Performance Analytics Enums
export const performanceMetricEnum = pgEnum("performance_metric", [
  "repair_time", "response_time", "completion_rate", "customer_satisfaction", "efficiency_score"
]);
export const performancePeriodEnum = pgEnum("performance_period", [
  "daily", "weekly", "monthly", "quarterly", "yearly"
]);

// Inventory Management Enums
export const inventoryTransactionTypeEnum = pgEnum("inventory_transaction_type", [
  "purchase", "sale", "adjustment", "transfer", "return", "damage", "theft", "repair_use"
]);
export const stockAlertTypeEnum = pgEnum("stock_alert_type", [
  "low_stock", "out_of_stock", "overstock", "expired", "damaged"
]);

// Quality & Review System Enums
export const reviewStatusEnum = pgEnum("review_status", [
  "pending", "approved", "rejected", "in_review", "revision_required"
]);
export const qualityRatingEnum = pgEnum("quality_rating", [
  "excellent", "good", "satisfactory", "needs_improvement", "poor"
]);

// Supplier Integration Enums
export const supplierStatusEnum = pgEnum("supplier_status", [
  "active", "inactive", "suspended", "blacklisted", "pending_approval"
]);
export const supplierTypeEnum = pgEnum("supplier_type", [
  "manufacturer", "distributor", "repair_center", "parts_supplier", "logistics"
]);

// Appointment Scheduling Enums
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "scheduled", "confirmed", "in_progress", "completed", "cancelled", "rescheduled"
]);
export const appointmentTypeEnum = pgEnum("appointment_type", [
  "pickup", "delivery", "consultation", "repair", "maintenance", "follow_up"
]);
export const reminderTypeEnum = pgEnum("reminder_type", [
  "email", "sms", "push", "in_app"
]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"
]);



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
  vendorId: integer("vendor_id").references(() => vendors.id).notNull(), // Made mandatory
  model: varchar("model", { length: 255 }).notNull(),
  serialNumber: varchar("serial_number", { length: 255 }).notNull(),
  issueDescription: text("issue_description").notNull(),
  status: deviceStatusEnum("status").default("warranty_check").notNull(),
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
  domainName: varchar("domain_name"),
  websiteTitle: varchar("website_title").default("Warranty Management System"),
  baseUrl: varchar("base_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Audit Logs table for comprehensive activity tracking
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  action: auditActionEnum("action").notNull(),
  entity: auditEntityEnum("entity").notNull(),
  entityId: varchar("entity_id").notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  userName: varchar("user_name").notNull(),
  userRole: userRoleEnum("user_role").notNull(),
  details: jsonb("details").default({}).notNull(), // Contains before/after data, IP, etc.
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
}, (table) => [
  index("idx_audit_logs_user_id").on(table.userId),
  index("idx_audit_logs_entity").on(table.entity),
  index("idx_audit_logs_timestamp").on(table.timestamp),
  index("idx_audit_logs_action").on(table.action),
]);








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

// Audit Logs Relations
export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// Performance Analytics Tables
export const performanceMetrics = pgTable("performance_metrics", {
  id: serial("id").primaryKey(),
  technicianId: varchar("technician_id").references(() => users.id),
  metric: performanceMetricEnum("metric").notNull(),
  value: numeric("value", { precision: 10, scale: 2 }).notNull(),
  period: performancePeriodEnum("period").notNull(),
  recordDate: timestamp("record_date").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const technicianStats = pgTable("technician_stats", {
  id: serial("id").primaryKey(),
  technicianId: varchar("technician_id").references(() => users.id).notNull(),
  totalDevicesAssigned: integer("total_devices_assigned").default(0).notNull(),
  totalDevicesCompleted: integer("total_devices_completed").default(0).notNull(),
  totalRepairTime: integer("total_repair_time").default(0).notNull(), // in minutes
  averageRepairTime: numeric("average_repair_time", { precision: 10, scale: 2 }).default("0").notNull(),
  completionRate: numeric("completion_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  customerSatisfactionScore: numeric("customer_satisfaction_score", { precision: 3, scale: 2 }).default("0").notNull(),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const deviceTypeStats = pgTable("device_type_stats", {
  id: serial("id").primaryKey(),
  deviceType: varchar("device_type").notNull(),
  totalDevices: integer("total_devices").default(0).notNull(),
  averageRepairTime: numeric("average_repair_time", { precision: 10, scale: 2 }).default("0").notNull(),
  failureRate: numeric("failure_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  mostCommonIssue: text("most_common_issue"),
  repairSuccessRate: numeric("repair_success_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const kpiMetrics = pgTable("kpi_metrics", {
  id: serial("id").primaryKey(),
  metricName: varchar("metric_name").notNull(),
  metricValue: numeric("metric_value", { precision: 10, scale: 2 }).notNull(),
  targetValue: numeric("target_value", { precision: 10, scale: 2 }),
  period: performancePeriodEnum("period").notNull(),
  calculatedAt: timestamp("calculated_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Performance Relations
export const performanceMetricsRelations = relations(performanceMetrics, ({ one }) => ({
  technician: one(users, {
    fields: [performanceMetrics.technicianId],
    references: [users.id],
  }),
}));

export const technicianStatsRelations = relations(technicianStats, ({ one }) => ({
  technician: one(users, {
    fields: [technicianStats.technicianId],
    references: [users.id],
  }),
}));

// Inventory Management Tables
export const inventoryCategories = pgTable("inventory_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => inventoryCategories.id),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  partNumber: varchar("part_number", { length: 100 }),
  brand: varchar("brand", { length: 100 }),
  model: varchar("model", { length: 100 }),
  currentStock: integer("current_stock").default(0).notNull(),
  minStock: integer("min_stock").default(0).notNull(),
  maxStock: integer("max_stock").default(0).notNull(),
  unitCost: numeric("unit_cost", { precision: 10, scale: 2 }).default("0").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).default("0").notNull(),
  supplier: varchar("supplier", { length: 255 }),
  location: varchar("location", { length: 255 }),
  serialNumbers: text("serial_numbers").array(),
  notes: text("notes"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const inventoryTransactions = pgTable("inventory_transactions", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => inventoryItems.id).notNull(),
  type: inventoryTransactionTypeEnum("type").notNull(),
  quantity: integer("quantity").notNull(),
  unitCost: numeric("unit_cost", { precision: 10, scale: 2 }),
  reference: varchar("reference", { length: 255 }),
  deviceId: integer("device_id").references(() => devices.id),
  performedBy: varchar("performed_by").references(() => users.id).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stockAlerts = pgTable("stock_alerts", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => inventoryItems.id).notNull(),
  alertType: stockAlertTypeEnum("alert_type").notNull(),
  threshold: integer("threshold").notNull(),
  currentStock: integer("current_stock").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

// Inventory Relations
export const inventoryCategoriesRelations = relations(inventoryCategories, ({ one, many }) => ({
  parent: one(inventoryCategories, {
    fields: [inventoryCategories.parentId],
    references: [inventoryCategories.id],
  }),
  children: many(inventoryCategories),
  items: many(inventoryItems),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ one, many }) => ({
  category: one(inventoryCategories, {
    fields: [inventoryItems.categoryId],
    references: [inventoryCategories.id],
  }),
  transactions: many(inventoryTransactions),
  stockAlerts: many(stockAlerts),
}));

export const inventoryTransactionsRelations = relations(inventoryTransactions, ({ one }) => ({
  item: one(inventoryItems, {
    fields: [inventoryTransactions.itemId],
    references: [inventoryItems.id],
  }),
  device: one(devices, {
    fields: [inventoryTransactions.deviceId],
    references: [devices.id],
  }),
  performedByUser: one(users, {
    fields: [inventoryTransactions.performedBy],
    references: [users.id],
  }),
}));

export const stockAlertsRelations = relations(stockAlerts, ({ one }) => ({
  item: one(inventoryItems, {
    fields: [stockAlerts.itemId],
    references: [inventoryItems.id],
  }),
}));

// Quality & Review System Tables
export const qualityChecks = pgTable("quality_checks", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  checklistId: integer("checklist_id").references(() => qualityChecklists.id).notNull(),
  performedBy: varchar("performed_by").references(() => users.id).notNull(),
  status: reviewStatusEnum("status").default("pending").notNull(),
  overallRating: qualityRatingEnum("overall_rating"),
  score: numeric("score", { precision: 5, scale: 2 }),
  notes: text("notes"),
  attachments: text("attachments").array(),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const qualityChecklists = pgTable("quality_checklists", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  deviceTypes: text("device_types").array(),
  items: jsonb("items").notNull(),
  minPassingScore: numeric("min_passing_score", { precision: 5, scale: 2 }).default("70").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const qualityCheckItems = pgTable("quality_check_items", {
  id: serial("id").primaryKey(),
  checkId: integer("check_id").references(() => qualityChecks.id).notNull(),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  isPassed: boolean("is_passed").notNull(),
  score: numeric("score", { precision: 5, scale: 2 }),
  notes: text("notes"),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Supplier Integration Tables
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: supplierTypeEnum("type").notNull(),
  status: supplierStatusEnum("status").default("pending_approval").notNull(),
  contactName: varchar("contact_name", { length: 255 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  address: text("address"),
  website: varchar("website", { length: 255 }),
  taxId: varchar("tax_id", { length: 100 }),
  bankDetails: jsonb("bank_details"),
  certifications: text("certifications").array(),
  serviceAreas: text("service_areas").array(),
  rating: numeric("rating", { precision: 3, scale: 2 }).default("0").notNull(),
  notes: text("notes"),
  contractStartDate: timestamp("contract_start_date"),
  contractEndDate: timestamp("contract_end_date"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const supplierServices = pgTable("supplier_services", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id).notNull(),
  serviceName: varchar("service_name", { length: 255 }).notNull(),
  description: text("description"),
  cost: numeric("cost", { precision: 10, scale: 2 }),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  estimatedTime: integer("estimated_time"), // in minutes
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const supplierOrders = pgTable("supplier_orders", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id).notNull(),
  orderNumber: varchar("order_number", { length: 100 }).notNull(),
  deviceId: integer("device_id").references(() => devices.id),
  serviceId: integer("service_id").references(() => supplierServices.id),
  status: orderStatusEnum("status").default("pending").notNull(),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  orderDate: timestamp("order_date").defaultNow().notNull(),
  expectedDelivery: timestamp("expected_delivery"),
  actualDelivery: timestamp("actual_delivery"),
  notes: text("notes"),
  attachments: text("attachments").array(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Appointment Scheduling Tables
export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  deviceId: integer("device_id").references(() => devices.id),
  assignedTo: varchar("assigned_to").references(() => users.id),
  type: appointmentTypeEnum("type").notNull(),
  status: appointmentStatusEnum("status").default("scheduled").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  scheduledDate: timestamp("scheduled_date").notNull(),
  duration: integer("duration").default(60).notNull(), // in minutes
  location: text("location"),
  notes: text("notes"),
  reminderSent: boolean("reminder_sent").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const appointmentReminders = pgTable("appointment_reminders", {
  id: serial("id").primaryKey(),
  appointmentId: integer("appointment_id").references(() => appointments.id).notNull(),
  reminderType: reminderTypeEnum("reminder_type").notNull(),
  scheduledFor: timestamp("scheduled_for").notNull(),
  sent: boolean("sent").default(false).notNull(),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});



// Insert schemas
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format"),
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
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

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
}).extend({
  action: z.enum(["create", "update", "delete", "login", "logout", "status_change", "assign", "archive", "restore"]),
  entity: z.enum(["device", "customer", "user", "vendor", "ticket", "delivery", "internal_note", "system_settings"]),
  entityId: z.string().min(1, "Entity ID is required"),
  userId: z.string().min(1, "User ID is required"),
  userName: z.string().min(1, "User name is required"),
  userRole: z.enum(["admin", "technician", "support"]),
  details: z.record(z.any()).default({}),
  ipAddress: z.string().max(45).optional(),
  userAgent: z.string().optional(),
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

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;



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
