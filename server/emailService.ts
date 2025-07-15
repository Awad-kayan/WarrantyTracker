import { MailService } from '@sendgrid/mail';
import type { Device, Customer, AgentTicket } from '@shared/schema';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY environment variable not set - email notifications will be disabled");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

// Configuration
const ADMIN_EMAIL = 'admin@nsea.local';
const FROM_EMAIL = 'notifications@nsea.local';

interface EmailParams {
  to: string;
  subject: string;
  html: string;
}

// Base email template
const emailTemplate = (title: string, content: string, deviceInfo?: string) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background-color: #f8f9fa; }
    .device-info { background-color: white; padding: 15px; border-radius: 5px; margin: 10px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .status-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .btn { background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Networks Sea - Device Management</h1>
      <h2>${title}</h2>
    </div>
    <div class="content">
      ${content}
      ${deviceInfo ? `<div class="device-info">${deviceInfo}</div>` : ''}
    </div>
    <div class="footer">
      <p>This is an automated notification from Networks Sea Device Management System</p>
      <p>Please do not reply to this email</p>
    </div>
  </div>
</body>
</html>
`;

// Device info formatter
const formatDeviceInfo = (device: any, customer?: any) => `
  <h3>Device Information</h3>
  <p><strong>Device ID:</strong> #${device.id}</p>
  <p><strong>Model:</strong> ${device.model || 'Not specified'}</p>
  <p><strong>Serial Number:</strong> ${device.serialNumber || 'Not specified'}</p>
  <p><strong>Status:</strong> <span class="status-badge">${device.status?.replace('_', ' ').toUpperCase() || 'Unknown'}</span></p>
  ${customer ? `
  <h4>Customer Information</h4>
  <p><strong>Customer:</strong> ${customer.name || 'Not specified'}</p>
  <p><strong>Email:</strong> ${customer.email || 'Not specified'}</p>
  <p><strong>Company:</strong> ${customer.company || 'Not specified'}</p>
  ` : ''}
  <p><strong>Registered:</strong> ${device.createdAt ? new Date(device.createdAt).toLocaleDateString() : 'Unknown'}</p>
`;

async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.log(`Email notification would be sent to ${params.to}: ${params.subject}`);
    console.log(`Email content: ${params.html.substring(0, 100)}...`);
    return true; // Return true for testing purposes when API key is not set
  }

  try {
    await mailService.send({
      to: params.to,
      from: FROM_EMAIL,
      subject: params.subject,
      html: params.html,
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

// 1. New device received notification
export async function sendNewDeviceNotification(device: any, customer?: any): Promise<boolean> {
  const content = `
    <p>A new device has been registered in the system and is ready for processing.</p>
    <p><strong>Action Required:</strong> Please review the device details and begin the warranty assessment process.</p>
  `;
  
  const deviceInfo = formatDeviceInfo(device, customer);
  
  return await sendEmail({
    to: ADMIN_EMAIL,
    subject: `New Device Registered - ${device.model || 'Unknown Model'} (#${device.id})`,
    html: emailTemplate('New Device Registered', content, deviceInfo),
  });
}

// 2. Device not updated in over 10 days notification
export async function sendDelayedDeviceNotification(device: any, customer?: any, daysSinceUpdate: number): Promise<boolean> {
  const content = `
    <p><strong>⚠️ ATTENTION REQUIRED:</strong> This device has not been updated in ${daysSinceUpdate} days.</p>
    <p>Devices should be updated regularly to ensure timely processing and customer satisfaction.</p>
    <p><strong>Action Required:</strong> Please review the device status and provide an update on the warranty process.</p>
  `;
  
  const deviceInfo = formatDeviceInfo(device, customer);
  
  return await sendEmail({
    to: ADMIN_EMAIL,
    subject: `⚠️ Device Delayed - ${device.model || 'Unknown Model'} (#${device.id}) - ${daysSinceUpdate} days overdue`,
    html: emailTemplate('Device Processing Delayed', content, deviceInfo),
  });
}

// 3. New agent ticket created notification
export async function sendNewAgentTicketNotification(ticket: any, device: any, customer?: any): Promise<boolean> {
  const content = `
    <p>A new agent ticket has been created and requires attention.</p>
    <p><strong>Ticket Details:</strong></p>
    <ul>
      <li><strong>Ticket ID:</strong> #${ticket.id}</li>
      <li><strong>Subject:</strong> ${ticket.subject || 'No subject'}</li>
      <li><strong>Priority:</strong> ${ticket.priority || 'Normal'}</li>
      <li><strong>Status:</strong> ${ticket.status || 'Open'}</li>
    </ul>
    <p><strong>Message:</strong></p>
    <div style="background-color: #f0f0f0; padding: 10px; border-radius: 5px; margin: 10px 0;">
      ${ticket.message || 'No message provided'}
    </div>
    <p><strong>Action Required:</strong> Please review the ticket and take appropriate action.</p>
  `;
  
  const deviceInfo = formatDeviceInfo(device, customer);
  
  return await sendEmail({
    to: ADMIN_EMAIL,
    subject: `New Agent Ticket - ${ticket.subject || 'Ticket #' + ticket.id} (Device #${device.id})`,
    html: emailTemplate('New Agent Ticket Created', content, deviceInfo),
  });
}

// 4. Device delivered to customer notification
export async function sendDeviceDeliveredNotification(device: any, customer?: any, deliveryDetails?: any): Promise<boolean> {
  const content = `
    <p>✅ <strong>Device Successfully Delivered!</strong></p>
    <p>The device has been marked as "Delivered to Customer" and the warranty process is now complete.</p>
    ${deliveryDetails ? `
    <p><strong>Delivery Details:</strong></p>
    <ul>
      <li><strong>Delivery Date:</strong> ${deliveryDetails.deliveryDate ? new Date(deliveryDetails.deliveryDate).toLocaleDateString() : 'Not specified'}</li>
      <li><strong>Collected By:</strong> ${deliveryDetails.collectedBy || 'Not specified'}</li>
      <li><strong>Signature:</strong> ${deliveryDetails.signature ? '✅ Signed' : 'Not signed'}</li>
    </ul>
    ` : ''}
    <p><strong>Status:</strong> This device has been successfully processed and delivered to the customer.</p>
  `;
  
  const deviceInfo = formatDeviceInfo(device, customer);
  
  return await sendEmail({
    to: ADMIN_EMAIL,
    subject: `✅ Device Delivered - ${device.model || 'Unknown Model'} (#${device.id})`,
    html: emailTemplate('Device Delivered to Customer', content, deviceInfo),
  });
}

// Utility function to send delayed device notifications (for batch processing)
export async function sendDelayedDeviceNotifications(): Promise<void> {
  try {
    // This would typically be called from a cron job or scheduled task
    // For now, we'll export it so it can be called manually or from other parts of the system
    console.log('Checking for delayed devices...');
    
    // The actual implementation would query the database for devices
    // that haven't been updated in 10+ days and send notifications
    // This will be implemented in the routes or as a separate service
  } catch (error) {
    console.error('Error sending delayed device notifications:', error);
  }
}

export { emailTemplate, formatDeviceInfo, sendEmail };