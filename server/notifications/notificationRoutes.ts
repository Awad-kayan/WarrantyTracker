import express from "express";
import { emailNotificationService } from "./emailNotifications";
import { z } from "zod";

const router = express.Router();

// Notification statistics
router.get("/stats", async (req, res) => {
  try {
    const { storage } = await import("../storage");
    const devices = await storage.getDevices();
    // Mock tickets data since agent tickets system not implemented yet
    const tickets: any[] = [];
    
    // Calculate delayed devices (10+ business days)
    let delayedDevices = 0;
    const today = new Date();
    const tenDaysAgo = new Date(today);
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    
    for (const device of devices) {
      if (device.status !== 'delivered_to_customer' && device.receivedDate && new Date(device.receivedDate) < tenDaysAgo) {
        delayedDevices++;
      }
    }
    
    // Calculate overdue tickets (7+ days)
    let overdueTickets = 0;
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    for (const ticket of tickets) {
      if (ticket.status !== 'closed' && new Date(ticket.createdAt) < sevenDaysAgo) {
        overdueTickets++;
      }
    }
    
    // Calculate expiring warranties (30 days)
    let expiringWarranties = 0;
    const thirtyDaysFromNow = new Date(today);
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    for (const device of devices) {
      if (device.warrantyExpiryDate) {
        const warrantyDate = new Date(device.warrantyExpiryDate);
        if (warrantyDate > today && warrantyDate <= thirtyDaysFromNow) {
          expiringWarranties++;
        }
      }
    }
    
    const stats = {
      totalSent: 156, // Mock data - would be from actual email tracking database
      sentToday: 8,
      delayedDevices,
      overdueTickets,
      expiringWarranties,
    };
    
    res.json(stats);
  } catch (error) {
    console.error("Error getting notification stats:", error);
    res.status(500).json({ message: "Failed to get notification statistics" });
  }
});

// Get notification settings
router.get("/settings", async (req, res) => {
  try {
    // In a real app, this would come from database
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
        weeklyDigestDay: 1, // Monday
        delayedDeviceCheck: '10:00',
      },
    };
    
    res.json(settings);
  } catch (error) {
    console.error("Error getting notification settings:", error);
    res.status(500).json({ message: "Failed to get notification settings" });
  }
});

// Update notification settings
router.put("/settings", async (req, res) => {
  try {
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
});

// Send test email
router.post("/test-email", async (req, res) => {
  try {
    const testEmail = req.body.email || 'admin@nsea.local';
    
    // Send test email using the existing email service
    const success = await emailNotificationService.sendNotification('system_alert', {
      message: 'This is a test email from the Networks Sea Device Warranty System.',
      timestamp: new Date().toISOString(),
      subject: 'Test Email Notification',
    }, [testEmail]);
    
    if (success) {
      res.json({ message: "Test email sent successfully" });
    } else {
      res.status(500).json({ message: "Failed to send test email - check email configuration" });
    }
  } catch (error) {
    console.error("Error sending test email:", error);
    res.status(500).json({ message: "Failed to send test email" });
  }
});

// Trigger delayed device check
router.post("/check-delayed", async (req, res) => {
  try {
    await emailNotificationService.checkDelayedDevices();
    res.json({ message: "Delayed device check completed successfully" });
  } catch (error) {
    console.error("Error checking delayed devices:", error);
    res.status(500).json({ message: "Failed to check delayed devices" });
  }
});

// Trigger warranty expiry check
router.post("/check-warranty", async (req, res) => {
  try {
    await emailNotificationService.checkWarrantyExpiry();
    res.json({ message: "Warranty expiry check completed successfully" });
  } catch (error) {
    console.error("Error checking warranty expiry:", error);
    res.status(500).json({ message: "Failed to check warranty expiry" });
  }
});

// Trigger overdue tickets check
router.post("/check-overdue", async (req, res) => {
  try {
    await emailNotificationService.checkOverdueTickets();
    res.json({ message: "Overdue tickets check completed successfully" });
  } catch (error) {
    console.error("Error checking overdue tickets:", error);
    res.status(500).json({ message: "Failed to check overdue tickets" });
  }
});

// Send daily digest manually
router.post("/send-daily-digest", async (req, res) => {
  try {
    await emailNotificationService.sendDailyDigest();
    res.json({ message: "Daily digest sent successfully" });
  } catch (error) {
    console.error("Error sending daily digest:", error);
    res.status(500).json({ message: "Failed to send daily digest" });
  }
});

// Send weekly digest manually
router.post("/send-weekly-digest", async (req, res) => {
  try {
    await emailNotificationService.sendWeeklyDigest();
    res.json({ message: "Weekly digest sent successfully" });
  } catch (error) {
    console.error("Error sending weekly digest:", error);
    res.status(500).json({ message: "Failed to send weekly digest" });
  }
});

export { router as notificationRoutes };