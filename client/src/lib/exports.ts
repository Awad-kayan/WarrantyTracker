export function downloadCSV(data: any[], filename: string) {
  const csvContent = "data:text/csv;charset=utf-8," + data.join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportDevicesCSV(data?: any[], filename?: string) {
  if (data && filename) {
    // Export provided data
    const headers = [
      "ID",
      "Model",
      "Serial Number",
      "Customer Name",
      "Customer Email",
      "Customer Phone",
      "Customer Company",
      "Status",
      "Issue Description",
      "Received Date",
      "Warranty Status",
      "Warranty Expiry",
      "Vendor Name",
      "Vendor Contact",
      "Replacement Issued",
      "Assigned Technician",
      "Created At"
    ];
    
    const rows = data.map(device => [
      device.id,
      device.model,
      device.serialNumber,
      device.customer?.name || '',
      device.customer?.email || '',
      device.customer?.phone || '',
      device.customer?.company || '',
      device.status?.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || '',
      device.issueDescription || '',
      device.receivedDate || '',
      device.warrantyStatus || '',
      device.warrantyExpiry || '',
      device.vendor?.name || '',
      device.vendor?.contactEmail || '',
      device.replacementIssued ? 'Yes' : 'No',
      device.assignedTechnician?.firstName ? `${device.assignedTechnician.firstName} ${device.assignedTechnician.lastName}` : '',
      device.createdAt || ''
    ]);
    
    const csvContent = [headers, ...rows].map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    // Export all devices via API
    window.open("/api/export/devices", "_blank");
  }
}
