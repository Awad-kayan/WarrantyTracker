import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { exportDevicesCSV } from "@/lib/exports";
import { Search, Download, Eye, Archive, ArrowLeft } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function ArchivedDevices() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: devices = [], isLoading, error } = useQuery({
    queryKey: ["/api/devices"],
  });

  // Filter only archived devices
  const archivedDevices = safeArray(devices).filter((device: any) => {
    return device.status === 'archived';
  });

  // Filter archived devices based on search term
  const filteredDevices = archivedDevices.filter((device: any) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const deviceData = {
      model: safeString(device.model).toLowerCase(),
      serialNumber: safeString(device.serialNumber).toLowerCase(),
      customerName: safeString(device.customer?.name || '').toLowerCase(),
    };

    return deviceData.model.includes(searchLower) ||
           deviceData.serialNumber.includes(searchLower) ||
           deviceData.customerName.includes(searchLower);
  });

  const handleExport = () => {
    exportDevicesCSV(filteredDevices, 'archived-devices');
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.history.back()}
                className="mr-2"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
              <h1 className="text-3xl font-bold text-gray-900">Archived Devices</h1>
            </div>
            <p className="text-gray-600">
              {filteredDevices.length} archived devices
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={handleExport}
              className="flex items-center space-x-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Archive className="w-5 h-5" />
            <span>Search Archived Devices</span>
          </CardTitle>
          <CardDescription>
            Find archived devices by model, serial number, or customer name
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by model, serial number, or customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Archived Devices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Archived Devices</CardTitle>
          <CardDescription>
            Devices that have completed their warranty process
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="text-center py-8">
              <Archive className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <div className="text-gray-500 mb-2">
                {searchTerm ? 'No archived devices match your search' : 'No archived devices found'}
              </div>
              <p className="text-gray-400">
                {searchTerm ? 'Try adjusting your search terms' : 'Archived devices will appear here once devices complete their warranty process'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Device ID</th>
                    <th className="text-left p-4 font-medium">Model</th>
                    <th className="text-left p-4 font-medium">Serial Number</th>
                    <th className="text-left p-4 font-medium">Customer</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Archived Date</th>
                    <th className="text-left p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((device: any) => {
                    const deviceData = {
                      id: safeNumber(device.id),
                      model: safeString(device.model),
                      serialNumber: safeString(device.serialNumber),
                      customerName: safeString(device.customer?.name || 'Not specified'),
                      createdAt: device.createdAt ? new Date(device.createdAt) : new Date(),
                      updatedAt: device.updatedAt ? new Date(device.updatedAt) : new Date(),
                    };

                    return (
                      <tr key={deviceData.id} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-medium">#{deviceData.id}</td>
                        <td className="p-4">{deviceData.model}</td>
                        <td className="p-4 font-mono text-sm">{deviceData.serialNumber}</td>
                        <td className="p-4">{deviceData.customerName}</td>
                        <td className="p-4">
                          <StatusBadge status="archived" />
                        </td>
                        <td className="p-4 text-sm text-gray-500">
                          {formatDistanceToNow(deviceData.updatedAt, { addSuffix: true })}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/devices/${deviceData.id}`}>
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}