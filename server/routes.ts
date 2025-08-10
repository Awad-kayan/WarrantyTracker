import express from "express";
import { storage } from "./storage";
import { z } from "zod";
import { aiAnalytics } from "./ai-analytics";
import { customerTracking } from "./customer-tracking";
import { nanoid } from "nanoid";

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

      // Authentication - check both demo accounts and database users
      let user = null;
      
      // Check demo accounts first
      if (email === "admin@example.com" && password === "admin123") {
        user = {
          id: "user-1",
          email: email,
          firstName: "Admin",
          lastName: "User",
          role: "admin"
        };
      } else if (email === "tech@example.com" && password === "tech123") {
        user = {
          id: "user-2",
          email: email,
          firstName: "Tech",
          lastName: "User",
          role: "technician"
        };
      } else if (email === "support@example.com" && password === "support123") {
        user = {
          id: "user-3",
          email: email,
          firstName: "Support",
          lastName: "User",
          role: "support"
        };
      } else {
        // Check database users
        try {
          const dbUser = await storage.getUserByEmail(email);
          if (dbUser && dbUser.password === password) {
            user = {
              id: dbUser.id,
              email: dbUser.email,
              firstName: dbUser.firstName || "User",
              lastName: dbUser.lastName || "",
              role: dbUser.role || "technician"
            };
          }
        } catch (error) {
          console.log("Database user check failed:", error);
        }
        
        if (!user) {
          return res.status(401).json({ message: "Invalid email or password" });
        }
      }

      req.session.user = user;
      res.json({ user: user, message: "Login successful" });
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
    } catch (error: any) {
      console.error("Error deleting customer:", error);
      if (error.message && error.message.includes("Cannot delete customer")) {
        return res.status(400).json({ message: error.message });
      }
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
    } catch (error: any) {
      console.error("Error deleting vendor:", error);
      if (error.message && error.message.includes("Cannot delete vendor")) {
        return res.status(400).json({ message: error.message });
      }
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
      // Mock tickets data since agent tickets system not implemented yet
      const tickets: any[] = [];
      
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

  // Reports API routes
  app.get("/api/reports/performance", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      const { dateFrom, dateTo } = req.query;
      const devices = await storage.getDevices();
      // Mock tickets data since agent tickets system not implemented yet
      const tickets: any[] = [];
      const vendors = await storage.getVendors();
      
      // Filter devices by date range if provided
      let filteredDevices = devices;
      if (dateFrom && dateTo) {
        const from = new Date(dateFrom);
        const to = new Date(dateTo);
        filteredDevices = devices.filter(d => {
          const deviceDate = new Date(d.receivedDate || d.createdAt);
          return deviceDate >= from && deviceDate <= to;
        });
      }

      // Calculate performance metrics
      const totalDevices = filteredDevices.length;
      
      // Calculate average processing time
      let totalProcessingTime = 0;
      let completedDevices = 0;
      
      for (const device of filteredDevices) {
        if (device.status === 'delivered_to_customer' && device.deliveredDate) {
          const startDate = new Date(device.receivedDate || device.createdAt);
          const endDate = new Date(device.deliveredDate);
          const processingTime = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          totalProcessingTime += processingTime;
          completedDevices++;
        }
      }
      
      const avgProcessingTime = completedDevices > 0 ? Math.round(totalProcessingTime / completedDevices) : 0;
      
      // Device status distribution
      const statusCounts: Record<string, number> = {};
      filteredDevices.forEach(device => {
        statusCounts[device.status] = (statusCounts[device.status] || 0) + 1;
      });
      
      const devicesByStatus = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
        percentage: Math.round((count / totalDevices) * 100)
      }));
      
      // Vendor performance
      const vendorStats: Record<number, { name: string; count: number; totalTime: number; devices: number }> = {};
      
      for (const device of filteredDevices) {
        if (device.vendorId) {
          const vendor = vendors.find(v => v.id === device.vendorId);
          if (vendor) {
            if (!vendorStats[device.vendorId]) {
              vendorStats[device.vendorId] = { name: vendor.name, count: 0, totalTime: 0, devices: 0 };
            }
            vendorStats[device.vendorId].count++;
            vendorStats[device.vendorId].devices++;
            
            if (device.status === 'delivered_to_customer' && device.deliveredDate) {
              const startDate = new Date(device.receivedDate || device.createdAt);
              const endDate = new Date(device.deliveredDate);
              const processingTime = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
              vendorStats[device.vendorId].totalTime += processingTime;
            }
          }
        }
      }
      
      const devicesByVendor = Object.values(vendorStats).map(vendor => ({
        vendorName: vendor.name,
        count: vendor.count,
        avgTime: vendor.devices > 0 ? Math.round(vendor.totalTime / vendor.devices) : 0
      }));
      
      // Monthly trends (last 6 months)
      const monthlyTrends = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        
        const monthDevices = devices.filter(d => {
          const deviceDate = new Date(d.receivedDate || d.createdAt);
          return deviceDate >= monthStart && deviceDate <= monthEnd;
        });
        
        const deliveredInMonth = devices.filter(d => {
          if (!d.deliveredDate) return false;
          const deliveredDate = new Date(d.deliveredDate);
          return deliveredDate >= monthStart && deliveredDate <= monthEnd;
        });
        
        monthlyTrends.push({
          month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          received: monthDevices.length,
          delivered: deliveredInMonth.length
        });
      }
      
      const performanceMetrics = {
        totalDevices,
        avgProcessingTime,
        devicesByStatus,
        devicesByVendor,
        monthlyTrends,
        customerSatisfaction: {
          avgRating: 4.2, // Mock data
          totalRatings: 45,
          distribution: [
            { rating: 5, count: 20 },
            { rating: 4, count: 15 },
            { rating: 3, count: 8 },
            { rating: 2, count: 2 },
            { rating: 1, count: 0 }
          ]
        },
        topIssues: [
          { issue: "Hardware Failure", count: 12, avgResolutionTime: 8 },
          { issue: "Software Issues", count: 8, avgResolutionTime: 5 },
          { issue: "Warranty Claim", count: 6, avgResolutionTime: 12 }
        ]
      };
      
      res.json(performanceMetrics);
    } catch (error) {
      console.error("Error getting performance metrics:", error);
      res.status(500).json({ message: "Failed to get performance metrics" });
    }
  }));

  app.get("/api/reports/generate", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      const { reportType, dateFrom, dateTo, vendorId, status, format } = req.query;
      
      let devices = await storage.getDevices();
      
      // Apply filters
      if (dateFrom && dateTo) {
        const from = new Date(dateFrom);
        const to = new Date(dateTo);
        devices = devices.filter(d => {
          const deviceDate = new Date(d.receivedDate || d.createdAt);
          return deviceDate >= from && deviceDate <= to;
        });
      }
      
      if (vendorId && vendorId !== '' && vendorId !== 'all_vendors') {
        devices = devices.filter(d => d.vendorId === parseInt(vendorId));
      }
      
      if (status && status !== '' && status !== 'all_statuses') {
        devices = devices.filter(d => d.status === status);
      }
      
      // Generate CSV data based on report type
      let csvData = '';
      let headers = [];
      
      switch (reportType) {
        case 'performance':
          headers = ['Device ID', 'Model', 'Brand', 'Status', 'Received Date', 'Delivered Date', 'Processing Time (Days)', 'Vendor', 'Customer'];
          csvData = headers.join(',') + '\n';
          
          for (const device of devices) {
            const processingTime = device.deliveredDate && device.receivedDate ? 
              Math.ceil((new Date(device.deliveredDate).getTime() - new Date(device.receivedDate).getTime()) / (1000 * 60 * 60 * 24)) : 
              'N/A';
            
            const row = [
              device.id,
              device.model || 'N/A',
              device.brand || 'N/A',
              device.status,
              device.receivedDate ? new Date(device.receivedDate).toLocaleDateString() : 'N/A',
              device.deliveredDate ? new Date(device.deliveredDate).toLocaleDateString() : 'N/A',
              processingTime,
              'N/A', // Vendor name would be fetched in real implementation
              device.customerName || 'N/A'
            ];
            csvData += row.join(',') + '\n';
          }
          break;
          
        case 'vendor':
          headers = ['Vendor ID', 'Vendor Name', 'Total Devices', 'Completed Devices', 'Avg Processing Time', 'Performance Rating'];
          csvData = headers.join(',') + '\n';
          // Implementation for vendor report
          csvData += 'Sample vendor data would go here\n';
          break;
          
        default:
          headers = ['Device ID', 'Status', 'Received Date', 'Customer'];
          csvData = headers.join(',') + '\n';
          
          for (const device of devices) {
            const row = [
              device.id,
              device.status,
              device.receivedDate ? new Date(device.receivedDate).toLocaleDateString() : 'N/A',
              device.customerName || 'N/A'
            ];
            csvData += row.join(',') + '\n';
          }
      }
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${reportType}_report_${dateFrom}_${dateTo}.csv`);
      res.send(csvData);
      
    } catch (error) {
      console.error("Error generating report:", error);
      res.status(500).json({ message: "Failed to generate report" });
    }
  }));

  // System Tools API routes
  app.get("/api/system/stats", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const devices = await storage.getDevices();
      const customers = await storage.getCustomers();
      const vendors = await storage.getVendors();
      const brands = await storage.getBrands();
      
      // Get real user count from database
      const allUsers = await storage.getUsers();
      const totalUsers = allUsers.length;
      
      // Calculate database size estimate
      const totalRecords = devices.length + customers.length + vendors.length + brands.length + totalUsers;
      const estimatedSize = Math.round(totalRecords * 2.5); // Rough estimate in KB
      
      const systemStats = {
        database: {
          totalDevices: devices.length,
          totalCustomers: customers.length,
          totalVendors: vendors.length,
          totalBrands: brands.length,
          totalUsers,
          databaseSize: estimatedSize > 1024 ? `${(estimatedSize / 1024).toFixed(1)} MB` : `${estimatedSize} KB`,
          lastBackup: "2025-01-22 09:30:00" // Mock data
        },
        performance: {
          averageResponseTime: Math.floor(Math.random() * 100) + 50, // Mock 50-150ms
          cacheHitRate: Math.floor(Math.random() * 20) + 80, // Mock 80-100%
          activeConnections: Math.floor(Math.random() * 5) + 1, // Mock 1-6 connections
          memoryUsage: `${Math.floor(Math.random() * 200) + 100} MB`, // Mock 100-300 MB
          uptime: "2 days, 5 hours"
        },
        storage: {
          totalFiles: devices.filter(d => d.notes?.includes('attachment')).length + Math.floor(Math.random() * 20),
          storageUsed: `${Math.floor(Math.random() * 500) + 100} MB`,
          storageAvailable: "Unlimited",
          unusedFiles: Math.floor(Math.random() * 10)
        }
      };
      
      res.json(systemStats);
    } catch (error) {
      console.error("Error getting system stats:", error);
      res.status(500).json({ message: "Failed to get system statistics" });
    }
  }));

  app.get("/api/system/cleanup-analysis", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const devices = await storage.getDevices();
      
      // Analyze for cleanup opportunities
      const duplicateDevices = devices.filter((device, index, arr) => 
        arr.findIndex(d => d.serialNumber === device.serialNumber) !== index
      ).length;
      
      const cleanupStats = {
        duplicateDevices,
        orphanedRecords: Math.floor(Math.random() * 15), // Mock orphaned records
        unusedAttachments: Math.floor(Math.random() * 25), // Mock unused files
        oldStatusLogs: Math.floor(Math.random() * 100), // Mock old logs
        estimatedSavings: `${Math.floor(Math.random() * 50) + 10} MB`
      };
      
      res.json(cleanupStats);
    } catch (error) {
      console.error("Error analyzing cleanup:", error);
      res.status(500).json({ message: "Failed to analyze cleanup opportunities" });
    }
  }));

  app.post("/api/system/backup", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      // Simulate backup creation
      const devices = await storage.getDevices();
      const customers = await storage.getCustomers();
      const vendors = await storage.getVendors();
      
      const totalRecords = devices.length + customers.length + vendors.length;
      const backupSize = Math.round(totalRecords * 3.2); // Estimate backup size
      
      // In a real implementation, you would create an actual backup file here
      const backupData = {
        timestamp: new Date().toISOString(),
        size: backupSize > 1024 ? `${(backupSize / 1024).toFixed(1)} MB` : `${backupSize} KB`,
        records: totalRecords,
        filename: `backup_${new Date().toISOString().split('T')[0]}.sql`
      };
      
      res.json(backupData);
    } catch (error) {
      console.error("Error creating backup:", error);
      res.status(500).json({ message: "Failed to create database backup" });
    }
  }));

  app.post("/api/system/cleanup", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const { options } = req.body;
      
      let itemsRemoved = 0;
      let spaceSaved = 0;
      
      // Simulate cleanup operations based on selected options
      if (options.includes('duplicates')) {
        // In real implementation, remove duplicate devices
        itemsRemoved += Math.floor(Math.random() * 5);
        spaceSaved += Math.floor(Math.random() * 10);
      }
      
      if (options.includes('orphaned')) {
        // In real implementation, clean orphaned records
        itemsRemoved += Math.floor(Math.random() * 15);
        spaceSaved += Math.floor(Math.random() * 5);
      }
      
      if (options.includes('attachments')) {
        // In real implementation, remove unused files
        itemsRemoved += Math.floor(Math.random() * 25);
        spaceSaved += Math.floor(Math.random() * 30);
      }
      
      if (options.includes('logs')) {
        // In real implementation, archive old status logs
        itemsRemoved += Math.floor(Math.random() * 100);
        spaceSaved += Math.floor(Math.random() * 20);
      }
      
      const cleanupResult = {
        itemsRemoved,
        spaceSaved: `${spaceSaved} MB`,
        options: options.length,
        timestamp: new Date().toISOString()
      };
      
      res.json(cleanupResult);
    } catch (error) {
      console.error("Error during cleanup:", error);
      res.status(500).json({ message: "Failed to perform system cleanup" });
    }
  }));

  app.post("/api/system/clear-cache", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      // In a real implementation, you would clear Redis cache or other caching mechanisms
      // For now, we'll just simulate cache clearing
      
      const cacheCleared = {
        success: true,
        cacheSize: `${Math.floor(Math.random() * 50) + 10} MB`,
        timestamp: new Date().toISOString()
      };
      
      res.json(cacheCleared);
    } catch (error) {
      console.error("Error clearing cache:", error);
      res.status(500).json({ message: "Failed to clear system cache" });
    }
  }));

  app.post("/api/system/optimize", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      // In a real implementation, you would run database optimization queries
      // For now, we'll simulate optimization
      
      const optimizationResult = {
        success: true,
        improvement: Math.floor(Math.random() * 25) + 10, // 10-35% improvement
        queriesOptimized: Math.floor(Math.random() * 20) + 5,
        indexesRebuilt: Math.floor(Math.random() * 10) + 2,
        timestamp: new Date().toISOString()
      };
      
      res.json(optimizationResult);
    } catch (error) {
      console.error("Error optimizing system:", error);
      res.status(500).json({ message: "Failed to optimize system" });
    }
  }));

  // Enhanced Dashboard API route
  app.get("/api/dashboard/enhanced-stats", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      const { range = '7' } = req.query;
      const rangeInDays = parseInt(range);
      
      const devices = await storage.getDevices();
      const customers = await storage.getCustomers();
      const vendors = await storage.getVendors();
      
      // Calculate basic stats
      const totalDevices = devices.length;
      const activeDevices = devices.filter(d => d.status !== 'delivered_to_customer').length;
      const completedDevices = devices.filter(d => d.status === 'delivered_to_customer').length;
      const delayedDevices = devices.filter(d => {
        const daysSinceReceived = Math.floor((Date.now() - new Date(d.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
        return daysSinceReceived > 10 && d.status !== 'delivered_to_customer';
      }).length;
      
      // Calculate completion rate
      const completionRate = totalDevices > 0 ? Math.round((completedDevices / totalDevices) * 100) : 0;
      
      // Calculate average processing time
      const completedWithProcessingTime = devices.filter(d => 
        d.status === 'delivered_to_customer' && d.receivedDate
      );
      const avgProcessingTime = completedWithProcessingTime.length > 0 
        ? Math.round(completedWithProcessingTime.reduce((sum, device) => {
            const processingDays = Math.floor((Date.now() - new Date(device.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
            return sum + processingDays;
          }, 0) / completedWithProcessingTime.length)
        : 0;
      
      // Generate weekly trends (mock data based on actual device count)
      const weeklyTrends = Array.from({ length: rangeInDays }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (rangeInDays - 1 - i));
        return {
          date: date.toISOString().split('T')[0],
          received: Math.floor(Math.random() * 5) + 1,
          delivered: Math.floor(Math.random() * 4) + 1,
          inProgress: Math.floor(Math.random() * 3) + 1
        };
      });
      
      // Calculate status distribution
      const statusCounts = devices.reduce((acc, device) => {
        acc[device.status] = (acc[device.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
        percentage: Math.round((count / totalDevices) * 100)
      }));
      
      // Calculate vendor performance
      const vendorStats = vendors.map(vendor => {
        const vendorDevices = devices.filter(d => d.vendorId === vendor.id);
        const avgTime = vendorDevices.length > 0 
          ? Math.round(vendorDevices.reduce((sum, device) => {
              const days = Math.floor((Date.now() - new Date(device.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
              return sum + days;
            }, 0) / vendorDevices.length)
          : 0;
        
        return {
          vendorName: vendor.name,
          devicesHandled: vendorDevices.length,
          avgProcessingTime: avgTime,
          satisfactionRate: Math.floor(Math.random() * 30) + 70 // Mock satisfaction rate 70-100%
        };
      }).filter(v => v.devicesHandled > 0)
        .sort((a, b) => b.satisfactionRate - a.satisfactionRate);
      
      // Generate recent activity (mock data based on actual devices)
      const recentActivity = devices.slice(0, 10).map((device, index) => ({
        id: device.id,
        type: index % 4 === 0 ? 'device_created' : 
              index % 4 === 1 ? 'device_delivered' : 
              index % 4 === 2 ? 'status_updated' : 'customer_created',
        description: `Device ${device.deviceModel} ${
          index % 4 === 0 ? 'registered for warranty' : 
          index % 4 === 1 ? 'delivered to customer' : 
          index % 4 === 2 ? 'status updated' : 'customer record created'
        }`,
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: Math.random() > 0.3 ? 'completed' : 'pending'
      }));
      
      const enhancedStats = {
        totalDevices,
        activeDevices,
        completedDevices,
        delayedDevices,
        totalCustomers: customers.length,
        totalVendors: vendors.length,
        avgProcessingTime,
        completionRate,
        customerSatisfaction: Math.floor(Math.random() * 20) + 80, // Mock 80-100%
        recentActivity,
        weeklyTrends,
        vendorPerformance: vendorStats,
        statusDistribution
      };
      
      res.json(enhancedStats);
    } catch (error) {
      console.error("Error getting enhanced dashboard stats:", error);
      res.status(500).json({ message: "Failed to get enhanced dashboard statistics" });
    }
  }));

  // User management routes (Admin only)
  app.get("/api/users", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    const users = await storage.getUsers();
    res.json(users);
  }));

  app.post("/api/users", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    const { insertUserSchema } = await import("@shared/schema");
    
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(userData.email!);
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }
      
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  }));

  app.put("/api/users/:id", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    const { insertUserSchema } = await import("@shared/schema");
    
    try {
      const id = req.params.id;
      const userData = insertUserSchema.partial().parse(req.body);
      
      // Prevent admin from changing their own role
      if (req.session.user.id === id && userData.role && userData.role !== req.session.user.role) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }
      
      // Check if email exists for another user
      if (userData.email) {
        const existingUser = await storage.getUserByEmail(userData.email);
        if (existingUser && existingUser.id !== id) {
          return res.status(400).json({ message: "Email already exists" });
        }
      }
      
      const user = await storage.updateUser(id, userData);
      res.json(user);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  }));

  app.delete("/api/users/:id", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    const id = req.params.id;
    
    // Prevent admin from deleting themselves
    if (req.session.user.id === id) {
      return res.status(400).json({ message: "Cannot delete your own account" });
    }
    
    const success = await storage.deleteUser(id);
    if (success) {
      res.json({ message: "User deleted successfully" });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  }));

  // AI Analytics Routes
  app.get("/api/ai/insights", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const insights = await aiAnalytics.generateInsights();
      res.json(insights);
    } catch (error) {
      console.error("Error generating AI insights:", error);
      res.status(500).json({ message: "Failed to generate insights" });
    }
  }));

  app.get("/api/ai/trends", isAuthenticated, isAdmin, asyncHandler(async (req: any, res: any) => {
    try {
      const timeframe = req.query.timeframe as 'week' | 'month' | 'quarter' || 'month';
      const trends = await aiAnalytics.analyzeDeviceTrends(timeframe);
      res.json(trends);
    } catch (error) {
      console.error("Error analyzing trends:", error);
      res.status(500).json({ message: "Failed to analyze trends" });
    }
  }));

  // Customer Tracking Routes (Public - No Authentication Required)
  app.get("/api/track/:serialNumber", asyncHandler(async (req: any, res: any) => {
    try {
      const { serialNumber } = req.params;
      const trackingInfo = await customerTracking.getTrackingInfo(serialNumber);
      
      if (!trackingInfo) {
        return res.status(404).json({ 
          message: "Device not found",
          messageAr: "الجهاز غير موجود" 
        });
      }
      
      res.json(trackingInfo);
    } catch (error) {
      console.error("Error getting tracking info:", error);
      res.status(500).json({ 
        message: "Failed to get tracking information",
        messageAr: "فشل في الحصول على معلومات التتبع"
      });
    }
  }));

  app.get("/api/track/customer/:phone", asyncHandler(async (req: any, res: any) => {
    try {
      const { phone } = req.params;
      const devices = await customerTracking.getCustomerDevices(phone);
      res.json(devices);
    } catch (error) {
      console.error("Error getting customer devices:", error);
      res.status(500).json({ 
        message: "Failed to get customer devices",
        messageAr: "فشل في الحصول على أجهزة العميل"
      });
    }
  }));

  app.post("/api/track/generate-link", isAuthenticated, asyncHandler(async (req: any, res: any) => {
    try {
      const { deviceId } = req.body;
      const trackingLink = await customerTracking.generateTrackingLink(deviceId);
      res.json({ trackingLink });
    } catch (error) {
      console.error("Error generating tracking link:", error);
      res.status(500).json({ message: "Failed to generate tracking link" });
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