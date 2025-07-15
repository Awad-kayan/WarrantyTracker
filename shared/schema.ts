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
  unique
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

// AI Predictive Maintenance Engine Tables
export const deviceHealthScores = pgTable("device_health_scores", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  healthScore: integer("health_score").notNull(), // 0-100 scale
  riskLevel: riskLevelEnum("risk_level").notNull(),
  failurePrediction: jsonb("failure_prediction"), // ML model predictions
  predictedFailureDate: timestamp("predicted_failure_date"),
  confidence: integer("confidence").notNull(), // 0-100 scale
  factors: jsonb("factors"), // Contributing factors to the score
  recommendations: jsonb("recommendations"), // Array of recommended actions
  lastAnalyzed: timestamp("last_analyzed").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const deviceAnalytics = pgTable("device_analytics", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  usagePatterns: jsonb("usage_patterns"), // Historical usage data
  environmentalFactors: jsonb("environmental_factors"), // Temperature, humidity, etc.
  performanceMetrics: jsonb("performance_metrics"), // Speed, efficiency, etc.
  errorFrequency: integer("error_frequency").default(0),
  maintenanceHistory: jsonb("maintenance_history"), // Previous maintenance records
  customerBehavior: jsonb("customer_behavior"), // Usage patterns
  analysisDate: timestamp("analysis_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const predictiveAlerts = pgTable("predictive_alerts", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }).notNull(),
  alertType: alertTypeEnum("alert_type").notNull(),
  severity: alertSeverityEnum("severity").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  recommendedActions: jsonb("recommended_actions"), // Array of actions
  isActive: boolean("is_active").default(true),
  acknowledgedBy: varchar("acknowledged_by").references(() => users.id),
  acknowledgedAt: timestamp("acknowledged_at"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Advanced Workflow Automation Tables
export const workflowRules = pgTable("workflow_rules", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  triggerType: triggerTypeEnum("trigger_type").notNull(),
  triggerConditions: jsonb("trigger_conditions").notNull(), // Conditions to trigger the workflow
  actions: jsonb("actions").notNull(), // Array of actions to execute
  priority: workflowPriorityEnum("priority").default("medium"),
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  lastTriggered: timestamp("last_triggered"),
  executionCount: integer("execution_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowExecutions = pgTable("workflow_executions", {
  id: serial("id").primaryKey(),
  workflowRuleId: integer("workflow_rule_id").references(() => workflowRules.id, { onDelete: "cascade" }).notNull(),
  deviceId: integer("device_id").references(() => devices.id, { onDelete: "cascade" }),
  triggeredBy: varchar("triggered_by").references(() => users.id),
  executionStatus: executionStatusEnum("execution_status").default("pending"),
  executionData: jsonb("execution_data"), // Input data for the workflow
  results: jsonb("results"), // Results of the workflow execution
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const automationLogs = pgTable("automation_logs", {
  id: serial("id").primaryKey(),
  workflowExecutionId: integer("workflow_execution_id").references(() => workflowExecutions.id, { onDelete: "cascade" }).notNull(),
  actionType: varchar("action_type", { length: 100 }).notNull(),
  actionData: jsonb("action_data"),
  status: actionStatusEnum("status").notNull(),
  result: jsonb("result"),
  errorMessage: text("error_message"),
  executedAt: timestamp("executed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const smartAssignmentRules = pgTable("smart_assignment_rules", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  deviceCriteria: jsonb("device_criteria"), // Device matching criteria
  technicianCriteria: jsonb("technician_criteria"), // Technician matching criteria
  priority: integer("priority").default(1), // Rule priority for conflict resolution
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  assignmentCount: integer("assignment_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const technicianWorkloads = pgTable("technician_workloads", {
  id: serial("id").primaryKey(),
  technicianId: varchar("technician_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  currentWorkload: integer("current_workload").default(0),
  maxCapacity: integer("max_capacity").default(10),
  specializations: jsonb("specializations"), // Array of specialization areas
  availability: jsonb("availability"), // Working hours and availability
  performanceMetrics: jsonb("performance_metrics"), // Performance statistics
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations for new tables
export const deviceHealthScoresRelations = relations(deviceHealthScores, ({ one }) => ({
  device: one(devices, {
    fields: [deviceHealthScores.deviceId],
    references: [devices.id],
  }),
}));

export const deviceAnalyticsRelations = relations(deviceAnalytics, ({ one }) => ({
  device: one(devices, {
    fields: [deviceAnalytics.deviceId],
    references: [devices.id],
  }),
}));

export const predictiveAlertsRelations = relations(predictiveAlerts, ({ one }) => ({
  device: one(devices, {
    fields: [predictiveAlerts.deviceId],
    references: [devices.id],
  }),
  acknowledgedByUser: one(users, {
    fields: [predictiveAlerts.acknowledgedBy],
    references: [users.id],
  }),
}));

export const workflowRulesRelations = relations(workflowRules, ({ one, many }) => ({
  createdByUser: one(users, {
    fields: [workflowRules.createdBy],
    references: [users.id],
  }),
  executions: many(workflowExecutions),
}));

export const workflowExecutionsRelations = relations(workflowExecutions, ({ one, many }) => ({
  workflowRule: one(workflowRules, {
    fields: [workflowExecutions.workflowRuleId],
    references: [workflowRules.id],
  }),
  device: one(devices, {
    fields: [workflowExecutions.deviceId],
    references: [devices.id],
  }),
  triggeredByUser: one(users, {
    fields: [workflowExecutions.triggeredBy],
    references: [users.id],
  }),
  logs: many(automationLogs),
}));

export const automationLogsRelations = relations(automationLogs, ({ one }) => ({
  workflowExecution: one(workflowExecutions, {
    fields: [automationLogs.workflowExecutionId],
    references: [workflowExecutions.id],
  }),
}));

export const smartAssignmentRulesRelations = relations(smartAssignmentRules, ({ one }) => ({
  createdByUser: one(users, {
    fields: [smartAssignmentRules.createdBy],
    references: [users.id],
  }),
}));

export const technicianWorkloadsRelations = relations(technicianWorkloads, ({ one }) => ({
  technician: one(users, {
    fields: [technicianWorkloads.technicianId],
    references: [users.id],
  }),
}));

// Insert schemas for new tables
export const insertDeviceHealthScoreSchema = createInsertSchema(deviceHealthScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDeviceAnalyticsSchema = createInsertSchema(deviceAnalytics).omit({
  id: true,
  createdAt: true,
});

export const insertPredictiveAlertSchema = createInsertSchema(predictiveAlerts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkflowRuleSchema = createInsertSchema(workflowRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastTriggered: true,
  executionCount: true,
});

export const insertWorkflowExecutionSchema = createInsertSchema(workflowExecutions).omit({
  id: true,
  createdAt: true,
  startedAt: true,
  completedAt: true,
});

export const insertAutomationLogSchema = createInsertSchema(automationLogs).omit({
  id: true,
  createdAt: true,
  executedAt: true,
});

export const insertSmartAssignmentRuleSchema = createInsertSchema(smartAssignmentRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  assignmentCount: true,
});

export const insertTechnicianWorkloadSchema = createInsertSchema(technicianWorkloads).omit({
  id: true,
  createdAt: true,
  lastUpdated: true,
});

// Types for new tables
export type InsertDeviceHealthScore = z.infer<typeof insertDeviceHealthScoreSchema>;
export type DeviceHealthScore = typeof deviceHealthScores.$inferSelect;

export type InsertDeviceAnalytics = z.infer<typeof insertDeviceAnalyticsSchema>;
export type DeviceAnalytics = typeof deviceAnalytics.$inferSelect;

export type InsertPredictiveAlert = z.infer<typeof insertPredictiveAlertSchema>;
export type PredictiveAlert = typeof predictiveAlerts.$inferSelect;

export type InsertWorkflowRule = z.infer<typeof insertWorkflowRuleSchema>;
export type WorkflowRule = typeof workflowRules.$inferSelect;

export type InsertWorkflowExecution = z.infer<typeof insertWorkflowExecutionSchema>;
export type WorkflowExecution = typeof workflowExecutions.$inferSelect;

export type InsertAutomationLog = z.infer<typeof insertAutomationLogSchema>;
export type AutomationLog = typeof automationLogs.$inferSelect;

export type InsertSmartAssignmentRule = z.infer<typeof insertSmartAssignmentRuleSchema>;
export type SmartAssignmentRule = typeof smartAssignmentRules.$inferSelect;

export type InsertTechnicianWorkload = z.infer<typeof insertTechnicianWorkloadSchema>;
export type TechnicianWorkload = typeof technicianWorkloads.$inferSelect;
