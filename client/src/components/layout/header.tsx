import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Bell, HelpCircle } from "lucide-react";
import { useState, useEffect } from "react";
import DeviceModal from "@/components/modals/device-modal";
import { UserGuideModal } from "@/components/documentation/UserGuideModal";

const pageTitle = {
  "/": "Dashboard",
  "/devices": "Devices",
  "/customers": "Customers",
  "/tickets": "Agent Tickets",
  "/deliveries": "Deliveries",
  "/reports": "Reports",
  "/settings": "Settings",
  "/api-keys": "API Keys",
  "/branding": "Branding",
  "/users": "Users",
  "/vendors": "Vendors",
  "/notifications": "Notifications",
  "/email-notifications": "Email Notifications",
  "/activity": "Activity",
  "/analytics": "Analytics",
  "/multi-tenant": "Multi-Tenant",
  "/custom-reports": "Custom Reports",
  "/database-monitoring": "Database Monitoring",
  "/enterprise/analytics": "Analytics",
  "/enterprise/multi-tenant": "Multi-Tenant",
  "/enterprise/custom-reports": "Custom Reports",
  "/enterprise/database": "Database Monitoring",
  "/ai-management": "AI Management",
  "/user-management": "User Management",
  "/audit-logs": "Audit Logs",
  "/data-cleanup": "Data Cleanup",
  "/reports/custom": "Custom Reports",
  "/archived-devices": "Archived Devices",
  "/internal-notes": "Internal Notes",
  "/replacement-devices": "Replacement Devices",
  "/backup": "Data Backup",
  "/products": "Products",
  "/quotations": "Quotations",
  "/orders": "Orders",
  "/invoices": "Invoices",
};

const pageDescription = {
  "/": "Welcome back, manage your device warranty operations",
  "/devices": "Manage and track all warranty devices",
  "/customers": "Customer information and contact details",
  "/tickets": "Agent tickets and external communications",
  "/deliveries": "Delivery tracking and confirmations",
  "/reports": "Analytics and export functionality",
  "/settings": "System configuration and user management",
  "/api-keys": "Manage API keys for external system integration",
  "/branding": "Customize system branding, colors, and themes",
  "/users": "User management and role assignments",
  "/vendors": "Vendor information and partnerships",
  "/notifications": "System notifications and alerts",
  "/email-notifications": "Email notification settings and templates",
  "/activity": "Complete system activity history and logs",
  "/analytics": "AI-powered insights and forecasting for your warranty management system",
  "/multi-tenant": "Multi-tenant architecture with isolated data management",
  "/custom-reports": "Advanced reporting system with flexible field selection",
  "/database-monitoring": "Database performance metrics and health monitoring",
  "/enterprise/analytics": "AI-powered insights and forecasting for your warranty management system",
  "/enterprise/multi-tenant": "Multi-tenant architecture with isolated data management",
  "/enterprise/custom-reports": "Advanced reporting system with flexible field selection",
  "/enterprise/database": "Database performance metrics and health monitoring",
  "/ai-management": "AI-powered predictive maintenance and intelligent insights",
  "/user-management": "User accounts, roles, and permissions management",
  "/audit-logs": "Complete system audit trail and activity monitoring",
  "/data-cleanup": "System data cleanup and maintenance tools",
  "/reports/custom": "Create and manage custom reports with flexible filters",
  "/archived-devices": "View and manage archived device records",
  "/internal-notes": "Internal team communication and device notes",
  "/replacement-devices": "Track and manage replacement device inventory",
  "/backup": "System backup and restore functionality",
  "/products": "Manage networking hardware products and inventory",
  "/quotations": "Create and manage customer quotations",
  "/orders": "Track and manage customer orders",
  "/invoices": "Generate and manage customer invoices",
};

export default function Header() {
  const [location] = useLocation();
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isUserGuideOpen, setIsUserGuideOpen] = useState(false);

  // Get system settings for website title
  const { data: systemSettings } = useQuery({
    queryKey: ["/api/admin/system-settings"],
  });

  // Handle dynamic routes
  const getDynamicTitle = (path: string): string => {
    if (path.startsWith('/customers/') && path !== '/customers') {
      return "Customer Details";
    }
    if (path.startsWith('/devices/') && path !== '/devices' && !path.includes('/edit')) {
      return "Device Details";
    }
    if (path.startsWith('/devices/') && path.includes('/edit')) {
      return "Edit Device";
    }
    return pageTitle[path as keyof typeof pageTitle] || "Page Not Found";
  };

  const getDynamicDescription = (path: string): string => {
    if (path.startsWith('/customers/') && path !== '/customers') {
      return "View customer information and device history";
    }
    if (path.startsWith('/devices/') && path !== '/devices' && !path.includes('/edit')) {
      return "View device details and manage warranty status";
    }
    if (path.startsWith('/devices/') && path.includes('/edit')) {
      return "Edit device information and settings";
    }
    return pageDescription[path as keyof typeof pageDescription] || "";
  };

  const title = getDynamicTitle(location);
  const description = getDynamicDescription(location);

  // Update document title based on system settings
  useEffect(() => {
    const websiteTitle = systemSettings?.websiteTitle || "Nsea Warranty System";
    const pageTitle = title;
    document.title = `${pageTitle} - ${websiteTitle}`;
  }, [title, systemSettings?.websiteTitle]);

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-12 h-8 bg-white rounded-lg flex items-center justify-center mr-4 p-2 shadow-md border lg:w-16 lg:h-10 md:w-14 md:h-9 hover:shadow-lg transition-shadow">
              <img 
                src="/nsea-logo.png" 
                alt="Networks Sea - Nsea Warranty System" 
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
              <p className="text-gray-500 text-sm">{description}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => setIsDeviceModalOpen(true)}
              className="bg-primary hover:bg-primary-hover text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Device
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsUserGuideOpen(true)}
              className="text-gray-500 hover:text-gray-700"
              title="User Guide | دليل المستخدم"
            >
              <HelpCircle className="w-5 h-5" />
            </Button>
            <div className="relative">
              <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                <Bell className="w-5 h-5" />
              </Button>
              <Badge className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-xs flex items-center justify-center rounded-full">
                3
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <DeviceModal
        open={isDeviceModalOpen}
        onOpenChange={setIsDeviceModalOpen}
      />
      
      <UserGuideModal
        isOpen={isUserGuideOpen}
        onClose={() => setIsUserGuideOpen(false)}
        language="ar"
      />
    </>
  );
}
