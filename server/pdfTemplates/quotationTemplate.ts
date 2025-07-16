import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface QuotationItem {
  id: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  product?: {
    name: string;
    description?: string;
  };
}

interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  company?: string;
}

interface QuotationData {
  id: number;
  quotationNumber: string;
  customer: Customer;
  validityPeriod: string;
  paymentTerms: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  notes?: string;
  items: QuotationItem[];
  createdAt: string;
  createdBy?: {
    firstName: string;
    lastName: string;
  };
}

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

export function generateQuotationPDF(quotation: QuotationData): Buffer {
  const doc = new jsPDF();
  
  // Set font
  doc.setFont('helvetica');
  
  // Header - Company Info
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('Quotation', 105, 20, { align: 'center' });
  
  // Company details (left side)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('From: Networks Sea Est', 20, 40);
  doc.text('Saudi Arabia', 20, 45);
  doc.text('Tel: +966 539909932', 20, 50);
  doc.text('E-mail: info@networksea.com.sa', 20, 55);
  doc.text('Web: www.networksea.com.sa', 20, 60);
  
  // Quote details (right side)
  const today = new Date().toLocaleDateString('en-GB');
  doc.text(`Date: ${today}`, 150, 40);
  doc.text(`Ref: ${quotation.quotationNumber}`, 150, 45);
  
  // Validity period mapping
  const validityMap: { [key: string]: string } = {
    '7_days': 'One Week',
    '15_days': 'Two Weeks',
    '30_days': 'One Month',
    '60_days': 'Two Months',
    '90_days': 'Three Months'
  };
  
  doc.text(`Valid: ${validityMap[quotation.validityPeriod] || 'One Month'}`, 150, 50);
  doc.text(`By: ${quotation.createdBy?.firstName || 'Admin'} ${quotation.createdBy?.lastName || 'User'}`, 150, 55);
  
  // Dear Sir section
  doc.setFontSize(10);
  doc.text('Dear Sir,', 20, 75);
  doc.text('With Reference to your request, Networks Sea is pleased to submit to you herewith our best price for the Project with', 20, 80);
  doc.text('details mentioned below.', 20, 85);
  
  // Customer details
  doc.text(`To: ${quotation.customer.name}`, 20, 95);
  if (quotation.customer.company) {
    doc.text(`Company: ${quotation.customer.company}`, 20, 100);
  }
  if (quotation.customer.email) {
    doc.text(`Email: ${quotation.customer.email}`, 20, 105);
  }
  if (quotation.customer.phone) {
    doc.text(`Phone: ${quotation.customer.phone}`, 20, 110);
  }
  
  // Items table
  const tableStartY = 125;
  
  // Prepare table data
  const tableData = [];
  let rowIndex = 1;
  
  for (const item of quotation.items) {
    const unitPriceInRiyals = (item.unitPrice / 100).toFixed(2);
    const totalPriceInRiyals = (item.totalPrice / 100).toFixed(2);
    
    tableData.push([
      rowIndex.toString(),
      item.product?.name || 'Unknown Product',
      item.product?.description || item.notes || '',
      item.quantity.toString(),
      unitPriceInRiyals,
      totalPriceInRiyals
    ]);
    rowIndex++;
  }
  
  // Add empty rows to reach row 20
  while (rowIndex <= 20) {
    tableData.push([rowIndex.toString(), '', '', '', '', '']);
    rowIndex++;
  }
  
  // Create table
  doc.autoTable({
    head: [['SN', 'Item Code', 'Description', 'Qty', 'Unit Price', 'Total']],
    body: tableData,
    startY: tableStartY,
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 2,
      halign: 'left',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 15 }, // SN
      1: { cellWidth: 25 }, // Item Code
      2: { cellWidth: 80 }, // Description
      3: { halign: 'center', cellWidth: 15 }, // Qty
      4: { halign: 'right', cellWidth: 25 }, // Unit Price
      5: { halign: 'right', cellWidth: 25 }, // Total
    },
    margin: { left: 20, right: 20 },
  });
  
  // Get the Y position after the table
  const tableEndY = (doc as any).lastAutoTable.finalY + 10;
  
  // Totals section
  const subtotalInRiyals = (quotation.subtotal / 100).toFixed(2);
  const taxAmountInRiyals = (quotation.taxAmount / 100).toFixed(2);
  const totalAmountInRiyals = (quotation.totalAmount / 100).toFixed(2);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  
  // Total Amount
  doc.text('Total Amount', 130, tableEndY);
  doc.text(subtotalInRiyals, 170, tableEndY, { align: 'right' });
  
  // VAT
  doc.text(`VAT ${quotation.taxRate}%`, 130, tableEndY + 5);
  doc.text(taxAmountInRiyals, 170, tableEndY + 5, { align: 'right' });
  
  // Grand Total
  doc.text('Grand Total Amount', 130, tableEndY + 10);
  doc.text(totalAmountInRiyals, 170, tableEndY + 10, { align: 'right' });
  
  // Terms and conditions (Arabic)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  
  const termsY = tableEndY + 25;
  
  // Arabic terms and conditions
  doc.text('هذه الاسعار مقدمة بناءا على المعلومات المزودة من العميل وعلى اجمال الكميات ومجموع الانظمة الموضحة اعلاه في', 20, termsY);
  doc.text('حال تغير جدول الكميات او التصميم او الغاء بعض الانظمة ستخضع الاسعار للتغيير', 20, termsY + 5);
  
  doc.text('جميع الاسعار الموضحة في هذا العرض كلها بالريال السعودي', 20, termsY + 15);
  
  doc.text('أي بند غير مذكور في العرض أعلاه سوف يكون خارج نطاق العمل', 20, termsY + 25);
  
  doc.text('نحن غير مسؤلين عن اي اعمال او بنود قد لاتكون مذكورة في العرض أعلاه الا في حالة استلام طلب رسمي من العميل', 20, termsY + 35);
  
  // Payment terms
  const paymentTermsMap: { [key: string]: string } = {
    'net_30': '30 يوم',
    'net_60': '60 يوم',
    'net_90': '90 يوم',
    'cash_on_delivery': 'الدفع عند الاستلام',
    'advance_payment': '100% كدفعة مقدمة مع أمر الشراء'
  };
  
  doc.text(`نظام الدفوعات: ${paymentTermsMap[quotation.paymentTerms] || 'حسب الاتفاق'}`, 20, termsY + 45);
  
  // Add notes if any
  if (quotation.notes) {
    doc.text(`ملاحظات: ${quotation.notes}`, 20, termsY + 55);
  }
  
  return Buffer.from(doc.output('arraybuffer'));
}