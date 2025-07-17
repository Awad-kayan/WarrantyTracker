import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { Search, Download, Eye, Package, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { exportDevicesCSV } from "@/lib/exports";

function safeArray(value: any): any[] {
  return Array.isArray(value) ? value : [];
}

function safeString(value: any): string {
  return typeof value === 'string' ? value : '';
}

export default function ReplacementDevices() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: devices = [], isLoading } = useQuery({
    queryKey: ["/api/devices/replacement-issued"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/devices/replacement-issued");
      return safeArray(response);
    },
  });

  const filteredDevices = devices.filter((device: any) => {
    const matchesSearch = !searchTerm || 
      safeString(device.model).toLowerCase().includes(searchTerm.toLowerCase()) ||
      safeString(device.serialNumber).toLowerCase().includes(searchTerm.toLowerCase()) ||
      safeString(device.customer?.name).toLowerCase().includes(searchTerm.toLowerCase()) ||
      safeString(device.issueDescription).toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handleExportCSV = () => {
    const exportData = filteredDevices.map((device: any) => ({
      ...device,
      customer: device.customer || { name: '', email: '', phone: '', company: '' },
      vendor: device.vendor || { name: '', contactEmail: '', contactPhone: '' }
    }));
    
    exportDevicesCSV(exportData, 'replacement-issued-devices.csv');
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-xl flex items-center justify-center">
            <Package className="w-6 h-6 text-teal-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Replacement Devices Issued</h1>
            <p className="text-gray-600 mt-1">
              Devices where replacement was issued before receiving vendor replacement
            </p>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search devices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-96"
            />
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              onClick={handleExportCSV}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </Button>
            <span className="text-sm text-gray-600">
              {filteredDevices.length} devices found
            </span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading replacement devices...</p>
          </div>
        </div>
      ) : filteredDevices.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {searchTerm ? 'No devices found' : 'No replacement devices issued'}
            </h3>
            <p className="text-gray-500 mb-4">
              {searchTerm 
                ? 'Try adjusting your search criteria'
                : 'No devices currently have replacement issued status'
              }
            </p>
            {searchTerm && (
              <Button 
                onClick={() => setSearchTerm('')}
                variant="outline"
              >
                Clear Search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {filteredDevices.map((device: any) => (
            <Card key={device.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-xl flex items-center justify-center">
                      <Package className="w-6 h-6 text-teal-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{safeString(device.model)}</CardTitle>
                      <CardDescription className="text-base">
                        Serial: {safeString(device.serialNumber)}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <StatusBadge status={device.status} />
                    <Link href={`/devices/${device.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Customer</h4>
                    <p className="text-sm text-gray-600">{safeString(device.customer?.name)}</p>
                    <p className="text-sm text-gray-500">{safeString(device.customer?.email)}</p>
                    {device.customer?.company && (
                      <p className="text-sm text-gray-500">{safeString(device.customer.company)}</p>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Vendor</h4>
                    <p className="text-sm text-gray-600">
                      {device.vendor?.name || 'Not assigned'}
                    </p>
                    {device.vendor?.contactEmail && (
                      <p className="text-sm text-gray-500">{safeString(device.vendor.contactEmail)}</p>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Timeline</h4>
                    <p className="text-sm text-gray-600">
                      Received: {formatDistanceToNow(new Date(device.receivedDate), { addSuffix: true })}
                    </p>
                    <p className="text-sm text-gray-500">
                      Status: {device.status?.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                    </p>
                  </div>
                </div>
                
                {device.issueDescription && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="font-medium text-gray-700 mb-2 flex items-center">
                      <FileText className="w-4 h-4 mr-2" />
                      Issue Description
                    </h4>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {safeString(device.issueDescription)}
                    </p>
                  </div>
                )}
                
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-teal-700">
                        Replacement Issued - Pending Vendor Replacement
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      ID: {device.id}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}