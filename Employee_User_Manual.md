# Employee User Manual - Warranty Tracking System

## Overview
This is a comprehensive guide explaining how to use the warranty tracking system from device receipt to customer return. The system supports three user levels:
- **Admin**: Full system management permissions
- **Technician**: Works on assigned devices
- **Support**: Can create tickets and view information

---

## Step 1: System Login

### Available Demo Accounts:
- **Admin**: `admin@example.com` - Password: `admin123`
- **Technician**: `tech@example.com` - Password: `tech123`
- **Support**: `support@example.com` - Password: `support123`

### Login Steps:
1. Open system in browser
2. Enter email and password
3. Click "Login"
4. Navigate to main dashboard

---

## Step 2: Device Receipt from Customer

### A) Add New Customer (if not existing):
1. From sidebar, click "Customers"
2. Click "Add New Customer"
3. Enter customer data:
   - Full name
   - Email address
   - Phone number
   - Company (optional)
   - Address
4. Click "Save"

### B) Register Device:
1. From main dashboard, click "Register New Device"
2. Or from sidebar, click "Devices" then "Add Device"
3. Fill device information:
   - **Select Customer**: From dropdown
   - **Device Type**: Router, Switch, Access Point, etc.
   - **Brand**: Cisco, Mikrotik, Ubiquiti, etc.
   - **Model**: Specific model
   - **Serial Number**: Number on device
   - **Issue Description**: Problem customer is facing
   - **Warranty Status**: Active, Expired, Extended
   - **Purchase Date**: If known
   - **Warranty Expiry**: If known
   - **Vendor**: Choose responsible vendor
   - **Assigned Technician**: Choose technician who will work on device
4. Click "Register Device"

### C) Add Initial Notes:
1. After device registration, click "View Details"
2. Go to "Internal Notes" tab
3. Add note about device condition upon receipt
4. Choose priority level (Low, Medium, High)
5. You can attach device photos if needed

---

## Step 3: Device Inspection and Diagnosis

### A) Update Device Status:
1. From "Devices" page, search for device
2. Click "View Details"
3. Click "Update Status"
4. Choose new status: "Under Review" or "Repair In Progress"
5. Add note about initial diagnosis

### B) Document Inspection Results:
1. In "Internal Notes" tab
2. Add detailed note about:
   - Inspection results
   - Parts that need replacement
   - Expected repair duration
   - Any additional problems discovered

---

## Step 4: Communicate with Vendor (if needed)

### A) Create Vendor Ticket:
1. From device details page, go to "Agent Tickets" tab
2. Click "Create New Ticket"
3. Fill ticket data:
   - **Priority**: Normal, Medium, High
   - **Subject**: Brief problem description
   - **Message**: Detailed problem description
   - **Notes**: Additional information for vendor
4. You can attach files (images, documents) up to 10MB
5. Click "Send Ticket"

### B) Follow Up Tickets:
1. System classifies tickets by duration:
   - **Normal**: Less than 3 days (green)
   - **Warning**: 3-7 days (yellow)
   - **Overdue**: More than 7 days (red)
2. You can filter tickets by alert level
3. Follow vendor responses and update notes

---

## Step 5: Repair or Request Parts

### A) If Internal Repair:
1. Update device status to "Repair In Progress"
2. Document repair steps in "Internal Notes"
3. After completion, update status to "Repaired - Ready"

### B) If Needs Parts:
1. Update status to "Awaiting Parts"
2. Add required parts details in notes
3. Follow up with vendor via tickets

### C) If Needs Replacement:
1. Update status to "Awaiting Replacement"
2. Document replacement reason
3. Follow up with vendor for replacement confirmation

---

## Step 6: Device Testing After Repair

### A) Test Device:
1. After repair, test device completely
2. Ensure original problem is resolved
3. Test all basic functions

### B) Document Test Results:
1. In "Internal Notes", add test report
2. Mention all functions that were tested
3. Add any important notes for customer

### C) Update Status:
1. If test successful: "Repaired - Ready"
2. If failed: return to Step 5 for additional repair

---

## Step 7: Customer Notification of Device Readiness

### A) Automatic Notification:
- System sends automatic notification when status changes to "Repaired - Ready"
- Notification goes to admin email: `admin@nsea.local`

### B) Manual Notification:
1. From device details page
2. Click "Notify Customer"
3. Or call customer using saved contact information

---

## Step 8: Device Delivery to Customer

### A) Register Delivery:
1. From device details page, go to "Delivery" tab
2. Click "Register New Delivery"
3. Fill delivery data:
   - **Delivery Date**: Current date
   - **Collector Name**: Name of person receiving device
   - **Collector Phone**: For future contact
   - **Notes**: Any special delivery notes
4. **Customer Signature**: Ask customer to sign on screen
5. Click "Save Delivery"

### B) Update Device Status:
1. After delivery registration, status automatically updates to "Delivered to Customer"
2. Device disappears from active device list
3. Can be found in "Archived Devices"

---

## Step 9: Device Archiving (Optional)

### When to Use Archiving:
- After warranty process is completely finished
- When no further follow-up is needed
- To clean up active device list

### How to Archive:
1. From device details page
2. Click "Archive Device"
3. Confirm archiving
4. Device moves to "Archived Devices" page

---

## Important Additional Features

### A) Alert System:
- **Delayed Devices**: More than 10 business days
- **Overdue Tickets**: More than 7 days
- **Technician Overload**: More than 5 devices
- **Warranty Expiry**: Advance warnings

### B) Reports:
1. Go to "Reports" page
2. Choose report type:
   - Device Report
   - Customer Report
   - Performance Report
   - Vendor Report
3. Select time period
4. Click "Export CSV"

### C) Global Search:
1. Use search box in header
2. You can search in:
   - Customer names
   - Device serial numbers
   - Ticket numbers
   - Vendor information

---

## Important Usage Tips

### For Admin:
- Review dashboard daily for alerts
- Use reports to monitor performance
- Monitor delayed devices and take action
- Use backup system weekly

### For Technicians:
- View "My Assigned Devices" to see your assigned devices
- Update device status regularly
- Use internal notes to document work
- Communicate with vendors via tickets

### For Support Staff:
- Use global search to find information
- Create tickets for urgent issues
- View device details for customers
- Don't try to modify device data

---

## Common Problem Solutions

### Problem: Cannot find device
**Solution**: 
1. Check global search
2. Check "Archived Devices"
3. Verify serial number

### Problem: Cannot update device status
**Solution**:
1. Check user permissions
2. Verify device is assigned to you (for technicians)
3. Re-login

### Problem: Ticket not sending
**Solution**:
1. Check correct vendor selection
2. Check attachment file size (less than 10MB)
3. Ensure all required fields are filled

---

## Technical Support

For technical issues:
1. Try re-login
2. Clear browser cache
3. Ensure using updated browser
4. Contact admin for additional support

---

## Conclusion

This system is designed to be user-friendly and efficient in tracking device lifecycle from receipt to delivery. Regular use of the system and keeping data updated will ensure best performance.

For additional training or system usage help, please contact the admin team.