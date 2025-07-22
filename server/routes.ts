import express from "express";
import { storage } from "./storage";
import { z } from "zod";

const router = express.Router();

// Session type extension
declare module 'express-session' {
  interface SessionData {
    user?: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
    };
  }
}

// Authentication middleware
const isAuthenticated = (req: any, res: any, next: any) => {
  if (req.session.user) {
    return next();
  }
  return res.status(401).json({ message: "Authentication required" });
};

const isAdmin = (req: any, res: any, next: any) => {
  if (req.session.user && req.session.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ message: "Admin access required" });
};

// Async error handler
const asyncHandler = (fn: Function) => (req: any, res: any, next: any) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export async function registerRoutes(app: express.Application) {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      // Simple authentication for demo purposes
      // Check demo accounts first
      let mockUser = null;
      
      if (email === "admin@example.com" && password === "admin123") {
        mockUser = {
          id: "user-1",
          email: email,
          firstName: "Admin",
          lastName: "User",
          role: "admin"
        };
      } else if (email === "tech@example.com" && password === "tech123") {
        mockUser = {
          id: "user-2",
          email: email,
          firstName: "Tech",
          lastName: "User",
          role: "technician"
        };
      } else if (email === "support@example.com" && password === "support123") {
        mockUser = {
          id: "user-3",
          email: email,
          firstName: "Support",
          lastName: "User",
          role: "support"
        };
      } else {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      req.session.user = mockUser;
      res.json({ user: mockUser, message: "Login successful" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logout successful" });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (req.session.user) {
      res.json({ user: req.session.user });
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const devicesByStatus = await storage.getDevicesByStatus();
    const devices = await storage.getDevices();
    const customers = await storage.getCustomers();
    const vendors = await storage.getVendors();

    // Calculate key metrics
    const totalDevices = devices.length;
    const activeDevices = devices.filter(d => d.status !== "delivered_to_customer").length;
    const devicesWithVendor = devices.filter(d => d.status === "with_vendor").length;
    const readyForDelivery = devices.filter(d => d.status === "ready_for_delivery").length;

    res.json({
      totalDevices,
      activeDevices,
      devicesWithVendor,
      readyForDelivery,
      totalCustomers: customers.length,
      totalVendors: vendors.length,
      devicesByStatus,
    });
  }));

  // Customer routes
  app.get("/api/customers", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const search = req.query.search as string;
    const customers = await storage.getCustomers(search);
    res.json(customers);
  }));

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
      const { insertCustomerSchema } = await import("@shared/schema");
      const result = insertCustomerSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid customer data", 
          errors: result.error.errors 
        });
      }

      const customer = await storage.createCustomer(result.data);
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  app.put("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { insertCustomerSchema } = await import("@shared/schema");
      const result = insertCustomerSchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid customer data", 
          errors: result.error.errors 
        });
      }

      const customer = await storage.updateCustomer(id, result.data);
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      res.status(500).json({ message: "Failed to update customer" });
    }
  });

  app.delete("/api/customers/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteCustomer(id);
      
      if (!success) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      res.json({ message: "Customer deleted successfully" });
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Vendor routes
  app.get("/api/vendors", isAuthenticated, asyncHandler(async (req: any, res: any) => {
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

  // Brand routes
  app.get("/api/brands", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const search = req.query.search as string;
    const brands = await storage.getBrands(search);
    res.json(brands);
  }));

  app.post("/api/brands", isAuthenticated, async (req, res) => {
    try {
      const { insertBrandSchema } = await import("@shared/schema");
      const result = insertBrandSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          message: "Invalid brand data",
          errors: result.error.errors
        });
      }

      const brand = await storage.createBrand(result.data);
      res.status(201).json(brand);
    } catch (error) {
      console.error("Error creating brand:", error);
      res.status(500).json({ message: "Failed to create brand" });
    }
  });

  app.put("/api/brands/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid brand ID" });
      }

      const { insertBrandSchema } = await import("@shared/schema");
      const result = insertBrandSchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          message: "Invalid brand data",
          errors: result.error.errors
        });
      }

      const brand = await storage.updateBrand(id, result.data);
      res.json(brand);
    } catch (error) {
      console.error("Error updating brand:", error);
      res.status(500).json({ message: "Failed to update brand" });
    }
  });

  app.delete("/api/brands/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid brand ID" });
      }

      const success = await storage.deleteBrand(id);
      if (!success) {
        return res.status(404).json({ message: "Brand not found" });
      }

      res.json({ message: "Brand deleted successfully" });
    } catch (error) {
      console.error("Error deleting brand:", error);
      res.status(500).json({ message: "Failed to delete brand" });
    }
  });

  // Device routes
  app.get("/api/devices", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const search = req.query.search as string;
    const status = req.query.status as string;
    const userId = req.session.user?.id;
    const userRole = req.session.user?.role;
    
    const devices = await storage.getDevices(search, status, userId, userRole);
    res.json(devices);
  }));

  app.get("/api/devices/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.session.user?.id;
      const userRole = req.session.user?.role;
      
      const device = await storage.getDevice(id, userId, userRole);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }
      
      res.json(device);
    } catch (error) {
      console.error("Error fetching device:", error);
      res.status(500).json({ message: "Failed to fetch device" });
    }
  });

  app.post("/api/devices", isAuthenticated, async (req, res) => {
    try {
      const { insertDeviceSchema } = await import("@shared/schema");
      const result = insertDeviceSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid device data", 
          errors: result.error.errors 
        });
      }

      const device = await storage.createDevice(result.data);
      res.status(201).json(device);
    } catch (error) {
      console.error("Error creating device:", error);
      res.status(500).json({ message: "Failed to create device" });
    }
  });

  app.put("/api/devices/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { insertDeviceSchema } = await import("@shared/schema");
      const result = insertDeviceSchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid device data", 
          errors: result.error.errors 
        });
      }

      const device = await storage.updateDevice(id, result.data);
      res.json(device);
    } catch (error) {
      console.error("Error updating device:", error);
      res.status(500).json({ message: "Failed to update device" });
    }
  });

  app.put("/api/devices/:id/status", isAuthenticated, async (req, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      const { status, notes } = req.body;
      const changedBy = req.session.user?.id;

      if (!changedBy) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const statusUpdateSchema = z.object({
        status: z.string(),
        notes: z.string().optional(),
      });

      const result = statusUpdateSchema.safeParse({ status, notes });
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid status update data", 
          errors: result.error.errors 
        });
      }

      const device = await storage.updateDeviceStatus({
        deviceId,
        newStatus: status,
        changedBy,
        notes,
      });

      res.json(device);
    } catch (error) {
      console.error("Error updating device status:", error);
      res.status(500).json({ message: "Failed to update device status" });
    }
  });

  app.delete("/api/devices/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteDevice(id);
      
      if (!success) {
        return res.status(404).json({ message: "Device not found" });
      }
      
      res.json({ message: "Device deleted successfully" });
    } catch (error) {
      console.error("Error deleting device:", error);
      res.status(500).json({ message: "Failed to delete device" });
    }
  });

  // Status logs routes
  app.get("/api/devices/:deviceId/status-logs", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const deviceId = parseInt(req.params.deviceId);
    const statusLogs = await storage.getStatusLogs(deviceId);
    res.json(statusLogs);
  }));

  // Delivery routes
  app.get("/api/deliveries", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
    const deliveries = await storage.getDeliveries(deviceId);
    res.json(deliveries);
  }));

  app.get("/api/devices/:deviceId/deliveries", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    const deviceId = parseInt(req.params.deviceId);
    const deliveries = await storage.getDeliveries(deviceId);
    res.json(deliveries);
  }));

  app.post("/api/deliveries", isAuthenticated, async (req, res) => {
    try {
      const { insertDeliverySchema } = await import("@shared/schema");
      const result = insertDeliverySchema.safeParse({
        ...req.body,
        createdBy: req.session.user?.id,
      });

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid delivery data", 
          errors: result.error.errors 
        });
      }

      const delivery = await storage.createDelivery(result.data);
      
      // Update device status to delivered
      await storage.updateDeviceStatus({
        deviceId: result.data.deviceId,
        newStatus: "delivered_to_customer",
        changedBy: req.session.user?.id,
        notes: `Delivered to ${result.data.collectorName || 'customer'}`,
      });

      res.status(201).json(delivery);
    } catch (error) {
      console.error("Error creating delivery:", error);
      res.status(500).json({ message: "Failed to create delivery" });
    }
  });

  app.put("/api/deliveries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { insertDeliverySchema } = await import("@shared/schema");
      const result = insertDeliverySchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid delivery data", 
          errors: result.error.errors 
        });
      }

      const delivery = await storage.updateDelivery(id, result.data);
      res.json(delivery);
    } catch (error) {
      console.error("Error updating delivery:", error);
      res.status(500).json({ message: "Failed to update delivery" });
    }
  });

  app.delete("/api/deliveries/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteDelivery(id);
      
      if (!success) {
        return res.status(404).json({ message: "Delivery not found" });
      }
      
      res.json({ message: "Delivery deleted successfully" });
    } catch (error) {
      console.error("Error deleting delivery:", error);
      res.status(500).json({ message: "Failed to delete delivery" });
    }
  });

  // Notification routes
  app.get("/api/notifications/stats", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      const devices = await storage.getDevices();
      const tickets = await storage.getTickets();
      
      // Calculate delayed devices
      let delayedDevices = 0;
      const today = new Date();
      const tenDaysAgo = new Date(today);
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
      
      for (const device of devices) {
        if (device.status !== 'delivered_to_customer' && device.receivedDate && new Date(device.receivedDate) < tenDaysAgo) {
          delayedDevices++;
        }
      }
      
      // Calculate overdue tickets
      let overdueTickets = 0;
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      for (const ticket of tickets) {
        if (ticket.status !== 'closed' && new Date(ticket.createdAt) < sevenDaysAgo) {
          overdueTickets++;
        }
      }
      
      const stats = {
        totalSent: 156, // Mock data - would be from actual email tracking
        sentToday: 8,
        delayedDevices,
        overdueTickets,
        expiringWarranties: 3, // Mock data
      };
      
      res.json(stats);
    } catch (error) {
      console.error("Error getting notification stats:", error);
      res.status(500).json({ message: "Failed to get notification statistics" });
    }
  }));

  app.get("/api/notifications/settings", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      // Return default settings - in a real app, this would come from database
      const settings = {
        emailEnabled: true,
        adminEmail: 'admin@nsea.local',
        thresholds: {
          delayedDays: 10,
          warrantyExpiryDays: 30,
          overdueTicketDays: 7,
        },
        schedules: {
          dailyDigestTime: '09:00',
          weeklyDigestDay: 1,
          delayedDeviceCheck: '10:00',
        },
      };
      
      res.json(settings);
    } catch (error) {
      console.error("Error getting notification settings:", error);
      res.status(500).json({ message: "Failed to get notification settings" });
    }
  }));

  app.put("/api/notifications/settings", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      // Validate the settings
      const settingsSchema = z.object({
        emailEnabled: z.boolean(),
        adminEmail: z.string().email(),
        thresholds: z.object({
          delayedDays: z.number().min(1).max(30),
          warrantyExpiryDays: z.number().min(1).max(90),
          overdueTicketDays: z.number().min(1).max(30),
        }),
        schedules: z.object({
          dailyDigestTime: z.string(),
          weeklyDigestDay: z.number().min(0).max(6),
          delayedDeviceCheck: z.string(),
        }),
      });

      const result = settingsSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid settings data", 
          errors: result.error.errors 
        });
      }

      // In a real app, save settings to database
      // For now, just return success
      res.json({ message: "Settings saved successfully" });
    } catch (error) {
      console.error("Error saving notification settings:", error);
      res.status(500).json({ message: "Failed to save notification settings" });
    }
  }));

  app.post("/api/notifications/test-email", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const { emailNotificationService } = await import("./notifications/emailNotifications");
      
      const testEmail = req.body.email || 'admin@nsea.local';
      
      // Send test email using the existing email service
      const success = await emailNotificationService.sendNotification('system_alert', {
        message: 'This is a test email from the Device Warranty System.',
        timestamp: new Date().toISOString(),
      }, [testEmail]);
      
      if (success) {
        res.json({ message: "Test email sent successfully" });
      } else {
        res.status(500).json({ message: "Failed to send test email" });
      }
    } catch (error) {
      console.error("Error sending test email:", error);
      res.status(500).json({ message: "Failed to send test email" });
    }
  }));

  app.post("/api/notifications/check-delayed", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const { emailNotificationService } = await import("./notifications/emailNotifications");
      
      // Trigger delayed device check
      await emailNotificationService.checkDelayedDevices();
      
      res.json({ message: "Delayed device check completed" });
    } catch (error) {
      console.error("Error checking delayed devices:", error);
      res.status(500).json({ message: "Failed to check delayed devices" });
    }
  }));

  // Error handling middleware
  app.use((error: any, req: any, res: any, next: any) => {
    console.error("Unhandled error:", error);
    res.status(500).json({ 
      message: "Internal server error",
      error: process.env.NODE_ENV === "development" ? error.message : "Something went wrong"
    });
  });

  return app;
}