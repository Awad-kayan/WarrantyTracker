import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

interface Device {
  id: number;
  model: string;
  serialNumber: string;
  status: string;
  warrantyStatus: string;
  receivedDate: string;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
    company?: string;
  };
  issueDescription: string;
}

interface ExportOptions {
  statusFilter?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeCustomerDetails?: boolean;
  includeIssueDescription?: boolean;
}

export function exportDevicesPDF(devices: Device[], options: ExportOptions = {}) {
  const doc = new jsPDF();
  
  // Filter devices based on options
  let filteredDevices = devices;
  
  if (options.statusFilter && options.statusFilter !== 'all') {
    filteredDevices = filteredDevices.filter(device => device.status === options.statusFilter);
  }
  
  if (options.dateRange) {
    filteredDevices = filteredDevices.filter(device => {
      const receivedDate = new Date(device.receivedDate);
      return receivedDate >= options.dateRange!.start && receivedDate <= options.dateRange!.end;
    });
  }
  
  // Header
  doc.setFontSize(20);
  doc.text('Device Warranty Management Report', 20, 20);
  
  // Report details
  doc.setFontSize(12);
  doc.text(`Generated: ${format(new Date(), 'PPP')}`, 20, 35);
  doc.text(`Total Devices: ${filteredDevices.length}`, 20, 45);
  
  if (options.statusFilter && options.statusFilter !== 'all') {
    doc.text(`Status Filter: ${formatStatus(options.statusFilter)}`, 20, 55);
  }
  
  if (options.dateRange) {
    doc.text(`Date Range: ${format(options.dateRange.start, 'PP')} - ${format(options.dateRange.end, 'PP')}`, 20, 65);
  }
  
  // Summary statistics
  const statusCounts = filteredDevices.reduce((acc, device) => {
    acc[device.status] = (acc[device.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  let yPosition = options.dateRange ? 80 : 70;
  
  if (Object.keys(statusCounts).length > 1) {
    doc.setFontSize(14);
    doc.text('Status Summary:', 20, yPosition);
    yPosition += 10;
    
    doc.setFontSize(10);
    Object.entries(statusCounts).forEach(([status, count]) => {
      doc.text(`${formatStatus(status)}: ${count}`, 25, yPosition);
      yPosition += 8;
    });
    yPosition += 10;
  } else {
    yPosition += 15;
  }
  
  // Main table
  const tableColumns = [
    'ID',
    'Model',
    'Serial Number',
    'Customer',
    'Status',
    'Warranty',
    'Received Date'
  ];
  
  if (options.includeCustomerDetails) {
    tableColumns.splice(4, 0, 'Contact');
  }
  
  const tableRows = filteredDevices.map(device => {
    const row = [
      device.id.toString(),
      device.model,
      device.serialNumber,
      device.customer.name,
      formatStatus(device.status),
      formatWarrantyStatus(device.warrantyStatus),
      format(new Date(device.receivedDate), 'PP')
    ];
    
    if (options.includeCustomerDetails) {
      const contact = [
        device.customer.email,
        device.customer.phone,
        device.customer.company
      ].filter(Boolean).join('\n');
      row.splice(4, 0, contact);
    }
    
    return row;
  });
  
  autoTable(doc, {
    head: [tableColumns],
    body: tableRows,
    startY: yPosition,
    styles: {
      fontSize: 8,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [59, 130, 246], // Blue
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Light gray
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 15 }, // ID
      1: { cellWidth: 25 }, // Model
      2: { cellWidth: 30 }, // Serial Number
      3: { cellWidth: 25 }, // Customer
      4: options.includeCustomerDetails ? { cellWidth: 25 } : { cellWidth: 20 }, // Contact/Status
      5: options.includeCustomerDetails ? { cellWidth: 20 } : { cellWidth: 25 }, // Status/Warranty
      6: options.includeCustomerDetails ? { cellWidth: 25 } : { cellWidth: 25 }, // Warranty/Received
      7: options.includeCustomerDetails ? { cellWidth: 25 } : undefined, // Received (if customer details included)
    },
    didDrawPage: (data) => {
      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
      
      doc.setFontSize(8);
      doc.text(
        `Page ${pageNumber} of ${pageCount}`,
        doc.internal.pageSize.width - 30,
        doc.internal.pageSize.height - 10
      );
      
      doc.text(
        'Device Warranty Management System',
        20,
        doc.internal.pageSize.height - 10
      );
    }
  });
  
  // Issue descriptions on separate pages if requested
  if (options.includeIssueDescription && filteredDevices.length > 0) {
    doc.addPage();
    
    doc.setFontSize(16);
    doc.text('Issue Descriptions', 20, 20);
    
    let currentY = 35;
    
    filteredDevices.forEach((device, index) => {
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }
      
      doc.setFontSize(12);
      doc.text(`${device.id}. ${device.model} (${device.serialNumber})`, 20, currentY);
      currentY += 8;
      
      doc.setFontSize(10);
      doc.text(`Customer: ${device.customer.name}`, 25, currentY);
      currentY += 6;
      
      doc.text(`Status: ${formatStatus(device.status)}`, 25, currentY);
      currentY += 6;
      
      doc.text('Issue Description:', 25, currentY);
      currentY += 6;
      
      // Handle long issue descriptions
      const splitText = doc.splitTextToSize(device.issueDescription, 160);
      doc.text(splitText, 30, currentY);
      currentY += (splitText.length * 4) + 10;
      
      // Add separator line
      if (index < filteredDevices.length - 1) {
        doc.setDrawColor(200, 200, 200);
        doc.line(20, currentY, 190, currentY);
        currentY += 10;
      }
    });
  }
  
  // Generate filename
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm');
  const statusSuffix = options.statusFilter && options.statusFilter !== 'all' 
    ? `_${options.statusFilter}` 
    : '';
  const filename = `devices_report_${timestamp}${statusSuffix}.pdf`;
  
  // Save the PDF
  doc.save(filename);
}

function formatStatus(status: string): string {
  const statusLabels: Record<string, string> = {
    under_review: 'Under Review',
    repair_in_progress: 'Repair In Progress',
    repaired_ready: 'Repaired - Ready',
    sent_to_agent: 'Sent to Agent',
    awaiting_replacement: 'Awaiting Replacement',
    replaced_ready: 'Replaced - Ready',
    delivered_to_customer: 'Delivered to Customer',
  };
  
  return statusLabels[status] || status;
}

function formatWarrantyStatus(status: string): string {
  const warrantyLabels: Record<string, string> = {
    under_warranty: 'Under Warranty',
    warranty_expired: 'Warranty Expired',
    extended_warranty: 'Extended Warranty',
  };
  
  return warrantyLabels[status] || status;
}