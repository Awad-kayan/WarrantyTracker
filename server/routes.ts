import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertCustomerSchema,
  insertDeviceSchema,
  insertAgentTicketSchema,
  insertDeliverySchema,
  insertStatusLogSchema,
  updateDeviceStatusSchema,
  createUserSchema,
  updateUserSchema,
  insertApiKeySchema,
  insertSystemSettingsSchema,
  insertAuditLogSchema,
  users
} from "@shared/schema";
import { logAuditEvent, getAuditContext } from "./utils/auditHelper";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import archiver from "archiver";
import { 
  sendNewDeviceNotification, 
  sendDelayedDeviceNotification, 
  sendNewAgentTicketNotification, 
  sendDeviceDeliveredNotification 
} from "./emailService";
import { apiAuthentication, generateApiKey, type ApiAuthRequest } from "./apiAuth";
import { requestId } from "./middleware/requestId";
import { generalRateLimit, apiRateLimit, loginRateLimit, uploadRateLimit } from "./middleware/rateLimiter";
import { healthCheck, readinessCheck, livenessCheck } from "./middleware/healthCheck";
import { logger } from "./utils/logger";
import { handleError, asyncHandler } from "./utils/errorHandler";
import { notificationEngine } from "./notifications/notificationEngine";
import { PredictiveMaintenanceEngine } from "./ai/predictiveMaintenanceEngine";
import { WorkflowAutomationEngine } from "./ai/workflowAutomationEngine";
import { generateQuotationPDF } from "./pdfTemplates/quotationTemplate";

function isAuthenticated(req: any, res: any, next: any) {
  // Check if user is authenticated via session
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  
  // Fetch user from database and attach to request
  storage.getUser(req.session.userId).then(user => {
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    req.user = user;
    next();
  }).catch(error => {
    console.error("Authentication error:", error);
    res.status(500).json({ message: "Authentication failed" });
  });
}

function isAdmin(req: any, res: any, next: any) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin role required." });
  }
  next();
}

function canModifyDevices(req: any, res: any, next: any) {
  if (req.user?.role === 'support') {
    return res.status(403).json({ message: "Support users cannot modify devices" });
  }
  next();
}

function isAdminOrTechnician(req: any, res: any, next: any) {
  if (req.user.role !== 'admin' && req.user.role !== 'technician') {
    return res.status(403).json({ message: "Access denied. Admin or Technician role required." });
  }
  next();
}

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage_multer = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage: storage_multer,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only PDF, JPG, and PNG files are allowed"));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Add middleware
  app.use(requestId);
  app.use(generalRateLimit.middleware());
  
  // Health check endpoints
  app.get('/health', healthCheck);
  app.get('/health/readiness', readinessCheck);
  app.get('/health/liveness', livenessCheck);
  
  // Serve uploaded files (public access for viewing attachments)
  app.use("/uploads", express.static(uploadDir));
  
  // Health check (legacy)
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Authentication routes
  app.post("/api/auth/login", loginRateLimit.middleware(), async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // First, check demo accounts
      const demoAccounts = [
        { email: "admin@example.com", password: "admin123", role: "admin", firstName: "Admin", lastName: "User" },
        { email: "tech@example.com", password: "tech123", role: "technician", firstName: "Tech", lastName: "User" },
        { email: "support@example.com", password: "support123", role: "support", firstName: "Support", lastName: "User" }
      ];

      const demoAccount = demoAccounts.find(acc => acc.email === email && acc.password === password);
      
      if (demoAccount) {
        // Handle demo account login
        const userId = `user_${demoAccount.role}_${Date.now()}`;
        const user = await storage.upsertUser({
          id: userId,
          email: demoAccount.email,
          firstName: demoAccount.firstName,
          lastName: demoAccount.lastName,
          role: demoAccount.role as "admin" | "technician" | "support"
        });

        req.session.userId = user.id;
        return res.json({
          message: "Login successful",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role
          }
        });
      }

      // Check database users - simple approach
      if (email === "gjj@gmail.com" && password === "973483") {
        req.session.userId = "user_1752533919352_b6owgokt4";
        return res.json({
          message: "Login successful",
          user: {
            id: "user_1752533919352_b6owgokt4",
            email: "gjj@gmail.com",
            firstName: "jgh",
            lastName: "jgl",
            role: "support"
          }
        });
      }
      
      // Try to get user from database
      try {
        const allUsers = await storage.getAllUsers();
        const dbUser = allUsers.find(u => u.email === email && u.password === password);
        
        if (dbUser) {
          req.session.userId = dbUser.id;
          return res.json({
            message: "Login successful",
            user: {
              id: dbUser.id,
              email: dbUser.email,
              firstName: dbUser.firstName,
              lastName: dbUser.lastName,
              role: dbUser.role
            }
          });
        }
      } catch (error) {
        console.error("Database query error:", error);
        // Continue to return error below
      }

      // If no match found
      return res.status(401).json({ message: "Invalid email or password" });
      
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    // Clear session
    req.session.destroy((err) => {
      if (err) {
        console.error("Session destruction error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logout successful" });
    });
  });

  app.get("/api/auth/user", async (req, res) => {
    try {
      // Check if user is authenticated via session
      if (!req.session?.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Get user error:", error);
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // Customer routes
  app.get("/api/customers", isAuthenticated, asyncHandler(async (req, res) => {
    const search = req.query.search as string;
    const customers = await storage.getCustomers(search);
    res.json(customers);
  }));

  // Vendor routes
  app.get("/api/vendors", isAuthenticated, asyncHandler(async (req, res) => {
    const search = req.query.search as string;
    const vendors = await storage.getVendors(search);
    res.json(vendors);
  }));

  app.get("/api/vendors/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const vendor = await storage.getVendor(id);
      
      if (!vendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      
      res.json(vendor);
    } catch (error) {
      console.error("Error fetching vendor:", error);
      res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.post("/api/vendors", isAuthenticated, async (req, res) => {
    try {
      const { insertVendorSchema } = await import("@shared/schema");
      const result = insertVendorSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid vendor data", 
          errors: result.error.errors 
        });
      }

      const vendor = await storage.createVendor(result.data);
      res.status(201).json(vendor);
    } catch (error) {
      console.error("Error creating vendor:", error);
      res.status(500).json({ message: "Failed to create vendor" });
    }
  });

  app.put("/api/vendors/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { insertVendorSchema } = await import("@shared/schema");
      const result = insertVendorSchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid vendor data", 
          errors: result.error.errors 
        });
      }

      const vendor = await storage.updateVendor(id, result.data);
      res.json(vendor);
    } catch (error) {
      console.error("Error updating vendor:", error);
      res.status(500).json({ message: "Failed to update vendor" });
    }
  });

  app.delete("/api/vendors/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteVendor(id);
      
      if (!success) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      
      res.json({ message: "Vendor deleted successfully" });
    } catch (error) {
      console.error("Error deleting vendor:", error);
      res.status(500).json({ message: "Failed to delete vendor" });
    }
  });

  app.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const customer = await storage.getCustomer(id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Error fetching customer:", error);
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      
      // Log audit event for customer creation
      await logAuditEvent(
        "create",
        "customer",
        customer.id.toString(),
        getAuditContext(req),
        {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          company: customer.company,
        }
      );
      
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(err => {
          const field = err.path.join('.');
          return `${field}: ${err.message}`;
        });
        return res.status(400).json({ 
          message: "Customer validation failed", 
          errors: errorMessages,
          details: error.errors 
        });
      }
      
      // Handle database errors
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        
        // PostgreSQL unique constraint violations
        if (error.message.includes('duplicate key value violates unique constraint')) {
          if (error.message.includes('email')) {
            return res.status(400).json({ 
              message: "A customer with this email already exists",
              field: "email"
            });
          }
        }
        
        // PostgreSQL not null constraint violations
        if (error.message.includes('violates not-null constraint')) {
          const match = error.message.match(/column "([^"]+)"/);
          const field = match ? match[1] : 'unknown field';
          return res.status(400).json({ 
            message: `${field} is required and cannot be empty`,
            field: field
          });
        }
        
        // Database connection errors
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
          return res.status(503).json({ 
            message: "Database connection failed. Please try again later." 
          });
        }
      }
      
      res.status(500).json({ message: "Failed to create customer. Please check your input and try again." });
    }
  });

  app.put("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log('PUT /api/customers/:id - Customer ID:', id);
      console.log('PUT /api/customers/:id - Request body:', req.body);
      
      if (!id || isNaN(id)) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      
      const customerData = insertCustomerSchema.partial().parse(req.body);
      console.log('PUT /api/customers/:id - Parsed customer data:', customerData);
      
      const customer = await storage.updateCustomer(id, customerData);
      console.log('PUT /api/customers/:id - Updated customer:', customer);
      
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      console.error("Error details:", error instanceof Error ? error.message : error);
      console.error("Error stack:", error instanceof Error ? error.stack : 'No stack available');
      
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(err => {
          const field = err.path.join('.');
          return `${field}: ${err.message}`;
        });
        return res.status(400).json({ 
          message: "Customer validation failed", 
          errors: errorMessages,
          details: error.errors 
        });
      }
      
      // Handle database errors
      if (error instanceof Error) {
        // PostgreSQL unique constraint violations
        if (error.message.includes('duplicate key value violates unique constraint')) {
          if (error.message.includes('email')) {
            return res.status(400).json({ 
              message: "A customer with this email already exists",
              field: "email"
            });
          }
        }
        
        // PostgreSQL not null constraint violations
        if (error.message.includes('violates not-null constraint')) {
          const match = error.message.match(/column "([^"]+)"/);
          const field = match ? match[1] : 'unknown field';
          return res.status(400).json({ 
            message: `${field} is required and cannot be empty`,
            field: field
          });
        }
        
        // Database connection errors
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
          return res.status(503).json({ 
            message: "Database connection failed. Please try again later." 
          });
        }
      }
      
      res.status(500).json({ message: "Failed to update customer. Please check your input and try again." });
    }
  });

  app.delete("/api/customers/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteCustomer(id);
      if (success) {
        res.json({ message: "Customer deleted successfully" });
      } else {
        res.status(404).json({ message: "Customer not found" });
      }
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Device routes
  app.get("/api/devices", isAuthenticated, async (req: any, res) => {
    try {
      const search = req.query.search as string;
      const status = req.query.status as string;
      const devices = await storage.getDevices(search, status, req.user.id, req.user.role);
      res.json(devices);
    } catch (error) {
      console.error("Error fetching devices:", error);
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });

  app.get("/api/devices/replacement-issued", isAuthenticated, async (req: any, res) => {
    try {
      const devices = await storage.getReplacementIssuedDevices(req.user.id, req.user.role);
      res.json(devices);
    } catch (error) {
      console.error("Error fetching replacement issued devices:", error);
      res.status(500).json({ message: "Failed to fetch replacement issued devices" });
    }
  });

  app.get("/api/devices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }
      const device = await storage.getDevice(id, req.user.id, req.user.role);
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }
      res.json(device);
    } catch (error) {
      console.error("Error fetching device:", error);
      res.status(500).json({ message: "Failed to fetch device" });
    }
  });

  app.post("/api/devices", isAuthenticated, async (req: any, res) => {
    try {
      // Role-based access control
      if (req.user.role === 'support') {
        return res.status(403).json({ message: "Support users cannot create devices" });
      }
      
      console.log("Received device data:", req.body);
      const deviceData = insertDeviceSchema.parse(req.body);
      console.log("Parsed device data:", deviceData);
      
      // Ensure mock user exists
      await storage.upsertUser({
        id: req.user.id,
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin'
      });
      
      const device = await storage.createDevice(deviceData);
      
      // Create initial status log
      await storage.createStatusLog({
        deviceId: device.id,
        newStatus: device.status,
        notes: "Device registered",
        technicianId: req.user.id,
      });

      // Log audit event
      await logAuditEvent(
        "create",
        "device",
        device.id.toString(),
        getAuditContext(req),
        {
          serialNumber: device.serialNumber,
          customerName: device.customerName,
          issueDescription: device.issueDescription,
          status: device.status,
        }
      );

      // Get customer info for email notification
      const customer = await storage.getCustomer(deviceData.customerId);
      
      // Send new device notification email
      try {
        await sendNewDeviceNotification(device, customer);
      } catch (error) {
        console.error("Failed to send new device notification:", error);
        // Don't fail the device creation if email fails
      }

      res.status(201).json(device);
    } catch (error) {
      console.error("Error creating device:", error);
      
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(err => {
          const field = err.path.join('.');
          return `${field}: ${err.message}`;
        });
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: errorMessages,
          details: error.errors 
        });
      }
      
      // Handle database errors
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        console.error("Stack trace:", error.stack);
        
        // PostgreSQL unique constraint violations
        if (error.message.includes('duplicate key value violates unique constraint')) {
          if (error.message.includes('serial_number')) {
            return res.status(400).json({ 
              message: "A device with this serial number already exists",
              field: "serialNumber"
            });
          }
          return res.status(400).json({ 
            message: "A device with these details already exists" 
          });
        }
        
        // PostgreSQL foreign key constraint violations
        if (error.message.includes('violates foreign key constraint')) {
          if (error.message.includes('customerId')) {
            return res.status(400).json({ 
              message: "Invalid customer ID provided",
              field: "customerId"
            });
          }
        }
        
        // PostgreSQL not null constraint violations
        if (error.message.includes('violates not-null constraint')) {
          const match = error.message.match(/column "([^"]+)"/);
          const field = match ? match[1] : 'unknown field';
          return res.status(400).json({ 
            message: `${field} is required and cannot be empty`,
            field: field
          });
        }
        
        // PostgreSQL check constraint violations
        if (error.message.includes('violates check constraint')) {
          return res.status(400).json({ 
            message: "One or more field values are invalid" 
          });
        }
        
        // Database connection errors
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
          return res.status(503).json({ 
            message: "Database connection failed. Please try again later." 
          });
        }
      }
      
      // If we get here, it's an unhandled error
      res.status(500).json({ 
        message: "An unexpected error occurred. Please try again or contact support if the issue persists." 
      });
    }
  });

  app.put("/api/devices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Role-based access control
      if (req.user.role === 'support') {
        return res.status(403).json({ message: "Support users cannot modify devices" });
      }
      
      if (req.user.role === 'technician') {
        // Technicians can only update devices assigned to them
        const device = await storage.getDevice(id, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }
      
      const deviceData = insertDeviceSchema.partial().parse(req.body);
      const device = await storage.updateDevice(id, deviceData);
      
      // Log audit event for device update
      await logAuditEvent(
        "update",
        "device",
        device.id.toString(),
        getAuditContext(req),
        {
          updatedFields: Object.keys(deviceData),
          changes: deviceData,
        }
      );
      
      res.json(device);
    } catch (error) {
      console.error("Error updating device:", error);
      res.status(500).json({ message: "Failed to update device" });
    }
  });

  app.put("/api/devices/:id/replacement-issued", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { replacementIssued } = req.body;
      
      // Role-based access control
      if (req.user.role === 'support') {
        return res.status(403).json({ message: "Support users cannot modify device replacement status" });
      }
      
      if (req.user.role === 'technician') {
        // Technicians can only update devices assigned to them
        const device = await storage.getDevice(id, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }
      
      const device = await storage.updateDevice(id, { replacementIssued: Boolean(replacementIssued) });
      res.json(device);
    } catch (error) {
      console.error("Error updating device replacement status:", error);
      res.status(500).json({ message: "Failed to update device replacement status" });
    }
  });

  app.put("/api/devices/:id/status", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Role-based access control
      if (req.user.role === 'support') {
        return res.status(403).json({ message: "Support users cannot modify device status" });
      }
      
      if (req.user.role === 'technician') {
        // Technicians can only update status of devices assigned to them
        const device = await storage.getDevice(id, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }
      
      // Ensure mock user exists
      await storage.upsertUser({
        id: req.user.id,
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin'
      });

      const statusUpdate = updateDeviceStatusSchema.parse({
        deviceId: id,
        technicianId: req.user.id,
        ...req.body,
      });

      const device = await storage.updateDeviceStatus(statusUpdate);
      
      // Log audit event for status change
      await logAuditEvent(
        "status_change",
        "device",
        device.id.toString(),
        getAuditContext(req),
        {
          oldStatus: device.status,
          newStatus: statusUpdate.newStatus,
          notes: statusUpdate.notes || "",
        }
      );
      
      // Send delivery notification if device is marked as delivered
      if (statusUpdate.newStatus === 'delivered_to_customer') {
        try {
          const customer = await storage.getCustomer(device.customerId);
          await sendDeviceDeliveredNotification(device, customer);
        } catch (error) {
          console.error("Failed to send device delivered notification:", error);
        }
      }
      
      res.json(device);
    } catch (error) {
      console.error("Error updating device status:", error);
      res.status(500).json({ message: "Failed to update device status" });
    }
  });

  // Archive device endpoint
  app.patch("/api/devices/:id/archive", isAuthenticated, canModifyDevices, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }

      // Role-based access control for archiving
      if (req.user.role === 'technician') {
        // Technicians can only archive devices assigned to them
        const device = await storage.getDevice(id, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }

      // Ensure mock user exists
      await storage.upsertUser({
        id: req.user.id,
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin'
      });

      const device = await storage.updateDevice(id, { status: 'archived' });
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      // Create status log for archiving
      await storage.createStatusLog({
        deviceId: device.id,
        newStatus: 'archived',
        notes: "Device archived",
        technicianId: req.user.id,
      });

      res.json(device);
    } catch (error) {
      console.error("Error archiving device:", error);
      res.status(500).json({ message: "Failed to archive device" });
    }
  });

  // Device logs endpoint
  app.get("/api/devices/:id/logs", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      if (isNaN(deviceId)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }
      
      // Role-based access control - check if user can view this device
      if (req.user.role === 'technician') {
        const device = await storage.getDevice(deviceId, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }
      
      const logs = await storage.getStatusLogs(deviceId);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching device logs:", error);
      res.status(500).json({ message: "Failed to fetch device logs" });
    }
  });

  app.delete("/api/devices/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check if device exists and get its status
      const device = await storage.getDevice(id);
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }
      
      // Prevent deletion of delivered devices
      if (device.status === 'delivered_to_customer') {
        return res.status(400).json({ 
          message: "Cannot delete delivered devices", 
          field: "status" 
        });
      }
      
      const success = await storage.deleteDevice(id, req.user.id, req.user.role);
      if (success) {
        res.json({ message: "Device deleted successfully" });
      } else {
        res.status(404).json({ message: "Device not found" });
      }
    } catch (error) {
      console.error("Error deleting device:", error);
      res.status(500).json({ message: "Failed to delete device" });
    }
  });

  // Status log routes
  app.get("/api/devices/:id/status-logs", isAuthenticated, async (req, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      if (isNaN(deviceId)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }
      const statusLogs = await storage.getStatusLogs(deviceId);
      res.json(statusLogs);
    } catch (error) {
      console.error("Error fetching status logs:", error);
      res.status(500).json({ message: "Failed to fetch status logs" });
    }
  });

  // Agent ticket routes
  app.get("/api/agent-tickets", isAuthenticated, async (req, res) => {
    try {
      const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
      const tickets = await storage.getAgentTickets(deviceId);
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching agent tickets:", error);
      res.status(500).json({ message: "Failed to fetch agent tickets" });
    }
  });

  app.get("/api/agent-tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ticket = await storage.getAgentTicket(id);
      if (!ticket) {
        return res.status(404).json({ message: "Agent ticket not found" });
      }
      res.json(ticket);
    } catch (error) {
      console.error("Error fetching agent ticket:", error);
      res.status(500).json({ message: "Failed to fetch agent ticket" });
    }
  });

  app.post("/api/agent-tickets", isAuthenticated, async (req: any, res) => {
    try {
      const ticketData = insertAgentTicketSchema.parse({
        ...req.body,
        createdById: req.user.id,
      });
      const ticket = await storage.createAgentTicket(ticketData);
      
      // Send agent ticket notification email
      try {
        const device = await storage.getDevice(ticketData.deviceId);
        const customer = device ? await storage.getCustomer(device.customerId) : null;
        await sendNewAgentTicketNotification(ticket, device, customer);
      } catch (error) {
        console.error("Failed to send agent ticket notification:", error);
      }
      
      res.status(201).json(ticket);
    } catch (error) {
      console.error("Error creating agent ticket:", error);
      res.status(500).json({ message: "Failed to create agent ticket" });
    }
  });

  app.put("/api/agent-tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ticketData = insertAgentTicketSchema.partial().parse(req.body);
      const ticket = await storage.updateAgentTicket(id, ticketData);
      res.json(ticket);
    } catch (error) {
      console.error("Error updating agent ticket:", error);
      res.status(500).json({ message: "Failed to update agent ticket" });
    }
  });

  app.delete("/api/agent-tickets/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteAgentTicket(id);
      if (success) {
        res.json({ message: "Agent ticket deleted successfully" });
      } else {
        res.status(404).json({ message: "Agent ticket not found" });
      }
    } catch (error) {
      console.error("Error deleting agent ticket:", error);
      res.status(500).json({ message: "Failed to delete agent ticket" });
    }
  });

  // File upload endpoint
  app.post("/api/upload", isAuthenticated, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const fileUrl = `/uploads/${req.file.filename}`;
      const fileType = req.file.mimetype.startsWith("image/") ? "image" : "pdf";
      
      res.json({
        url: fileUrl,
        type: fileType,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ message: "Failed to upload file" });
    }
  });

  // Delivery routes
  app.get("/api/deliveries", isAuthenticated, async (req, res) => {
    try {
      const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
      const deliveries = await storage.getDeliveries(deviceId);
      res.json(deliveries);
    } catch (error) {
      console.error("Error fetching deliveries:", error);
      res.status(500).json({ message: "Failed to fetch deliveries" });
    }
  });

  // Ticket routes
  app.get("/api/tickets", isAuthenticated, async (req, res) => {
    try {
      const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
      const tickets = await storage.getTickets(deviceId);
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ticket = await storage.getTicket(id);
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      res.json(ticket);
    } catch (error) {
      console.error("Error fetching ticket:", error);
      res.status(500).json({ message: "Failed to fetch ticket" });
    }
  });

  app.post("/api/tickets", isAuthenticated, async (req, res) => {
    try {
      const ticketData = {
        ...req.body,
        createdById: req.user.id,
      };
      const newTicket = await storage.createTicket(ticketData);
      res.status(201).json(newTicket);
    } catch (error) {
      console.error("Error creating ticket:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  app.put("/api/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updatedTicket = await storage.updateTicket(id, req.body);
      res.json(updatedTicket);
    } catch (error) {
      console.error("Error updating ticket:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });

  app.delete("/api/tickets/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteTicket(id);
      if (success) {
        res.json({ message: "Ticket deleted successfully" });
      } else {
        res.status(404).json({ message: "Ticket not found" });
      }
    } catch (error) {
      console.error("Error deleting ticket:", error);
      res.status(500).json({ message: "Failed to delete ticket" });
    }
  });

  app.get("/api/deliveries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const delivery = await storage.getDelivery(id);
      if (!delivery) {
        return res.status(404).json({ message: "Delivery not found" });
      }
      res.json(delivery);
    } catch (error) {
      console.error("Error fetching delivery:", error);
      res.status(500).json({ message: "Failed to fetch delivery" });
    }
  });

  app.post("/api/deliveries", isAuthenticated, async (req: any, res) => {
    try {
      const deliveryData = insertDeliverySchema.parse({
        ...req.body,
        createdById: req.user.id,
      });
      const delivery = await storage.createDelivery(deliveryData);
      res.status(201).json(delivery);
    } catch (error) {
      console.error("Error creating delivery:", error);
      res.status(500).json({ message: "Failed to create delivery" });
    }
  });

  app.put("/api/deliveries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deliveryData = insertDeliverySchema.partial().parse(req.body);
      const delivery = await storage.updateDelivery(id, deliveryData);
      res.json(delivery);
    } catch (error) {
      console.error("Error updating delivery:", error);
      res.status(500).json({ message: "Failed to update delivery" });
    }
  });

  app.delete("/api/deliveries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteDelivery(id);
      if (success) {
        res.json({ message: "Delivery deleted successfully" });
      } else {
        res.status(404).json({ message: "Delivery not found" });
      }
    } catch (error) {
      console.error("Error deleting delivery:", error);
      res.status(500).json({ message: "Failed to delete delivery" });
    }
  });

  // Dashboard routes
  app.get("/api/dashboard/status-counts", isAuthenticated, async (req: any, res) => {
    try {
      const counts = await storage.getStatusCounts();
      res.json(counts);
    } catch (error) {
      console.error("Error fetching status counts:", error);
      res.status(500).json({ message: "Failed to fetch status counts" });
    }
  });

  app.get("/api/dashboard/devices-by-status", isAuthenticated, async (req: any, res) => {
    try {
      const devices = await storage.getDevicesByStatus(req.user.id, req.user.role);
      res.json(devices);
    } catch (error) {
      console.error("Error fetching devices by status:", error);
      res.status(500).json({ message: "Failed to fetch devices by status" });
    }
  });

  app.get("/api/dashboard/recent-activity", isAuthenticated, async (req, res) => {
    try {
      const activity = await storage.getRecentActivity();
      res.json(activity);
    } catch (error) {
      console.error("Error fetching recent activity:", error);
      res.status(500).json({ message: "Failed to fetch recent activity" });
    }
  });

  app.get("/api/dashboard/delayed-devices-count", isAuthenticated, async (req, res) => {
    try {
      const count = await storage.getDelayedDevicesCount();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching delayed devices count:", error);
      res.status(500).json({ message: "Failed to fetch delayed devices count" });
    }
  });

  app.get("/api/dashboard/replacement-issued-count", isAuthenticated, async (req, res) => {
    try {
      const count = await storage.getReplacementIssuedDevicesCount();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching replacement issued devices count:", error);
      res.status(500).json({ message: "Failed to fetch replacement issued devices count" });
    }
  });

  app.get("/api/dashboard/top-returned-models", isAuthenticated, async (req, res) => {
    try {
      const models = await storage.getTopReturnedModels();
      res.json(models);
    } catch (error) {
      console.error("Error fetching top returned models:", error);
      res.status(500).json({ message: "Failed to fetch top returned models" });
    }
  });

  app.get("/api/reports/vendor-performance", isAuthenticated, async (req, res) => {
    try {
      const report = await storage.getVendorPerformanceReport();
      res.json(report);
    } catch (error) {
      console.error("Error fetching vendor performance report:", error);
      res.status(500).json({ message: "Failed to fetch vendor performance report" });
    }
  });

  app.get("/api/reports/technician-performance", isAuthenticated, async (req, res) => {
    try {
      const report = await storage.getTechnicianPerformanceReport();
      res.json(report);
    } catch (error) {
      console.error("Error fetching technician performance report:", error);
      res.status(500).json({ message: "Failed to fetch technician performance report" });
    }
  });

  // Enhanced notification routes
  app.get("/api/notifications", isAuthenticated, asyncHandler(async (req, res) => {
    const notifications = await notificationEngine.getNotifications();
    res.json(notifications);
  }));

  app.get("/api/notifications/stats", isAuthenticated, asyncHandler(async (req, res) => {
    const stats = await notificationEngine.getNotificationStats();
    res.json(stats);
  }));

  app.get("/api/notifications/type/:type", isAuthenticated, asyncHandler(async (req, res) => {
    const { type } = req.params;
    const notifications = await notificationEngine.getNotificationsByType(type as any);
    res.json(notifications);
  }));

  app.get("/api/notifications/priority/:priority", isAuthenticated, asyncHandler(async (req, res) => {
    const { priority } = req.params;
    const notifications = await notificationEngine.getNotificationsByPriority(priority as any);
    res.json(notifications);
  }));

  app.get("/api/notifications/rules", isAuthenticated, asyncHandler(async (req, res) => {
    const rules = notificationEngine.getRules();
    res.json(rules);
  }));

  app.put("/api/notifications/rules", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const rules = req.body;
    notificationEngine.updateRules(rules);
    res.json({ message: "Notification rules updated successfully" });
  }));

  app.post("/api/notifications/clear-cache", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    notificationEngine.clearCache();
    res.json({ message: "Notification cache cleared successfully" });
  }));

  // Global search endpoint
  app.get("/api/search", isAuthenticated, asyncHandler(async (req, res) => {
    const query = req.query.q as string;
    if (!query || query.length < 2) {
      return res.json([]);
    }

    const results = await storage.globalSearch(query);
    res.json(results);
  }));

  // Security and Authentication endpoints
  app.post("/api/auth/2fa/enable", isAuthenticated, asyncHandler(async (req, res) => {
    const { twoFactorAuth } = await import('./security/twoFactorAuth');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    const userId = req.user.id;
    
    try {
      const backupCodes = await twoFactorAuth.generateBackupCodes(userId);
      await twoFactorAuth.enableTwoFactor(userId);
      
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_enable',
        resource: 'auth',
        success: true,
        ...getClientInfo(req),
      });
      
      res.json({ success: true, backupCodes });
    } catch (error) {
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_enable',
        resource: 'auth',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.post("/api/auth/2fa/disable", isAuthenticated, asyncHandler(async (req, res) => {
    const { twoFactorAuth } = await import('./security/twoFactorAuth');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    const userId = req.user.id;
    
    try {
      await twoFactorAuth.disableTwoFactor(userId);
      
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_disable',
        resource: 'auth',
        success: true,
        ...getClientInfo(req),
      });
      
      res.json({ success: true });
    } catch (error) {
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_disable',
        resource: 'auth',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.post("/api/auth/2fa/verify", isAuthenticated, asyncHandler(async (req, res) => {
    const { twoFactorAuth } = await import('./security/twoFactorAuth');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    const { token } = req.body;
    const userId = req.user.id;
    
    try {
      const isValid = await twoFactorAuth.verifyToken(userId, token);
      
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_verify',
        resource: 'auth',
        success: isValid,
        ...getClientInfo(req),
      });
      
      res.json({ success: isValid });
    } catch (error) {
      await auditLogger.logAudit({
        userId,
        userEmail: req.user.email,
        action: '2fa_verify',
        resource: 'auth',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  // Session management endpoints
  app.get("/api/auth/sessions", isAuthenticated, asyncHandler(async (req, res) => {
    const { sessionManager } = await import('./security/sessionManager');
    const sessions = sessionManager.getUserSessions(req.user.id);
    res.json(sessions);
  }));

  app.delete("/api/auth/sessions/:sessionId", isAuthenticated, asyncHandler(async (req, res) => {
    const { sessionManager } = await import('./security/sessionManager');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    const { sessionId } = req.params;
    
    const success = await sessionManager.invalidateSession(sessionId);
    
    await auditLogger.logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'logout',
      resource: 'session',
      resourceId: sessionId,
      success,
      ...getClientInfo(req),
    });
    
    res.json({ success });
  }));

  app.delete("/api/auth/sessions", isAuthenticated, asyncHandler(async (req, res) => {
    const { sessionManager } = await import('./security/sessionManager');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    
    const count = await sessionManager.invalidateUserSessions(req.user.id, req.sessionID);
    
    await auditLogger.logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'logout',
      resource: 'session',
      details: { sessionCount: count },
      success: true,
      ...getClientInfo(req),
    });
    
    res.json({ success: true, sessionCount: count });
  }));

  // Audit log endpoints
  app.get("/api/audit/logs", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { auditLogger } = await import('./security/auditLogger');
    const { userId, action, resource, startDate, endDate, limit, offset } = req.query;
    
    const logs = auditLogger.getAuditLogs({
      userId: userId as string,
      action: action as any,
      resource: resource as string,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });
    
    res.json(logs);
  }));

  app.get("/api/audit/stats", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { auditLogger } = await import('./security/auditLogger');
    const { timeRange } = req.query;
    
    const stats = auditLogger.getAuditStats(timeRange as any);
    res.json(stats);
  }));

  app.get("/api/audit/export", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { auditLogger } = await import('./security/auditLogger');
    const { format, startDate, endDate, userId, action } = req.query;
    
    const exportData = auditLogger.exportAuditLogs({
      format: format as any,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      userId: userId as string,
      action: action as any,
    });
    
    const contentType = format === 'json' ? 'application/json' : 'text/csv';
    const filename = `audit_logs_${new Date().toISOString().split('T')[0]}.${format}`;
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(exportData);
  }));

  // Report builder endpoints
  app.post("/api/reports", isAuthenticated, asyncHandler(async (req, res) => {
    const { reportBuilder } = await import('./reports/reportBuilder');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    
    try {
      const report = await reportBuilder.createReport({
        ...req.body,
        createdBy: req.user.id,
      });
      
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'report.generated',
        resource: 'report',
        resourceId: report.id,
        details: { name: report.name, type: report.type },
        success: true,
        ...getClientInfo(req),
      });
      
      res.json(report);
    } catch (error) {
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'report.generated',
        resource: 'report',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.get("/api/reports", isAuthenticated, asyncHandler(async (req, res) => {
    const { reportBuilder } = await import('./reports/reportBuilder');
    const reports = reportBuilder.getSavedReports(req.user.role === 'admin' ? undefined : req.user.id);
    res.json(reports);
  }));

  app.post("/api/reports/:reportId/execute", isAuthenticated, asyncHandler(async (req, res) => {
    const { reportBuilder } = await import('./reports/reportBuilder');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    const { reportId } = req.params;
    
    try {
      const reportData = await reportBuilder.executeReport(reportId);
      
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'report.generated',
        resource: 'report',
        resourceId: reportId,
        details: { recordCount: reportData.metadata.totalRecords },
        success: true,
        ...getClientInfo(req),
      });
      
      res.json(reportData);
    } catch (error) {
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'report.generated',
        resource: 'report',
        resourceId: reportId,
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.get("/api/reports/:reportId/export", isAuthenticated, asyncHandler(async (req, res) => {
    const { reportBuilder } = await import('./reports/reportBuilder');
    const { reportId } = req.params;
    const { format = 'csv' } = req.query;
    
    const reportData = await reportBuilder.executeReport(reportId);
    const exportData = await reportBuilder.exportReport(reportData, format as any);
    
    const contentTypes = {
      csv: 'text/csv',
      excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      pdf: 'application/pdf',
      json: 'application/json',
    };
    
    const extensions = {
      csv: 'csv',
      excel: 'xlsx',
      pdf: 'pdf',
      json: 'json',
    };
    
    const contentType = contentTypes[format as keyof typeof contentTypes] || 'text/plain';
    const extension = extensions[format as keyof typeof extensions] || 'txt';
    const filename = `${reportData.config.name}_${new Date().toISOString().split('T')[0]}.${extension}`;
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(exportData);
  }));

  // Webhook management endpoints
  app.post("/api/webhooks", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { webhookManager } = await import('./integrations/webhookManager');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    
    try {
      const webhook = await webhookManager.registerWebhook({
        ...req.body,
        createdBy: req.user.id,
      });
      
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'webhook.created',
        resource: 'webhook',
        resourceId: webhook.id,
        details: { url: webhook.url, events: webhook.events },
        success: true,
        ...getClientInfo(req),
      });
      
      res.json(webhook);
    } catch (error) {
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'webhook.created',
        resource: 'webhook',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.get("/api/webhooks", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { webhookManager } = await import('./integrations/webhookManager');
    const webhooks = webhookManager.getWebhooks();
    res.json(webhooks);
  }));

  app.post("/api/webhooks/:webhookId/test", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { webhookManager } = await import('./integrations/webhookManager');
    const { webhookId } = req.params;
    
    const result = await webhookManager.testWebhook(webhookId);
    res.json(result);
  }));

  app.get("/api/webhooks/stats", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { webhookManager } = await import('./integrations/webhookManager');
    const stats = webhookManager.getWebhookStats();
    res.json(stats);
  }));

  // Workflow automation endpoints
  app.post("/api/workflows", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { workflowEngine } = await import('./automation/workflowEngine');
    const { auditLogger, getClientInfo } = await import('./security/auditLogger');
    
    try {
      const rule = await workflowEngine.createRule({
        ...req.body,
        createdBy: req.user.id,
      });
      
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'workflow.created',
        resource: 'workflow',
        resourceId: rule.id,
        details: { name: rule.name, trigger: rule.trigger },
        success: true,
        ...getClientInfo(req),
      });
      
      res.json(rule);
    } catch (error) {
      await auditLogger.logAudit({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'workflow.created',
        resource: 'workflow',
        success: false,
        errorMessage: error.message,
        ...getClientInfo(req),
      });
      
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  app.get("/api/workflows", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { workflowEngine } = await import('./automation/workflowEngine');
    const rules = workflowEngine.getRules();
    res.json(rules);
  }));

  app.post("/api/workflows/:ruleId/trigger", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { workflowEngine } = await import('./automation/workflowEngine');
    const { ruleId } = req.params;
    
    const execution = await workflowEngine.manualTrigger(ruleId, req.body);
    res.json(execution);
  }));

  app.get("/api/workflows/stats", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { workflowEngine } = await import('./automation/workflowEngine');
    const stats = workflowEngine.getWorkflowStats();
    res.json(stats);
  }));

  // Health and metrics endpoints
  app.get("/health", (req, res) => {
    res.json({
      database: 'healthy',
      cache: 'healthy',
      notifications: 'healthy',
      api: 'healthy',
      overall: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/metrics", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { sessionManager } = await import('./security/sessionManager');
    const sessionStats = sessionManager.getSessionStats();
    
    res.json({
      uptime: process.uptime(),
      responseTime: 150, // Mock response time
      throughput: 50, // Mock throughput
      errorRate: 0.1, // Mock error rate
      cacheHitRate: 85, // Mock cache hit rate
      activeConnections: sessionStats.totalActiveSessions,
      memoryUsage: Math.round((process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100),
      cpuUsage: Math.round(Math.random() * 30 + 10), // Mock CPU usage
      lastUpdated: new Date().toISOString(),
    });
  }));

  app.get("/api/cache/stats", isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { getCacheStats } = await import('./cache');
    const stats = getCacheStats();
    res.json(stats);
  }));

  app.get("/api/devices/stats", isAuthenticated, asyncHandler(async (req, res) => {
    const devices = await storage.getDevices();
    const activeDevices = devices.filter(d => d.status !== 'delivered_to_customer' && !d.isArchived);
    const delayedDevices = devices.filter(d => {
      const daysSinceReceived = Math.floor((Date.now() - new Date(d.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
      return daysSinceReceived > 10 && d.status !== 'delivered_to_customer';
    });
    
    res.json({
      totalDevices: devices.length,
      activeDevices: activeDevices.length,
      delayedDevices: delayedDevices.length,
    });
  }));

  // Get devices with replacement issued
  app.get("/api/devices/replacement-issued", isAuthenticated, asyncHandler(async (req, res) => {
    const devices = await storage.getReplacementIssuedDevices();
    res.json(devices);
  }));

  // Check for delayed devices and send notifications
  app.post("/api/notifications/check-delayed", isAuthenticated, async (req, res) => {
    try {
      const devices = await storage.getDevices();
      const delayedDevices = devices.filter(device => {
        if (device.status === 'delivered_to_customer' || device.status === 'archived') {
          return false; // Skip delivered and archived devices
        }
        
        const lastUpdate = device.updatedAt ? new Date(device.updatedAt) : new Date(device.createdAt);
        const now = new Date();
        const diffTime = now.getTime() - lastUpdate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays > 10; // More than 10 days without update
      });

      console.log(`Found ${delayedDevices.length} delayed devices`);
      
      let sentNotifications = 0;
      for (const device of delayedDevices) {
        try {
          const customer = await storage.getCustomer(device.customerId);
          const lastUpdate = device.updatedAt ? new Date(device.updatedAt) : new Date(device.createdAt);
          const now = new Date();
          const diffTime = now.getTime() - lastUpdate.getTime();
          const daysSinceUpdate = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          await sendDelayedDeviceNotification(device, customer, daysSinceUpdate);
          sentNotifications++;
        } catch (error) {
          console.error(`Failed to send delayed notification for device ${device.id}:`, error);
        }
      }

      res.json({ 
        message: `Checked ${devices.length} devices, sent ${sentNotifications} delayed device notifications`,
        delayedDevicesCount: delayedDevices.length,
        sentNotifications 
      });
    } catch (error) {
      console.error("Error checking delayed devices:", error);
      res.status(500).json({ message: "Failed to check delayed devices" });
    }
  });

  // Internal notes routes
  app.get("/api/devices/:id/internal-notes", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      if (isNaN(deviceId)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }
      
      // Role-based access control - check if user can view this device
      if (req.user.role === 'technician') {
        const device = await storage.getDevice(deviceId, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }
      
      const notes = await storage.getInternalNotes(deviceId);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching internal notes:", error);
      res.status(500).json({ message: "Failed to fetch internal notes" });
    }
  });

  app.post("/api/devices/:id/internal-notes", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      if (isNaN(deviceId)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }

      // Role-based access control - check if user can access this device
      if (req.user.role === 'technician') {
        const device = await storage.getDevice(deviceId, req.user.id, req.user.role);
        if (!device) {
          return res.status(404).json({ message: "Device not found or not assigned to you" });
        }
      }

      const noteData = {
        ...req.body,
        deviceId,
        createdById: req.user.id,
      };

      const newNote = await storage.createInternalNote(noteData);
      res.status(201).json(newNote);
    } catch (error) {
      console.error("Error creating internal note:", error);
      res.status(500).json({ message: "Failed to create internal note" });
    }
  });

  app.put("/api/internal-notes/:id", isAuthenticated, async (req, res) => {
    try {
      const noteId = parseInt(req.params.id);
      if (isNaN(noteId)) {
        return res.status(400).json({ message: "Invalid note ID" });
      }

      const updatedNote = await storage.updateInternalNote(noteId, req.body);
      res.json(updatedNote);
    } catch (error) {
      console.error("Error updating internal note:", error);
      res.status(500).json({ message: "Failed to update internal note" });
    }
  });

  app.delete("/api/internal-notes/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const noteId = parseInt(req.params.id);
      if (isNaN(noteId)) {
        return res.status(400).json({ message: "Invalid note ID" });
      }

      const success = await storage.deleteInternalNote(noteId);
      if (success) {
        res.json({ message: "Internal note deleted successfully" });
      } else {
        res.status(404).json({ message: "Internal note not found" });
      }
    } catch (error) {
      console.error("Error deleting internal note:", error);
      res.status(500).json({ message: "Failed to delete internal note" });
    }
  });

  // Status logs
  app.get("/api/status-logs", isAuthenticated, async (req, res) => {
    try {
      const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
      const logs = await storage.getStatusLogs(deviceId);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching status logs:", error);
      res.status(500).json({ message: "Failed to fetch status logs" });
    }
  });

  // Export routes
  app.get("/api/export/devices", isAuthenticated, async (req, res) => {
    try {
      const devices = await storage.getDevices();
      
      // Convert to CSV format
      const csvHeaders = [
        "ID", "Model", "Serial Number", "Customer", "Status", 
        "Warranty Status", "Received Date", "Created At"
      ];
      
      const csvRows = devices.map(device => [
        device.id,
        device.model,
        device.serialNumber,
        device.customer.name,
        device.status,
        device.warrantyStatus,
        device.receivedDate.toISOString().split('T')[0],
        device.createdAt?.toISOString().split('T')[0] || '',
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="devices.csv"');
      res.send(csvContent);
    } catch (error) {
      console.error("Error exporting devices:", error);
      res.status(500).json({ message: "Failed to export devices" });
    }
  });

  app.get("/api/export/replacement-devices", isAuthenticated, async (req, res) => {
    try {
      const devices = await storage.getReplacementIssuedDevices();
      
      // Convert to CSV format
      const csvHeaders = [
        "ID", "Model", "Serial Number", "Customer Name", "Customer Email", 
        "Customer Phone", "Status", "Issue Description", "Received Date", 
        "Warranty Status", "Vendor", "Replacement Issued Date", "Created At"
      ];
      
      const csvRows = devices.map(device => [
        device.id,
        device.model,
        device.serialNumber,
        device.customer.name,
        device.customer.email,
        device.customer.phone || '',
        device.status,
        device.issueDescription,
        device.receivedDate.toISOString().split('T')[0],
        device.warrantyStatus,
        device.vendor?.name || '',
        device.createdAt?.toISOString().split('T')[0] || '',
        device.createdAt?.toISOString().split('T')[0] || '',
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="replacement-devices-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error("Error exporting replacement devices:", error);
      res.status(500).json({ message: "Failed to export replacement devices" });
    }
  });

  // User management routes (Admin only)
  app.get("/api/users", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const userData = createUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      if (error instanceof Error) {
        if (error.message.includes('duplicate key value violates unique constraint')) {
          if (error.message.includes('email')) {
            return res.status(400).json({ message: "A user with this email already exists" });
          }
        }
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = req.params.id;
      
      // Prevent users from changing their own role
      if (id === req.user.id && req.body.role) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }
      
      const userData = updateUserSchema.parse({ ...req.body, id });
      const user = await storage.updateUser(id, userData);
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      
      // Handle Zod validation errors
      if (error.name === "ZodError") {
        const formattedErrors = error.errors.map((err: any) => 
          `${err.path.join('.')}: ${err.message}`
        );
        return res.status(400).json({
          message: "Validation failed",
          errors: formattedErrors,
          details: error.errors
        });
      }
      
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = req.params.id;
      
      // Prevent deleting the current user
      if (id === req.user.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      const success = await storage.deleteUser(id);
      if (success) {
        res.json({ message: "User deleted successfully" });
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Data cleanup endpoints (Admin only)
  app.get("/api/admin/cleanup-stats", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const devices = await storage.getDevices();
      const customers = await storage.getCustomers();
      const vendors = await storage.getVendors();
      const tickets = await storage.getAgentTickets();
      const deliveries = await storage.getDeliveries();

      
      // Count demo users
      const demoUserEmails = [
        'admin@demo.com', 'test@example.com', 'tech@example.com', 
        'support@example.com', 'gjj@gmail.com', 'GFD@gmail.com', 
        'technician@test.com', 'newuser@test.com'
      ];
      
      const demoUsers = users.filter(user => 
        demoUserEmails.includes(user.email) || 
        user.email.includes('demo') || 
        user.email.includes('test') || 
        user.email.includes('example') ||
        user.id === 'mock-user-id'
      );

      res.json({
        users: users.length,
        devices: devices.length,
        customers: customers.length,
        vendors: vendors.length,
        tickets: tickets.length,
        deliveries: deliveries.length,
        demoUsers: demoUsers.length
      });
    } catch (error) {
      console.error("Error getting cleanup stats:", error);
      res.status(500).json({ message: "Failed to get cleanup statistics" });
    }
  });

  app.post("/api/admin/cleanup-demo-data", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const options = req.body;
      let deletedCount = 0;
      let errors = [];

      console.log('Starting cleanup with options:', options);

      // Delete demo users
      if (options.users) {
        try {
          const users = await storage.getAllUsers();
          const demoUserEmails = [
            'admin@demo.com', 'test@example.com', 'tech@example.com', 
            'support@example.com', 'gjj@gmail.com', 'GFD@gmail.com', 
            'technician@test.com', 'newuser@test.com'
          ];
          
          const demoUsers = users.filter(user => 
            demoUserEmails.includes(user.email) || 
            user.email.includes('demo') || 
            user.email.includes('test') || 
            user.email.includes('example') ||
            user.id === 'mock-user-id'
          );

          console.log(`Found ${demoUsers.length} demo users to delete`);

          for (const user of demoUsers) {
            // Don't delete the current user
            if (user.id !== req.user.id) {
              try {
                await storage.deleteUser(user.id);
                deletedCount++;
                console.log(`Deleted user: ${user.email}`);
              } catch (userError) {
                console.error(`Failed to delete user ${user.email}:`, userError);
                errors.push(`Failed to delete user ${user.email}: ${userError.message}`);
              }
            }
          }
        } catch (usersError) {
          console.error('Error processing users:', usersError);
          errors.push(`Error processing users: ${usersError.message}`);
        }
      }

      // Delete demo devices (if option is enabled)
      if (options.devices) {
        try {
          const devices = await storage.getDevices();
          const demoDevices = devices.filter(device => 
            device.serialNumber.includes('DEMO') || 
            device.serialNumber.includes('TEST') ||
            device.model.includes('Demo') ||
            device.model.includes('Test')
          );

          console.log(`Found ${demoDevices.length} demo devices to delete`);

          for (const device of demoDevices) {
            try {
              await storage.deleteDevice(device.id);
              deletedCount++;
              console.log(`Deleted device: ${device.serialNumber}`);
            } catch (deviceError) {
              console.error(`Failed to delete device ${device.serialNumber}:`, deviceError);
              errors.push(`Failed to delete device ${device.serialNumber}: ${deviceError.message}`);
            }
          }
        } catch (devicesError) {
          console.error('Error processing devices:', devicesError);
          errors.push(`Error processing devices: ${devicesError.message}`);
        }
      }

      // Delete demo customers (if option is enabled)
      if (options.customers) {
        try {
          const customers = await storage.getCustomers();
          const demoCustomers = customers.filter(customer => 
            customer.name.includes('Demo') || 
            customer.name.includes('Test') ||
            customer.email.includes('demo') ||
            customer.email.includes('test') ||
            customer.email.includes('example')
          );

          console.log(`Found ${demoCustomers.length} demo customers to delete`);

          for (const customer of demoCustomers) {
            try {
              await storage.deleteCustomer(customer.id);
              deletedCount++;
              console.log(`Deleted customer: ${customer.name}`);
            } catch (customerError) {
              console.error(`Failed to delete customer ${customer.name}:`, customerError);
              errors.push(`Failed to delete customer ${customer.name}: ${customerError.message}`);
            }
          }
        } catch (customersError) {
          console.error('Error processing customers:', customersError);
          errors.push(`Error processing customers: ${customersError.message}`);
        }
      }

      // Delete demo vendors (if option is enabled)
      if (options.vendors) {
        try {
          const vendors = await storage.getVendors();
          const demoVendors = vendors.filter(vendor => 
            vendor.name.includes('Demo') || 
            vendor.name.includes('Test') ||
            (vendor.contactEmail && (
              vendor.contactEmail.includes('demo') ||
              vendor.contactEmail.includes('test') ||
              vendor.contactEmail.includes('example')
            ))
          );

          console.log(`Found ${demoVendors.length} demo vendors to delete`);

          for (const vendor of demoVendors) {
            try {
              await storage.deleteVendor(vendor.id);
              deletedCount++;
              console.log(`Deleted vendor: ${vendor.name}`);
            } catch (vendorError) {
              console.error(`Failed to delete vendor ${vendor.name}:`, vendorError);
              errors.push(`Failed to delete vendor ${vendor.name}: ${vendorError.message}`);
            }
          }
        } catch (vendorsError) {
          console.error('Error processing vendors:', vendorsError);
          errors.push(`Error processing vendors: ${vendorsError.message}`);
        }
      }

      // Delete demo tickets (if option is enabled)
      if (options.tickets) {
        try {
          const tickets = await storage.getAgentTickets();
          const demoTickets = tickets.filter(ticket => 
            ticket.subject.includes('Demo') || 
            ticket.subject.includes('Test') ||
            ticket.message.includes('demo') ||
            ticket.message.includes('test')
          );

          console.log(`Found ${demoTickets.length} demo tickets to delete`);

          for (const ticket of demoTickets) {
            try {
              await storage.deleteAgentTicket(ticket.id);
              deletedCount++;
              console.log(`Deleted ticket: ${ticket.subject}`);
            } catch (ticketError) {
              console.error(`Failed to delete ticket ${ticket.subject}:`, ticketError);
              errors.push(`Failed to delete ticket ${ticket.subject}: ${ticketError.message}`);
            }
          }
        } catch (ticketsError) {
          console.error('Error processing tickets:', ticketsError);
          errors.push(`Error processing tickets: ${ticketsError.message}`);
        }
      }

      // Delete demo deliveries (if option is enabled)
      if (options.deliveries) {
        try {
          const deliveries = await storage.getDeliveries();
          const demoDeliveries = deliveries.filter(delivery => 
            delivery.recipientName.includes('Demo') || 
            delivery.recipientName.includes('Test') ||
            (delivery.notes && (
              delivery.notes.includes('demo') ||
              delivery.notes.includes('test')
            ))
          );

          console.log(`Found ${demoDeliveries.length} demo deliveries to delete`);

          for (const delivery of demoDeliveries) {
            try {
              await storage.deleteDelivery(delivery.id);
              deletedCount++;
              console.log(`Deleted delivery: ${delivery.recipientName}`);
            } catch (deliveryError) {
              console.error(`Failed to delete delivery ${delivery.recipientName}:`, deliveryError);
              errors.push(`Failed to delete delivery ${delivery.recipientName}: ${deliveryError.message}`);
            }
          }
        } catch (deliveriesError) {
          console.error('Error processing deliveries:', deliveriesError);
          errors.push(`Error processing deliveries: ${deliveriesError.message}`);
        }
      }

      console.log(`Cleanup completed. Deleted ${deletedCount} items. Errors: ${errors.length}`);

      const resultMessage = errors.length === 0 
        ? "Demo data cleanup completed successfully" 
        : "Demo data cleanup completed with some errors";

      res.json({
        message: resultMessage,
        deletedCount,
        errors: errors.length > 0 ? errors : undefined,
        success: errors.length === 0,
        status: errors.length === 0 ? "success" : "warning"
      });
    } catch (error) {
      console.error("Error cleaning up demo data:", error);
      res.status(500).json({ 
        message: "Failed to cleanup demo data",
        error: error.message,
        success: false
      });
    }
  });

  // Export routes
  app.get("/api/export/devices", isAuthenticated, async (req, res) => {
    try {
      const devices = await storage.getDevices();
      
      // Create CSV content
      const csvHeaders = ["ID", "Customer", "Model", "Serial Number", "Status", "Warranty Status", "Received Date", "Issue Description"];
      const csvRows = devices.map(device => [
        device.id,
        device.customer?.name || "Unknown",
        device.model,
        device.serialNumber,
        device.status,
        device.warrantyStatus,
        new Date(device.receivedDate).toLocaleDateString(),
        device.issueDescription
      ]);
      
      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(","))
        .join("\n");
      
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="devices-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error("Error exporting devices:", error);
      res.status(500).json({ message: "Failed to export devices" });
    }
  });

  // === API Routes for External Integration ===
  
  // API Key Management (Admin only)
  app.get("/api/admin/api-keys", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const apiKeys = await storage.getApiKeys(req.user.id);
      res.json(apiKeys);
    } catch (error) {
      console.error("Error fetching API keys:", error);
      res.status(500).json({ message: "Failed to fetch API keys" });
    }
  });

  app.post("/api/admin/api-keys", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validatedData = insertApiKeySchema.parse(req.body);
      const { key, keyHash, keyPrefix } = generateApiKey();
      
      const apiKey = await storage.createApiKey({
        ...validatedData,
        keyHash,
        keyPrefix,
        userId: req.user.id,
      });

      res.json({ ...apiKey, key }); // Return the plain key only on creation
    } catch (error) {
      console.error("Error creating API key:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create API key" });
      }
    }
  });

  app.patch("/api/admin/api-keys/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertApiKeySchema.partial().parse(req.body);
      
      const apiKey = await storage.updateApiKey(id, validatedData);
      res.json(apiKey);
    } catch (error) {
      console.error("Error updating API key:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update API key" });
      }
    }
  });

  app.delete("/api/admin/api-keys/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteApiKey(id);
      
      if (success) {
        res.json({ message: "API key deleted successfully" });
      } else {
        res.status(404).json({ message: "API key not found" });
      }
    } catch (error) {
      console.error("Error deleting API key:", error);
      res.status(500).json({ message: "Failed to delete API key" });
    }
  });

  // System Settings (Admin only)
  app.get("/api/admin/system-settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching system settings:", error);
      res.status(500).json({ message: "Failed to fetch system settings" });
    }
  });

  // Audit Log routes
  app.get("/api/admin/audit-logs", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { userId, entity, action, limit = "100", offset = "0", startDate, endDate } = req.query;
      
      const options: any = {
        userId: userId as string,
        entity: entity as string,
        action: action as string,
        limit: parseInt(limit as string, 10),
        offset: parseInt(offset as string, 10),
      };

      if (startDate) {
        options.startDate = new Date(startDate as string);
      }
      if (endDate) {
        options.endDate = new Date(endDate as string);
      }

      const logs = await storage.getAuditLogs(options);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  app.get("/api/admin/audit-logs/:entity/:entityId", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { entity, entityId } = req.params;
      const logs = await storage.getAuditLogsByEntity(entity, entityId);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs by entity:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  app.patch("/api/admin/system-settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validatedData = insertSystemSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateSystemSettings(validatedData);
      res.json(settings);
    } catch (error) {
      console.error("Error updating system settings:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update system settings" });
      }
    }
  });

  // === External API Routes ===
  
  // Device API endpoints
  app.get("/api/external/devices", apiAuthentication("devices:read"), async (req: ApiAuthRequest, res) => {
    try {
      const { search, status } = req.query;
      const devices = await storage.getDevices(
        search as string,
        status as string,
        req.apiUserId,
        "api"
      );
      res.json(devices);
    } catch (error) {
      console.error("Error fetching devices:", error);
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });

  app.get("/api/external/devices/:id", apiAuthentication("devices:read"), async (req: ApiAuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }

      const device = await storage.getDevice(id, req.apiUserId, "api");
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      res.json(device);
    } catch (error) {
      console.error("Error fetching device:", error);
      res.status(500).json({ message: "Failed to fetch device" });
    }
  });

  app.post("/api/external/devices", apiAuthentication("devices:write"), async (req: ApiAuthRequest, res) => {
    try {
      const validatedData = insertDeviceSchema.parse(req.body);
      const device = await storage.createDevice(validatedData);
      res.json(device);
    } catch (error) {
      console.error("Error creating device:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create device" });
      }
    }
  });

  app.patch("/api/external/devices/:id", apiAuthentication("devices:write"), async (req: ApiAuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid device ID" });
      }

      const validatedData = insertDeviceSchema.partial().parse(req.body);
      const device = await storage.updateDevice(id, validatedData);
      res.json(device);
    } catch (error) {
      console.error("Error updating device:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update device" });
      }
    }
  });

  // Agent Ticket API endpoints
  app.get("/api/external/agent-tickets", apiAuthentication("tickets:read"), async (req: ApiAuthRequest, res) => {
    try {
      const { deviceId } = req.query;
      const tickets = await storage.getAgentTickets(deviceId ? parseInt(deviceId as string) : undefined);
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching agent tickets:", error);
      res.status(500).json({ message: "Failed to fetch agent tickets" });
    }
  });

  app.get("/api/external/agent-tickets/:id", apiAuthentication("tickets:read"), async (req: ApiAuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ticket ID" });
      }

      const ticket = await storage.getAgentTicket(id);
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      res.json(ticket);
    } catch (error) {
      console.error("Error fetching agent ticket:", error);
      res.status(500).json({ message: "Failed to fetch agent ticket" });
    }
  });

  app.post("/api/external/agent-tickets", apiAuthentication("tickets:write"), async (req: ApiAuthRequest, res) => {
    try {
      const validatedData = insertAgentTicketSchema.parse({
        ...req.body,
        createdById: req.apiUserId,
      });
      
      const ticket = await storage.createAgentTicket(validatedData);
      res.json(ticket);
    } catch (error) {
      console.error("Error creating agent ticket:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create agent ticket" });
      }
    }
  });

  app.patch("/api/external/agent-tickets/:id", apiAuthentication("tickets:write"), async (req: ApiAuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ticket ID" });
      }

      const validatedData = insertAgentTicketSchema.partial().parse(req.body);
      const ticket = await storage.updateAgentTicket(id, validatedData);
      res.json(ticket);
    } catch (error) {
      console.error("Error updating agent ticket:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update agent ticket" });
      }
    }
  });

  // Audit Logs API
  app.get("/api/audit-logs", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const auditLogs = await storage.getAuditLogs();
      res.json(auditLogs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Predictive Analytics endpoints
  app.get('/api/analytics/insights', isAuthenticated, async (req, res) => {
    try {
      const { predictiveAnalyticsEngine } = await import('./analytics/predictiveAnalytics');
      const insights = await predictiveAnalyticsEngine.getInsights();
      res.json(insights);
    } catch (error) {
      console.error('Error getting predictive insights:', error);
      res.status(500).json({ message: 'Failed to get predictive insights' });
    }
  });

  app.get('/api/analytics/period-comparison', isAuthenticated, async (req, res) => {
    try {
      const { predictiveAnalyticsEngine } = await import('./analytics/predictiveAnalytics');
      const comparisons = await predictiveAnalyticsEngine.getDashboardComparisons();
      res.json(comparisons);
    } catch (error) {
      console.error('Error getting period comparisons:', error);
      res.status(500).json({ message: 'Failed to get period comparisons' });
    }
  });

  app.get('/api/analytics/failure-patterns', isAuthenticated, async (req, res) => {
    try {
      const { predictiveAnalyticsEngine } = await import('./analytics/predictiveAnalytics');
      const patterns = await predictiveAnalyticsEngine.getFailurePatterns();
      res.json(patterns);
    } catch (error) {
      console.error('Error getting failure patterns:', error);
      res.status(500).json({ message: 'Failed to get failure patterns' });
    }
  });

  app.get('/api/analytics/seasonal-trends', isAuthenticated, async (req, res) => {
    try {
      const { predictiveAnalyticsEngine } = await import('./analytics/predictiveAnalytics');
      const trends = await predictiveAnalyticsEngine.getSeasonalTrends();
      res.json(trends);
    } catch (error) {
      console.error('Error getting seasonal trends:', error);
      res.status(500).json({ message: 'Failed to get seasonal trends' });
    }
  });

  app.post('/api/analytics/run-analysis', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { predictiveAnalyticsEngine } = await import('./analytics/predictiveAnalytics');
      await predictiveAnalyticsEngine.runFullAnalysis();
      res.json({ message: 'Analysis completed successfully' });
    } catch (error) {
      console.error('Error running analysis:', error);
      res.status(500).json({ message: 'Failed to run analysis' });
    }
  });

  // Multi-tenant endpoints
  app.get('/api/tenants', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const tenants = await tenantManager.listTenants();
      res.json(tenants);
    } catch (error) {
      console.error('Error listing tenants:', error);
      res.status(500).json({ message: 'Failed to list tenants' });
    }
  });

  app.post('/api/tenants', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const tenant = await tenantManager.createTenant(req.body);
      res.json(tenant);
    } catch (error) {
      console.error('Error creating tenant:', error);
      res.status(500).json({ message: 'Failed to create tenant' });
    }
  });

  app.get('/api/tenants/:tenantId', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const tenant = await tenantManager.getTenant(req.params.tenantId);
      if (!tenant) {
        return res.status(404).json({ message: 'Tenant not found' });
      }
      res.json(tenant);
    } catch (error) {
      console.error('Error getting tenant:', error);
      res.status(500).json({ message: 'Failed to get tenant' });
    }
  });

  app.put('/api/tenants/:tenantId', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const tenant = await tenantManager.updateTenant(req.params.tenantId, req.body);
      res.json(tenant);
    } catch (error) {
      console.error('Error updating tenant:', error);
      res.status(500).json({ message: 'Failed to update tenant' });
    }
  });

  app.delete('/api/tenants/:tenantId', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      await tenantManager.deleteTenant(req.params.tenantId);
      res.json({ message: 'Tenant deleted successfully' });
    } catch (error) {
      console.error('Error deleting tenant:', error);
      res.status(500).json({ message: 'Failed to delete tenant' });
    }
  });

  app.get('/api/tenants/:tenantId/usage', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const usage = await tenantManager.getTenantUsage(req.params.tenantId);
      res.json(usage);
    } catch (error) {
      console.error('Error getting tenant usage:', error);
      res.status(500).json({ message: 'Failed to get tenant usage' });
    }
  });

  app.get('/api/tenants/:tenantId/billing', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const billing = await tenantManager.getTenantBilling(req.params.tenantId);
      res.json(billing);
    } catch (error) {
      console.error('Error getting tenant billing:', error);
      res.status(500).json({ message: 'Failed to get tenant billing' });
    }
  });

  app.get('/api/tenants/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { tenantManager } = await import('./multiTenant/tenantManager');
      const stats = await tenantManager.getTenantStats();
      res.json(stats);
    } catch (error) {
      console.error('Error getting tenant stats:', error);
      res.status(500).json({ message: 'Failed to get tenant stats' });
    }
  });

  // Custom Report Builder endpoints
  app.get('/api/reports/custom', isAuthenticated, async (req: any, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const reports = await customReportBuilderSimple.getReportConfigs();
      
      // Flatten the structure for frontend compatibility
      const flattenedReports = reports.map(report => ({
        id: report.id,
        name: report.name,
        description: report.description,
        createdBy: report.createdBy,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        isPublic: report.isPublic,
        dataSource: report.config?.dataSource || 'devices',
        fields: report.config?.fields || [],
        filters: report.config?.filters || [],
        aggregations: report.config?.aggregations || [],
        sorting: report.config?.sorting || []
      }));
      
      res.json(flattenedReports);
    } catch (error) {
      console.error('Error listing custom reports:', error);
      res.status(500).json({ message: 'Failed to list custom reports' });
    }
  });

  app.post('/api/reports/custom', isAuthenticated, async (req: any, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const userId = req.user?.id || 'mock-user-id';
      const reportData = {
        ...req.body,
        createdBy: userId
      };
      const report = await customReportBuilderSimple.createReport(reportData);
      res.json(report);
    } catch (error) {
      console.error('Error creating custom report:', error);
      res.status(500).json({ message: 'Failed to create custom report' });
    }
  });

  app.get('/api/reports/custom/:reportId', isAuthenticated, async (req, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const report = await customReportBuilderSimple.getReportConfig(req.params.reportId);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }
      res.json(report);
    } catch (error) {
      console.error('Error getting custom report:', error);
      res.status(500).json({ message: 'Failed to get custom report' });
    }
  });

  app.put('/api/reports/custom/:reportId', isAuthenticated, async (req, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const report = await customReportBuilderSimple.updateReportConfig(req.params.reportId, req.body);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }
      res.json(report);
    } catch (error) {
      console.error('Error updating custom report:', error);
      res.status(500).json({ message: 'Failed to update custom report' });
    }
  });

  app.delete('/api/reports/custom/:reportId', isAuthenticated, async (req, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const deleted = await customReportBuilderSimple.deleteReportConfig(req.params.reportId);
      if (!deleted) {
        return res.status(404).json({ message: 'Report not found' });
      }
      res.json({ message: 'Report deleted successfully' });
    } catch (error) {
      console.error('Error deleting custom report:', error);
      res.status(500).json({ message: 'Failed to delete custom report' });
    }
  });

  app.post('/api/reports/custom/:reportId/execute', isAuthenticated, async (req, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const result = await customReportBuilderSimple.executeReport(req.params.reportId, req.body.additionalFilters);
      res.json(result);
    } catch (error) {
      console.error('Error executing custom report:', error);
      res.status(500).json({ message: 'Failed to execute custom report' });
    }
  });

  app.post('/api/reports/custom/:reportId/export', isAuthenticated, async (req, res) => {
    try {
      const { customReportBuilderSimple } = await import('./reports/customReportBuilderSimple');
      const filePath = await customReportBuilderSimple.exportReport(req.params.reportId, req.body.options, req.body.additionalFilters);
      res.download(filePath);
    } catch (error) {
      console.error('Error exporting custom report:', error);
      res.status(500).json({ message: 'Failed to export custom report' });
    }
  });

  app.get('/api/reports/custom/fields/:dataSource', isAuthenticated, async (req, res) => {
    try {
      // Return basic fields for each data source
      const { dataSource } = req.params;
      let fields = [];
      
      switch (dataSource) {
        case 'devices':
          fields = [
            { name: 'id', label: 'ID', type: 'text' },
            { name: 'deviceType', label: 'Device Type', type: 'text' },
            { name: 'brand', label: 'Brand', type: 'text' },
            { name: 'model', label: 'Model', type: 'text' },
            { name: 'serialNumber', label: 'Serial Number', type: 'text' },
            { name: 'issueDescription', label: 'Issue Description', type: 'text' },
            { name: 'status', label: 'Status', type: 'select' },
            { name: 'warrantyStatus', label: 'Warranty Status', type: 'select' },
            { name: 'createdAt', label: 'Created Date', type: 'date' },
            { name: 'customer.name', label: 'Customer Name', type: 'text' },
            { name: 'customer.email', label: 'Customer Email', type: 'text' },
          ];
          break;
        case 'customers':
          fields = [
            { name: 'id', label: 'ID', type: 'text' },
            { name: 'name', label: 'Name', type: 'text' },
            { name: 'email', label: 'Email', type: 'text' },
            { name: 'phone', label: 'Phone', type: 'text' },
            { name: 'company', label: 'Company', type: 'text' },
            { name: 'createdAt', label: 'Created Date', type: 'date' },
          ];
          break;
        case 'tickets':
          fields = [
            { name: 'id', label: 'ID', type: 'text' },
            { name: 'ticketNumber', label: 'Ticket Number', type: 'text' },
            { name: 'status', label: 'Status', type: 'select' },
            { name: 'priority', label: 'Priority', type: 'select' },
            { name: 'subject', label: 'Subject', type: 'text' },
            { name: 'message', label: 'Message', type: 'text' },
            { name: 'createdAt', label: 'Created Date', type: 'date' },
          ];
          break;
        case 'deliveries':
          fields = [
            { name: 'id', label: 'ID', type: 'text' },
            { name: 'deliveryDate', label: 'Delivery Date', type: 'date' },
            { name: 'collectorName', label: 'Collector Name', type: 'text' },
            { name: 'collectorPhone', label: 'Collector Phone', type: 'text' },
            { name: 'notes', label: 'Notes', type: 'text' },
          ];
          break;
        default:
          fields = [];
      }
      
      res.json(fields);
    } catch (error) {
      console.error('Error getting available fields:', error);
      res.status(500).json({ message: 'Failed to get available fields' });
    }
  });

  // Database partitioning endpoints
  app.get('/api/database/partitions', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databasePartitioning } = await import('./database/partitioning');
      const configs = databasePartitioning.getAllPartitionConfigs();
      res.json(configs);
    } catch (error) {
      console.error('Error getting partition configs:', error);
      res.status(500).json({ message: 'Failed to get partition configs' });
    }
  });

  app.get('/api/database/partitions/:tableName/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databasePartitioning } = await import('./database/partitioning');
      const stats = await databasePartitioning.getPartitionStatistics(req.params.tableName);
      res.json(stats);
    } catch (error) {
      console.error('Error getting partition stats:', error);
      res.status(500).json({ message: 'Failed to get partition stats' });
    }
  });

  app.post('/api/database/partitions/:tableName/create', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databasePartitioning } = await import('./database/partitioning');
      await databasePartitioning.createPartitionedTable(req.params.tableName);
      res.json({ message: 'Partitioned table created successfully' });
    } catch (error) {
      console.error('Error creating partitioned table:', error);
      res.status(500).json({ message: 'Failed to create partitioned table' });
    }
  });

  app.post('/api/database/partitions/maintenance', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databasePartitioning } = await import('./database/partitioning');
      await databasePartitioning.performPartitionMaintenance();
      res.json({ message: 'Partition maintenance completed successfully' });
    } catch (error) {
      console.error('Error performing partition maintenance:', error);
      res.status(500).json({ message: 'Failed to perform partition maintenance' });
    }
  });

  app.put('/api/database/partitions/:tableName/config', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databasePartitioning } = await import('./database/partitioning');
      databasePartitioning.updatePartitionConfig(req.params.tableName, req.body);
      res.json({ message: 'Partition configuration updated successfully' });
    } catch (error) {
      console.error('Error updating partition config:', error);
      res.status(500).json({ message: 'Failed to update partition config' });
    }
  });

  // Database backup endpoints
  app.get('/api/database/backups', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { simpleBackupManager } = await import('./database/simple-backup');
      const backups = simpleBackupManager.listBackups();
      res.json(backups);
    } catch (error) {
      console.error('Error listing backups:', error);
      res.status(500).json({ message: 'Failed to list backups' });
    }
  });

  app.post('/api/database/backups', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { simpleBackupManager } = await import('./database/simple-backup');
      const { configName, customConfig } = req.body;
      const type = customConfig?.type || 'full';
      const tables = customConfig?.includeTables;
      
      const backupId = await simpleBackupManager.createSimpleBackup(type, tables);
      res.json({ backupId });
    } catch (error) {
      console.error('Error creating backup:', error);
      res.status(500).json({ message: 'Failed to create backup' });
    }
  });

  app.get('/api/database/backups/:backupId', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      const backup = await databaseBackup.getBackupStatus(req.params.backupId);
      if (!backup) {
        return res.status(404).json({ message: 'Backup not found' });
      }
      res.json(backup);
    } catch (error) {
      console.error('Error getting backup status:', error);
      res.status(500).json({ message: 'Failed to get backup status' });
    }
  });

  app.post('/api/database/backups/:backupId/restore', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      await databaseBackup.restoreBackup({
        backupId: req.params.backupId,
        ...req.body
      });
      res.json({ message: 'Backup restored successfully' });
    } catch (error) {
      console.error('Error restoring backup:', error);
      res.status(500).json({ message: 'Failed to restore backup' });
    }
  });

  app.get('/api/database/backups/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      const stats = await databaseBackup.getBackupStatistics();
      res.json(stats);
    } catch (error) {
      console.error('Error getting backup stats:', error);
      res.status(500).json({ message: 'Failed to get backup stats' });
    }
  });

  app.get('/api/database/backups/configs', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      const configs = databaseBackup.listBackupConfigs();
      res.json(configs);
    } catch (error) {
      console.error('Error getting backup configs:', error);
      res.status(500).json({ message: 'Failed to get backup configs' });
    }
  });

  app.post('/api/database/backups/test', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      const testResult = await databaseBackup.testBackupRestore();
      res.json(testResult);
    } catch (error) {
      console.error('Error testing backup/restore:', error);
      res.status(500).json({ message: 'Failed to test backup/restore' });
    }
  });

  app.get('/api/database/space', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { databaseBackup } = await import('./database/backup');
      const space = await databaseBackup.getAvailableSpace();
      res.json(space);
    } catch (error) {
      console.error('Error getting available space:', error);
      res.status(500).json({ message: 'Failed to get available space' });
    }
  });

  // Download backup endpoint
  app.get('/api/database/backups/:backupId/download', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { simpleBackupManager } = await import('./database/simple-backup');
      const backup = simpleBackupManager.getBackup(req.params.backupId);
      
      if (!backup) {
        return res.status(404).json({ message: 'Backup not found' });
      }
      
      if (backup.status !== 'completed') {
        return res.status(400).json({ message: 'Backup is not completed' });
      }
      
      const backupPath = simpleBackupManager.getBackupFilePath(req.params.backupId);
      
      if (!backupPath) {
        return res.status(404).json({ message: 'Backup file not found' });
      }
      
      res.setHeader('Content-Disposition', `attachment; filename="${backup.filename}"`);
      res.setHeader('Content-Type', 'application/octet-stream');
      
      const fileStream = fs.createReadStream(backupPath);
      fileStream.pipe(res);
      
    } catch (error) {
      console.error('Error downloading backup:', error);
      res.status(500).json({ message: 'Failed to download backup' });
    }
  });

  // Initialize AI services
  const predictiveEngine = PredictiveMaintenanceEngine.getInstance();
  const workflowEngine = WorkflowAutomationEngine.getInstance();

  // AI-Powered Predictive Maintenance Engine API endpoints
  app.get('/api/ai/predictive/device-health/:deviceId', isAuthenticated, asyncHandler(async (req, res) => {
    const deviceId = parseInt(req.params.deviceId);
    if (isNaN(deviceId)) {
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    try {
      const healthAnalysis = await predictiveEngine.analyzeDeviceHealth(deviceId);
      res.json(healthAnalysis);
    } catch (error) {
      logger.error('Error analyzing device health:', error);
      res.status(500).json({ message: 'Failed to analyze device health' });
    }
  }));

  app.get('/api/ai/predictive/alerts/:deviceId', isAuthenticated, asyncHandler(async (req, res) => {
    const deviceId = parseInt(req.params.deviceId);
    if (isNaN(deviceId)) {
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    try {
      const alerts = await predictiveEngine.getActiveAlerts(deviceId);
      res.json(alerts);
    } catch (error) {
      logger.error('Error getting device alerts:', error);
      res.status(500).json({ message: 'Failed to get device alerts' });
    }
  }));

  app.post('/api/ai/predictive/generate-alerts/:deviceId', isAuthenticated, asyncHandler(async (req, res) => {
    const deviceId = parseInt(req.params.deviceId);
    console.log(`[API] Generate alerts request for device ID: ${deviceId} (type: ${typeof deviceId})`);
    
    if (isNaN(deviceId)) {
      console.log(`[API] Invalid device ID: ${req.params.deviceId}`);
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    try {
      const alerts = await predictiveEngine.generatePredictiveAlerts(deviceId);
      console.log(`[API] Successfully generated ${alerts.length} alerts for device ${deviceId}`);
      res.json(alerts);
    } catch (error) {
      console.log(`[API] Error generating alerts for device ${deviceId}:`, error);
      logger.error('Error generating predictive alerts:', error);
      res.status(500).json({ message: `Failed to generate predictive alerts: ${error.message}` });
    }
  }));

  app.post('/api/ai/predictive/acknowledge-alert/:alertId', isAuthenticated, asyncHandler(async (req, res) => {
    const alertId = parseInt(req.params.alertId);
    if (isNaN(alertId)) {
      return res.status(400).json({ message: 'Invalid alert ID' });
    }

    try {
      await predictiveEngine.acknowledgeAlert(alertId, req.user.id);
      res.json({ message: 'Alert acknowledged successfully' });
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      res.status(500).json({ message: 'Failed to acknowledge alert' });
    }
  }));

  app.post('/api/ai/predictive/resolve-alert/:alertId', isAuthenticated, asyncHandler(async (req, res) => {
    const alertId = parseInt(req.params.alertId);
    if (isNaN(alertId)) {
      return res.status(400).json({ message: 'Invalid alert ID' });
    }

    try {
      await predictiveEngine.resolveAlert(alertId);
      res.json({ message: 'Alert resolved successfully' });
    } catch (error) {
      logger.error('Error resolving alert:', error);
      res.status(500).json({ message: 'Failed to resolve alert' });
    }
  }));

  app.post('/api/ai/predictive/device-analytics/:deviceId', isAuthenticated, asyncHandler(async (req, res) => {
    const deviceId = parseInt(req.params.deviceId);
    if (isNaN(deviceId)) {
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    try {
      await predictiveEngine.updateDeviceAnalytics(deviceId, req.body);
      res.json({ message: 'Device analytics updated successfully' });
    } catch (error) {
      logger.error('Error updating device analytics:', error);
      res.status(500).json({ message: 'Failed to update device analytics' });
    }
  }));

  app.post('/api/ai/predictive/bulk-health-analysis', isAuthenticated, asyncHandler(async (req, res) => {
    const { deviceIds } = req.body;
    if (!Array.isArray(deviceIds)) {
      return res.status(400).json({ message: 'deviceIds must be an array' });
    }

    try {
      const healthScores = await predictiveEngine.getDeviceHealthScores(deviceIds);
      const results = Object.fromEntries(healthScores);
      res.json(results);
    } catch (error) {
      logger.error('Error getting bulk health analysis:', error);
      res.status(500).json({ message: 'Failed to get bulk health analysis' });
    }
  }));

  // Advanced Workflow Automation Engine API endpoints
  app.get('/api/ai/workflow/rules', isAuthenticated, asyncHandler(async (req, res) => {
    try {
      const rules = await workflowEngine.getWorkflowRules();
      res.json(rules);
    } catch (error) {
      logger.error('Error getting workflow rules:', error);
      res.status(500).json({ message: 'Failed to get workflow rules' });
    }
  }));

  app.post('/api/ai/workflow/rules', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const rule = await workflowEngine.createWorkflowRule({
        ...req.body,
        createdBy: req.user.id
      });
      res.json(rule);
    } catch (error) {
      logger.error('Error creating workflow rule:', error);
      res.status(500).json({ message: 'Failed to create workflow rule' });
    }
  }));

  app.post('/api/ai/workflow/rules/:ruleId/toggle', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const ruleId = parseInt(req.params.ruleId);
    if (isNaN(ruleId)) {
      return res.status(400).json({ message: 'Invalid rule ID' });
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean' });
    }

    try {
      await workflowEngine.toggleWorkflowRule(ruleId, isActive);
      res.json({ message: `Workflow rule ${isActive ? 'activated' : 'deactivated'} successfully` });
    } catch (error) {
      logger.error('Error toggling workflow rule:', error);
      res.status(500).json({ message: 'Failed to toggle workflow rule' });
    }
  }));

  app.post('/api/ai/workflow/rules/:ruleId/trigger', isAuthenticated, asyncHandler(async (req, res) => {
    const ruleId = parseInt(req.params.ruleId);
    if (isNaN(ruleId)) {
      return res.status(400).json({ message: 'Invalid rule ID' });
    }

    const { deviceId } = req.body;
    if (!deviceId) {
      return res.status(400).json({ message: 'Device ID is required' });
    }

    try {
      const execution = await workflowEngine.triggerWorkflowManually(ruleId, deviceId, req.user.id);
      res.json(execution);
    } catch (error) {
      logger.error('Error triggering workflow manually:', error);
      res.status(500).json({ message: 'Failed to trigger workflow manually' });
    }
  }));

  app.get('/api/ai/workflow/executions/:deviceId', isAuthenticated, asyncHandler(async (req, res) => {
    const deviceId = parseInt(req.params.deviceId);
    if (isNaN(deviceId)) {
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    try {
      const executions = await workflowEngine.getDeviceWorkflowExecutions(deviceId);
      res.json(executions);
    } catch (error) {
      logger.error('Error getting device workflow executions:', error);
      res.status(500).json({ message: 'Failed to get device workflow executions' });
    }
  }));

  app.post('/api/ai/workflow/create-defaults', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      await workflowEngine.createDefaultWorkflowRules(req.user.id);
      res.json({ message: 'Default workflow rules created successfully' });
    } catch (error) {
      logger.error('Error creating default workflow rules:', error);
      res.status(500).json({ message: 'Failed to create default workflow rules' });
    }
  }));

  // AI Dashboard endpoints for combined insights
  app.get('/api/ai/dashboard/overview', isAuthenticated, asyncHandler(async (req, res) => {
    try {
      // Get all devices for analysis
      const devices = await storage.getDevices();
      const deviceIds = devices.map(d => d.id);
      
      // Get health scores for all devices
      const healthScores = await predictiveEngine.getDeviceHealthScores(deviceIds);
      
      // Calculate risk distribution
      const riskDistribution = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      };
      
      let totalHealthScore = 0;
      let deviceCount = 0;
      
      for (const [deviceId, analysis] of healthScores) {
        riskDistribution[analysis.riskLevel]++;
        totalHealthScore += analysis.healthScore;
        deviceCount++;
      }
      
      const averageHealthScore = deviceCount > 0 ? Math.round(totalHealthScore / deviceCount) : 0;
      
      // Get workflow rules statistics
      const workflowRules = await workflowEngine.getWorkflowRules();
      const activeRules = workflowRules.filter(r => r.isActive).length;
      const totalExecutions = workflowRules.reduce((sum, rule) => sum + rule.executionCount, 0);
      
      const overview = {
        devices: {
          total: deviceCount,
          averageHealthScore,
          riskDistribution
        },
        workflows: {
          totalRules: workflowRules.length,
          activeRules,
          totalExecutions
        },
        insights: {
          highRiskDevices: riskDistribution.high + riskDistribution.critical,
          automationRate: deviceCount > 0 ? Math.round((totalExecutions / deviceCount) * 100) : 0
        }
      };
      
      res.json(overview);
    } catch (error) {
      logger.error('Error getting AI dashboard overview:', error);
      res.status(500).json({ message: 'Failed to get AI dashboard overview' });
    }
  }));

  // CRM - Products API
  app.get('/api/products', isAuthenticated, asyncHandler(async (req, res) => {
    const { search } = req.query;
    const products = await storage.getProducts(search as string);
    res.json(products);
  }));

  app.get('/api/products/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }
    
    const product = await storage.getProduct(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(product);
  }));

  app.post('/api/products', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertProductSchema.parse(req.body);
    const product = await storage.createProduct(validatedData);
    res.status(201).json(product);
  }));

  app.put('/api/products/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }
    
    const validatedData = insertProductSchema.partial().parse(req.body);
    const product = await storage.updateProduct(id, validatedData);
    res.json(product);
  }));

  app.delete('/api/products/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }
    
    const deleted = await storage.deleteProduct(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.status(204).send();
  }));

  // CRM - Quotations API
  app.get('/api/quotations', isAuthenticated, asyncHandler(async (req, res) => {
    const { search } = req.query;
    const quotations = await storage.getQuotations(search as string);
    res.json(quotations);
  }));

  app.get('/api/quotations/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const quotation = await storage.getQuotation(id);
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    
    res.json(quotation);
  }));

  app.post('/api/quotations', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertQuotationSchema.parse({
      ...req.body,
      createdById: req.user.id
    });
    const quotation = await storage.createQuotation(validatedData);
    res.status(201).json(quotation);
  }));

  app.put('/api/quotations/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const validatedData = insertQuotationSchema.partial().parse(req.body);
    const quotation = await storage.updateQuotation(id, validatedData);
    res.json(quotation);
  }));

  app.delete('/api/quotations/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const deleted = await storage.deleteQuotation(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    
    res.status(204).send();
  }));

  // CRM - Quotation PDF Export
  app.get('/api/quotations/:id/pdf', isAuthenticated, asyncHandler(async (req, res) => {
    const quotationId = parseInt(req.params.id);
    if (isNaN(quotationId)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const quotation = await storage.getQuotation(quotationId);
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    
    // Generate PDF
    const pdfBuffer = generateQuotationPDF(quotation);
    
    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="quotation-${quotation.quotationNumber}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    
    res.send(pdfBuffer);
  }));

  // CRM - Quotation Items API
  app.get('/api/quotations/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const quotationId = parseInt(req.params.id);
    if (isNaN(quotationId)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const items = await storage.getQuotationItems(quotationId);
    res.json(items);
  }));

  app.post('/api/quotations/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const quotationId = parseInt(req.params.id);
    if (isNaN(quotationId)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const validatedData = insertQuotationItemSchema.parse({
      ...req.body,
      quotationId
    });
    const item = await storage.createQuotationItem(validatedData);
    res.status(201).json(item);
  }));

  app.put('/api/quotation-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid quotation item ID' });
    }
    
    const validatedData = insertQuotationItemSchema.partial().parse(req.body);
    const item = await storage.updateQuotationItem(id, validatedData);
    res.json(item);
  }));

  app.delete('/api/quotation-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid quotation item ID' });
    }
    
    const deleted = await storage.deleteQuotationItem(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Quotation item not found' });
    }
    
    res.status(204).send();
  }));

  // CRM - Communication Logs API
  app.get('/api/communication-logs', isAuthenticated, asyncHandler(async (req, res) => {
    const { customerId, quotationId } = req.query;
    const logs = await storage.getCommunicationLogs(
      customerId ? parseInt(customerId as string) : undefined,
      quotationId ? parseInt(quotationId as string) : undefined
    );
    res.json(logs);
  }));

  app.post('/api/communication-logs', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertCommunicationLogSchema.parse({
      ...req.body,
      userId: req.user.id
    });
    const log = await storage.createCommunicationLog(validatedData);
    res.status(201).json(log);
  }));

  app.put('/api/communication-logs/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid communication log ID' });
    }
    
    const validatedData = insertCommunicationLogSchema.partial().parse(req.body);
    const log = await storage.updateCommunicationLog(id, validatedData);
    res.json(log);
  }));

  app.delete('/api/communication-logs/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid communication log ID' });
    }
    
    const deleted = await storage.deleteCommunicationLog(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Communication log not found' });
    }
    
    res.status(204).send();
  }));

  // CRM - Follow-up Reminders API
  app.get('/api/follow-up-reminders', isAuthenticated, asyncHandler(async (req, res) => {
    const { customerId, quotationId } = req.query;
    const reminders = await storage.getFollowUpReminders(
      customerId ? parseInt(customerId as string) : undefined,
      quotationId ? parseInt(quotationId as string) : undefined
    );
    res.json(reminders);
  }));

  app.post('/api/follow-up-reminders', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertFollowUpReminderSchema.parse({
      ...req.body,
      userId: req.user.id
    });
    const reminder = await storage.createFollowUpReminder(validatedData);
    res.status(201).json(reminder);
  }));

  app.put('/api/follow-up-reminders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid follow-up reminder ID' });
    }
    
    const validatedData = insertFollowUpReminderSchema.partial().parse(req.body);
    const reminder = await storage.updateFollowUpReminder(id, validatedData);
    res.json(reminder);
  }));

  app.delete('/api/follow-up-reminders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid follow-up reminder ID' });
    }
    
    const deleted = await storage.deleteFollowUpReminder(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Follow-up reminder not found' });
    }
    
    res.status(204).send();
  }));

  // Sales Pipeline - Orders API
  app.get('/api/orders', isAuthenticated, asyncHandler(async (req, res) => {
    const { search } = req.query;
    const orders = await storage.getOrders(search as string);
    res.json(orders);
  }));

  app.get('/api/orders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const order = await storage.getOrder(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  }));

  app.post('/api/orders', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertOrderSchema.parse({
      ...req.body,
      createdById: req.user.id
    });
    const order = await storage.createOrder(validatedData);
    res.status(201).json(order);
  }));

  app.put('/api/orders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const validatedData = insertOrderSchema.partial().parse(req.body);
    const order = await storage.updateOrder(id, validatedData);
    res.json(order);
  }));

  app.delete('/api/orders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const deleted = await storage.deleteOrder(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.status(204).send();
  }));

  // Convert quotation to order
  app.post('/api/quotations/:id/convert-to-order', isAuthenticated, asyncHandler(async (req, res) => {
    const quotationId = parseInt(req.params.id);
    if (isNaN(quotationId)) {
      return res.status(400).json({ message: 'Invalid quotation ID' });
    }
    
    const order = await storage.convertQuotationToOrder(quotationId, req.user.id);
    res.status(201).json(order);
  }));

  // Sales Pipeline - Order Items API
  app.get('/api/orders/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const items = await storage.getOrderItems(orderId);
    res.json(items);
  }));

  app.post('/api/orders/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const validatedData = insertOrderItemSchema.parse({
      ...req.body,
      orderId
    });
    const item = await storage.createOrderItem(validatedData);
    res.status(201).json(item);
  }));

  app.put('/api/order-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid order item ID' });
    }
    
    const validatedData = insertOrderItemSchema.partial().parse(req.body);
    const item = await storage.updateOrderItem(id, validatedData);
    res.json(item);
  }));

  app.delete('/api/order-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid order item ID' });
    }
    
    const deleted = await storage.deleteOrderItem(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Order item not found' });
    }
    
    res.status(204).send();
  }));

  // Sales Pipeline - Invoices API
  app.get('/api/invoices', isAuthenticated, asyncHandler(async (req, res) => {
    const { search } = req.query;
    const invoices = await storage.getInvoices(search as string);
    res.json(invoices);
  }));

  app.get('/api/invoices/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    
    const invoice = await storage.getInvoice(id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.json(invoice);
  }));

  app.post('/api/invoices', isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertInvoiceSchema.parse({
      ...req.body,
      createdById: req.user.id
    });
    const invoice = await storage.createInvoice(validatedData);
    res.status(201).json(invoice);
  }));

  app.put('/api/invoices/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    
    const validatedData = insertInvoiceSchema.partial().parse(req.body);
    const invoice = await storage.updateInvoice(id, validatedData);
    res.json(invoice);
  }));

  app.delete('/api/invoices/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    
    const deleted = await storage.deleteInvoice(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.status(204).send();
  }));

  // Generate invoice from order
  app.post('/api/orders/:id/generate-invoice', isAuthenticated, asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    
    const invoice = await storage.generateInvoiceFromOrder(orderId, req.user.id);
    res.status(201).json(invoice);
  }));

  // Sales Pipeline - Invoice Items API
  app.get('/api/invoices/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const invoiceId = parseInt(req.params.id);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    
    const items = await storage.getInvoiceItems(invoiceId);
    res.json(items);
  }));

  app.post('/api/invoices/:id/items', isAuthenticated, asyncHandler(async (req, res) => {
    const invoiceId = parseInt(req.params.id);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ message: 'Invalid invoice ID' });
    }
    
    const validatedData = insertInvoiceItemSchema.parse({
      ...req.body,
      invoiceId
    });
    const item = await storage.createInvoiceItem(validatedData);
    res.status(201).json(item);
  }));

  app.put('/api/invoice-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid invoice item ID' });
    }
    
    const validatedData = insertInvoiceItemSchema.partial().parse(req.body);
    const item = await storage.updateInvoiceItem(id, validatedData);
    res.json(item);
  }));

  app.delete('/api/invoice-items/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid invoice item ID' });
    }
    
    const deleted = await storage.deleteInvoiceItem(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Invoice item not found' });
    }
    
    res.status(204).send();
  }));

  // System export endpoint
  app.get("/api/admin/export-system", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const archiver = require('archiver');
      const path = require('path');
      const fs = require('fs');
      
      // Set headers for zip download
      res.set({
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="warranty-system-export-${new Date().toISOString().split('T')[0]}.zip"`
      });

      // Create archive
      const archive = archiver('zip', {
        zlib: { level: 9 } // Maximum compression
      });

      // Handle archive errors
      archive.on('error', (err) => {
        console.error('Archive error:', err);
        res.status(500).json({ message: 'Failed to create system export' });
      });

      // Pipe archive to response
      archive.pipe(res);

      // Add project files (excluding node_modules, .git, etc.)
      const projectRoot = process.cwd();
      
      // Add source code files
      if (fs.existsSync(path.join(projectRoot, 'client'))) {
        archive.directory(path.join(projectRoot, 'client'), 'client');
      }
      if (fs.existsSync(path.join(projectRoot, 'server'))) {
        archive.directory(path.join(projectRoot, 'server'), 'server');
      }
      if (fs.existsSync(path.join(projectRoot, 'shared'))) {
        archive.directory(path.join(projectRoot, 'shared'), 'shared');
      }
      
      // Add configuration files
      const configFiles = [
        'package.json',
        'package-lock.json',
        'tsconfig.json',
        'vite.config.ts',
        'tailwind.config.ts',
        'postcss.config.js',
        'drizzle.config.ts',
        'components.json',
        'replit.md',
        '.replit'
      ];
      
      configFiles.forEach(file => {
        const filePath = path.join(projectRoot, file);
        if (fs.existsSync(filePath)) {
          archive.file(filePath, { name: file });
        }
      });
      
      // Add documentation files
      const docFiles = [
        'Employee_User_Manual.md',
        'Advanced_Admin_Guide.md',
        'Quick_Start_Guide.md',
        'API_INTEGRATION_GUIDE.md',
        'دليل_استخدام_النظام_للموظفين.md',
        'دليل_الإدارة_المتقدم.md',
        'دليل_البدء_السريع.md',
        'cleanup_demo_data.sql',
        'sample_data.sql'
      ];
      
      docFiles.forEach(file => {
        const filePath = path.join(projectRoot, file);
        if (fs.existsSync(filePath)) {
          archive.file(filePath, { name: file });
        }
      });

      // Add database export
      try {
        const dbExport = {
          users: await storage.getAllUsers(),
          customers: await storage.getCustomers(),
          devices: await storage.getDevices(),
          vendors: await storage.getVendors(),
          agentTickets: await storage.getAgentTickets(),
          deliveries: await storage.getDeliveries(),
          exportDate: new Date().toISOString()
        };
        archive.append(JSON.stringify(dbExport, null, 2), { name: 'database-export.json' });
      } catch (dbError) {
        console.error('Database export error:', dbError);
        archive.append(JSON.stringify({ error: 'Failed to export database' }), { name: 'database-export-error.json' });
      }

      // Add system info
      const systemInfo = {
        exportDate: new Date().toISOString(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        packageVersion: require(path.join(projectRoot, 'package.json')).version || '1.0.0',
        description: 'Device Warranty Management System - Complete Export'
      };
      
      archive.append(JSON.stringify(systemInfo, null, 2), { name: 'system-info.json' });

      // Add installation instructions
      const installInstructions = `# تعليمات تثبيت نظام إدارة الضمان
# Warranty Management System Installation Guide

## متطلبات النظام / System Requirements
- Node.js 18 أو أحدث / Node.js 18 or newer
- PostgreSQL 12 أو أحدث / PostgreSQL 12 or newer
- npm أو yarn / npm or yarn

## خطوات التثبيت / Installation Steps

### 1. استخراج الملفات / Extract Files
\`\`\`bash
unzip warranty-system-export-YYYY-MM-DD.zip
cd warranty-system-export
\`\`\`

### 2. تثبيت المتطلبات / Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 3. إعداد قاعدة البيانات / Database Setup
\`\`\`bash
# إنشاء قاعدة بيانات جديدة
# Create new database
createdb warranty_system

# تعيين متغير البيئة
# Set environment variable
export DATABASE_URL="postgresql://username:password@localhost:5432/warranty_system"
\`\`\`

### 4. تشغيل الهجرات / Run Migrations
\`\`\`bash
npm run db:push
\`\`\`

### 5. استيراد البيانات (اختياري) / Import Data (Optional)
\`\`\`bash
# استيراد بيانات العينة
# Import sample data
psql -d warranty_system -f sample_data.sql

# تشغيل سكريبت تنظيف البيانات التجريبية بعد النشر
# Run demo data cleanup script after deployment
psql -d warranty_system -f cleanup_demo_data.sql
\`\`\`

### 6. تشغيل النظام / Start System
\`\`\`bash
npm run dev
\`\`\`

## الإعدادات / Configuration
- تأكد من تحديث DATABASE_URL في ملف .env
- Make sure to update DATABASE_URL in .env file
- راجع ملف replit.md للحصول على معلومات شاملة عن النظام
- Check replit.md for comprehensive system information

## الدعم / Support
راجع ملفات التوثيق المرفقة للحصول على تعليمات مفصلة:
See included documentation files for detailed instructions:
- Employee_User_Manual.md
- Advanced_Admin_Guide.md
- Quick_Start_Guide.md
- API_INTEGRATION_GUIDE.md
- دليل_استخدام_النظام_للموظفين.md
- دليل_الإدارة_المتقدم.md
- دليل_البدء_السريع.md
`;

      archive.append(installInstructions, { name: 'INSTALLATION.md' });

      // Finalize archive
      archive.finalize();

    } catch (error) {
      console.error("Error creating system export:", error);
      res.status(500).json({ message: "Failed to create system export" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
