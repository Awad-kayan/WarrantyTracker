import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import MainLayout from "@/components/layout/main-layout";
import { TranslationProvider } from "@/components/multilingual-interface";
import { ThemeProvider } from "@/contexts/theme-context";
import { useAuth } from "@/hooks/use-auth";
import Dashboard from "@/pages/dashboard";
import Devices from "@/pages/devices";
import DevicesNew from "@/pages/devices-new";
import ArchivedDevices from "@/pages/archived-devices";
import AssignedDevices from "@/pages/assigned-devices";
import ReplacementDevices from "@/pages/replacement-devices";
import DeviceDetailsNew from "@/pages/device-details-new";
import DeviceDetails from "@/pages/device-details";
import DeviceEdit from "@/pages/device-edit";
import Customers from "@/pages/customers";
import CustomersNew from "@/pages/customers-new";
import CustomerDetails from "@/pages/customer-details";
import CustomerEdit from "@/pages/customer-edit";
import Tickets from "@/pages/tickets";
import TicketsNew from "@/pages/tickets-new";
import Deliveries from "@/pages/deliveries";
import DeliveriesNew from "@/pages/deliveries-new";
import DeliveryDetails from "@/pages/delivery-details";
import Reports from "@/pages/reports";
import Settings from "@/pages/settings";
import SettingsNew from "@/pages/settings-new";
import Users from "@/pages/users";
import UserManagement from "@/pages/user-management";
import DataCleanup from "@/pages/data-cleanup";
import Vendors from "@/pages/vendors";
import VendorDetails from "@/pages/vendor-details";
import Notifications from "@/pages/notifications";
import EmailNotifications from "@/pages/email-notifications";
import ApiKeys from "@/pages/api-keys";
import Branding from "@/pages/branding";
import Activity from "@/pages/activity";
import Analytics from "@/pages/Analytics";
import MultiTenant from "@/pages/MultiTenant";
import CustomReports from "@/pages/CustomReports";
import DatabaseMonitoring from "@/pages/DatabaseMonitoring";
import AIManagement from "@/pages/AIManagement";
import AuditLogs from "@/pages/audit-logs";

import Login from "@/pages/login";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show login page if not authenticated
  if (!isLoading && !isAuthenticated) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/" component={Login} />
        <Route component={Login} />
      </Switch>
    );
  }

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Main app routes for authenticated users
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/devices" component={DevicesNew} />
        <Route path="/devices/archived" component={ArchivedDevices} />
        <Route path="/devices/assigned" component={AssignedDevices} />
        <Route path="/devices/replacement-issued" component={ReplacementDevices} />
        <Route path="/devices/:id" component={DeviceDetailsNew} />
        <Route path="/devices/:id/edit" component={DeviceEdit} />
        <Route path="/customers/new" component={CustomersNew} />
        <Route path="/customers" component={CustomersNew} />
        <Route path="/customers/:id" component={CustomerDetails} />
        <Route path="/customers/edit/:id" component={CustomerEdit} />
        <Route path="/tickets" component={TicketsNew} />
        <Route path="/deliveries" component={DeliveriesNew} />
        <Route path="/deliveries/:id" component={DeliveryDetails} />
        <Route path="/reports" component={Reports} />
        <Route path="/settings" component={SettingsNew} />
        <Route path="/users" component={Users} />
        <Route path="/user-management" component={UserManagement} />
        <Route path="/data-cleanup" component={DataCleanup} />
        <Route path="/vendors" component={Vendors} />
        <Route path="/vendors/:id" component={VendorDetails} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/email-notifications" component={EmailNotifications} />
        <Route path="/api-keys" component={ApiKeys} />
        <Route path="/branding" component={Branding} />
        <Route path="/activity" component={Activity} />
        <Route path="/ai-management" component={AIManagement} />
        <Route path="/audit-logs" component={AuditLogs} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/multi-tenant" component={MultiTenant} />
        <Route path="/custom-reports" component={CustomReports} />
        <Route path="/database-monitoring" component={DatabaseMonitoring} />
        <Route path="/enterprise/analytics" component={Analytics} />
        <Route path="/enterprise/multi-tenant" component={MultiTenant} />
        <Route path="/enterprise/custom-reports" component={CustomReports} />
        <Route path="/enterprise/database" component={DatabaseMonitoring} />
        <Route path="/reports/custom" component={CustomReports} />
        <Route path="/archived-devices" component={ArchivedDevices} />
        <Route path="/replacement-devices" component={ReplacementDevices} />

        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TranslationProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </TranslationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
