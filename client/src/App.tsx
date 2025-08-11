import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import Devices from "@/pages/devices";
import { CustomersPage } from "@/pages/CustomersPage";
import { VendorsPage } from "@/pages/VendorsPage";
import BrandsPage from "@/pages/BrandsPage";
import UsersPage from "@/pages/UsersPage";
import { DeviceDetailsPage } from "@/pages/DeviceDetailsPage";
import { DeviceEditPage } from "@/pages/DeviceEditPage";
import AIInsightsPage from "@/pages/AIInsightsPage";
import CustomerTrackingPage from "@/pages/CustomerTrackingPage";
import PublicTrackingPage from "@/pages/PublicTrackingPage";
import CustomerEditPage from "@/pages/CustomerEditPage";
import VendorEditPage from "@/pages/VendorEditPage";
import NotificationsSimple from "@/pages/NotificationsSimple";
import ReportsSimple from "@/pages/ReportsSimple";
import SystemTools from "@/pages/SystemTools";
import EnhancedDashboard from "@/pages/EnhancedDashboard";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<EnhancedDashboard />} />
        <Route path="/devices" element={<Devices />} />
        <Route path="/devices/:id" element={<DeviceDetailsPage />} />
        <Route path="/devices/:id/edit" element={<DeviceEditPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/:id/edit" element={<CustomerEditPage />} />
        <Route path="/vendors" element={<VendorsPage />} />
        <Route path="/vendors/:id/edit" element={<VendorEditPage />} />
        <Route path="/brands" element={<BrandsPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/ai-insights" element={<AIInsightsPage />} />
        <Route path="/track" element={<CustomerTrackingPage />} />
        <Route path="/notifications" element={<NotificationsSimple />} />
        <Route path="/reports" element={<ReportsSimple />} />
        <Route path="/system" element={<SystemTools />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public routes that don't require authentication */}
            <Route path="/public/track" element={<PublicTrackingPage />} />
            <Route path="/track" element={<PublicTrackingPage />} />
            {/* All other routes */}
            <Route path="*" element={<AppContent />} />
          </Routes>
          <Toaster />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;