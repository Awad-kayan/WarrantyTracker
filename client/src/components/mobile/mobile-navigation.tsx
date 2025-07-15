import React, { useState } from 'react';
import { Menu, X, Home, Package, Users, Ticket, Settings, FileText, Bell, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useGlobalSearch } from '@/components/advanced/global-search';

interface MobileNavigationProps {
  onNotificationClick?: () => void;
}

export default function MobileNavigation({ onNotificationClick }: MobileNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const { user } = useAuth();
  const { openSearch } = useGlobalSearch();

  // Get notification count
  const { data: notificationStats } = useQuery({
    queryKey: ['/api/notifications/stats'],
    refetchInterval: 60000,
  });

  const navigationItems = [
    {
      href: '/',
      label: 'Dashboard',
      icon: Home,
      roles: ['admin', 'technician', 'support'],
    },
    {
      href: '/devices',
      label: 'Devices',
      icon: Package,
      roles: ['admin', 'technician', 'support'],
    },
    {
      href: '/customers',
      label: 'Customers',
      icon: Users,
      roles: ['admin', 'technician', 'support'],
    },
    {
      href: '/agent-tickets',
      label: 'Agent Tickets',
      icon: Ticket,
      roles: ['admin', 'technician', 'support'],
    },
    {
      href: '/vendors',
      label: 'Vendors',
      icon: FileText,
      roles: ['admin'],
    },
    {
      href: '/notifications',
      label: 'Notifications',
      icon: Bell,
      roles: ['admin', 'technician', 'support'],
    },
    {
      href: '/settings',
      label: 'Settings',
      icon: Settings,
      roles: ['admin'],
    },
  ];

  const filteredItems = navigationItems.filter(item => 
    user?.role && item.roles.includes(user.role)
  );

  const handleLinkClick = () => {
    setIsOpen(false);
  };

  const handleNotificationClick = () => {
    if (onNotificationClick) {
      onNotificationClick();
    }
    setIsOpen(false);
  };

  return (
    <div className="lg:hidden">
      {/* Mobile Header */}
      <div className="flex items-center justify-between p-4 bg-white border-b">
        <div className="flex items-center space-x-4">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <div className="py-6">
                <h2 className="text-lg font-semibold mb-6">Navigation</h2>
                <nav className="space-y-2">
                  {filteredItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location === item.href;
                    
                    return (
                      <Link key={item.href} href={item.href}>
                        <Button
                          variant={isActive ? "default" : "ghost"}
                          className="w-full justify-start"
                          onClick={handleLinkClick}
                        >
                          <Icon className="w-4 h-4 mr-3" />
                          {item.label}
                          {item.label === 'Notifications' && notificationStats?.totalNotifications > 0 && (
                            <Badge variant="destructive" className="ml-auto">
                              {notificationStats.totalNotifications}
                            </Badge>
                          )}
                        </Button>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
          <h1 className="text-lg font-semibold">Device Manager</h1>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" onClick={openSearch}>
            <Search className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleNotificationClick}>
            <Bell className="w-5 h-5" />
            {notificationStats?.totalNotifications > 0 && (
              <Badge variant="destructive" className="ml-1 text-xs">
                {notificationStats.totalNotifications}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t lg:hidden">
        <div className="flex items-center justify-around py-2">
          {filteredItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  className="flex flex-col items-center p-2 h-auto"
                >
                  <Icon className="w-4 h-4 mb-1" />
                  <span className="text-xs">{item.label}</span>
                  {item.label === 'Notifications' && notificationStats?.totalNotifications > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 text-xs">
                      {notificationStats.totalNotifications}
                    </Badge>
                  )}
                </Button>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}