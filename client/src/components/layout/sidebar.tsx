import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  LayoutDashboard, 
  Laptop, 
  Users, 
  Ticket, 
  Truck, 
  BarChart3, 
  Settings,
  Network,
  LogOut,
  Building2,
  Bell,
  Key,
  Palette,
  TrendingUp,
  Database,
  FileText,
  Globe,
  Brain,
  Package,
  Calculator,
  ShoppingCart,
  Receipt
} from "lucide-react";
import { NotificationBadge } from "@/components/notifications-panel";
// Logo will be served from public folder

const getNavigationItems = (userRole: string) => {
  const baseItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
  ];
  
  const adminItems = [
    { path: "/devices", label: "All Devices", icon: Laptop },
    { path: "/customers", label: "Customers", icon: Users },
    { path: "/vendors", label: "Vendors", icon: Building2 },
    { path: "/products", label: "Products", icon: Package },
    { path: "/quotations", label: "Quotations", icon: Calculator },
    { path: "/orders", label: "Orders", icon: ShoppingCart },
    { path: "/invoices", label: "Invoices", icon: Receipt },
    { path: "/tickets", label: "Agent Tickets", icon: Ticket },
    { path: "/deliveries", label: "Deliveries", icon: Truck },
    { path: "/notifications", label: "Notifications", icon: Bell, hasBadge: true },
    { path: "/ai-management", label: "AI Management", icon: Brain },
    { path: "/reports", label: "Reports", icon: BarChart3 },
    { path: "/settings", label: "Settings", icon: Settings },
  ];
  
  const technicianItems = [
    { path: "/devices/assigned", label: "My Devices", icon: Laptop },
    { path: "/devices", label: "All Devices", icon: Laptop },
    { path: "/customers", label: "Customers", icon: Users },
    { path: "/products", label: "Products", icon: Package },
    { path: "/quotations", label: "Quotations", icon: Calculator },
    { path: "/orders", label: "Orders", icon: ShoppingCart },
    { path: "/invoices", label: "Invoices", icon: Receipt },
    { path: "/tickets", label: "Agent Tickets", icon: Ticket },
    { path: "/deliveries", label: "Deliveries", icon: Truck },
    { path: "/notifications", label: "Notifications", icon: Bell, hasBadge: true },
  ];
  
  const supportItems = [
    { path: "/devices", label: "Devices", icon: Laptop },
    { path: "/customers", label: "Customers", icon: Users },
    { path: "/tickets", label: "Agent Tickets", icon: Ticket },
    { path: "/deliveries", label: "Deliveries", icon: Truck },
    { path: "/notifications", label: "Notifications", icon: Bell, hasBadge: true },
  ];
  
  switch (userRole) {
    case 'admin':
      return [...baseItems, ...adminItems];
    case 'technician':
      return [...baseItems, ...technicianItems];
    case 'support':
      return [...baseItems, ...supportItems];
    default:
      return baseItems;
  }
};

const adminOnlyItems = [
  { path: "/users", label: "Users", icon: Users },
  { path: "/api-keys", label: "API Keys", icon: Key },
  { path: "/branding", label: "Branding", icon: Palette },
];

const enterpriseItems = [
  { path: "/enterprise/analytics", label: "Analytics", icon: TrendingUp },
  { path: "/enterprise/multi-tenant", label: "Multi-Tenant", icon: Globe },
  { path: "/enterprise/custom-reports", label: "Custom Reports", icon: FileText },
  { path: "/enterprise/database", label: "Database", icon: Database },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const navigationItems = getNavigationItems(user?.role || 'support');

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      window.location.href = "/login";
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Logout failed",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="sidebar-dark w-64 min-h-screen flex flex-col lg:w-64 md:w-56 sm:w-48">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-3 p-1.5 shadow-sm">
            <img 
              src="/logo.png" 
              alt="Company Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-white font-semibold text-sm">Networks Sea</h1>
            <p className="text-gray-300 text-xs">Warranty System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6">
        <ul className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <li key={item.path}>
                <Link href={item.path}>
                  <div
                    className={cn(
                      "sidebar-nav-item flex items-center justify-between",
                      isActive && "active"
                    )}
                  >
                    <div className="flex items-center">
                      <Icon className="w-4 h-4 mr-3" />
                      {item.label}
                    </div>
                    {item.hasBadge && (
                      <div className="ml-2">
                        <NotificationBadge />
                      </div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
          
          {/* Admin-only items */}
          {user?.role === "admin" && (
            <>
              <li className="pt-4">
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase">
                  Admin
                </div>
              </li>
              {adminOnlyItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                
                return (
                  <li key={item.path}>
                    <Link href={item.path}>
                      <div
                        className={cn(
                          "sidebar-nav-item",
                          isActive && "active"
                        )}
                      >
                        <Icon className="w-4 h-4 mr-3" />
                        {item.label}
                      </div>
                    </Link>
                  </li>
                );
              })}
              
              {/* Enterprise Features */}
              <li className="pt-4">
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase">
                  Enterprise
                </div>
              </li>
              {enterpriseItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                
                return (
                  <li key={item.path}>
                    <Link href={item.path}>
                      <div
                        className={cn(
                          "sidebar-nav-item",
                          isActive && "active"
                        )}
                      >
                        <Icon className="w-4 h-4 mr-3" />
                        {item.label}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </>
          )}
        </ul>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center mr-3">
            <Users className="w-4 h-4 text-gray-300" />
          </div>
          <div className="flex-1">
            <p className="text-white text-sm font-medium">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-gray-300 text-xs capitalize">{user?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-300 hover:text-white p-1"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
