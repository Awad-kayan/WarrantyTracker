# Advanced Admin Guide - Warranty Tracking System

## Contents
1. [Initial System Setup](#initial-system-setup)
2. [User Management](#user-management)
3. [Vendor Management](#vendor-management)
4. [Performance Monitoring](#performance-monitoring)
5. [Reports and Analytics](#reports-and-analytics)
6. [Backup System](#backup-system)
7. [Security and Permissions](#security-and-permissions)
8. [Troubleshooting](#troubleshooting)

---

## Initial System Setup

### 1. Admin Login
```
Email: admin@example.com
Password: admin123
```

### 2. Basic User Setup
1. Go to "Settings" → "User Management"
2. Create technician accounts:
   - **Username**: Technician name
   - **Email**: Work email
   - **Role**: Technician
   - **Password**: Secure password
3. Create support accounts:
   - **Role**: Support
   - Similar other data

### 3. Vendor Setup
1. Go to "Vendors"
2. Add basic vendor data:
   - **Company Name**
   - **Contact Person**
   - **Email**
   - **Phone**
   - **Website**
   - **Services Provided**
   - **Status**: Active

### 4. Notification Setup
1. Go to "Settings" → "Notifications"
2. Enable following notifications:
   - New device registration
   - Delayed devices (10+ days)
   - New vendor tickets
   - Device deliveries
3. Verify notification email: `admin@nsea.local`

---

## User Management

### Create New User
1. "Settings" → "User Management"
2. Click "Add New User"
3. Fill data:
   - **First Name**
   - **Last Name**
   - **Email** (unique)
   - **Password** (8+ characters)
   - **Role**:
     - `Admin`: Full permissions
     - `Technician`: Works on assigned devices
     - `Support`: View and tickets only

### Edit User Permissions
1. From user list, click "Edit"
2. You can change:
   - Name and email
   - Role (except your own)
   - Reset password
3. **Warning**: Cannot change your own role

### Delete User
1. From user list, click "Delete"
2. **Ensure**:
   - Transfer all assigned devices
   - Archive important notes
   - Update related tickets

### Monitor User Activity
1. Go to "Reports" → "Activity Log"
2. You can view:
   - Login/logout
   - Device creation/modification
   - Status updates
   - Ticket creation

---

## Vendor Management

### Add New Vendor
1. Go to "Vendors"
2. Click "Add New Vendor"
3. Fill complete data:
   - **Company Information**
   - **Contact Information**
   - **Services Provided**
   - **Warranty Terms**
   - **Expected Response Times**

### Monitor Vendor Performance
1. From vendors page, click "View Details"
2. Monitor:
   - **Active Tickets Count**
   - **Average Response Time**
   - **Problem Resolution Rate**
   - **Technician Ratings**

### Evaluate Vendors
1. In vendor details page
2. Add monthly evaluation including:
   - **Service Quality** (1-5)
   - **Response Speed** (1-5)
   - **Diagnosis Accuracy** (1-5)
   - **General Notes**

---

## Performance Monitoring

### Main Dashboard
1. **Statistics Cards**:
   - Total devices
   - Active devices
   - Delayed devices (orange alert)
   - Overdue tickets

2. **Charts**:
   - Device distribution by status
   - Monthly performance
   - Vendor statistics

### Monitor Delayed Devices
1. Delayed devices = more than 10 business days
2. Click "Delayed Devices" card
3. Review each device:
   - **Delay reason**
   - **Assigned technician**
   - **Vendor ticket status**
   - **Take urgent action**

### Monitor Technician Performance
1. Go to "Reports" → "Performance Report"
2. For each technician monitor:
   - **Assigned device count**
   - **Average completion time**
   - **Repair success rate**
   - **Delayed device count**

### Alert System
1. In sidebar, find "Alerts" icon
2. Alert types:
   - 🔴 **High**: Delayed devices +10 days
   - 🟡 **Medium**: Overdue tickets +7 days
   - 🔵 **Low**: Technician overload +5 devices

---

## Reports and Analytics

### Basic Reports
1. **Device Report**:
   - Choose time period
   - Filter by status/technician/vendor
   - Export CSV

2. **Customer Report**:
   - Device count per customer
   - Last service date
   - Customer satisfaction

3. **Performance Report**:
   - Technician statistics
   - Vendor performance
   - Average times

### Advanced Reports
1. Go to "Reports" → "Custom Reports"
2. Create custom report:
   - **Choose Data Source**
   - **Select Required Fields**
   - **Add Filters**
   - **Choose Data Sorting**
3. Save report for future use

### Data Analysis
1. **Failure Trends**:
   - Monitor most failing devices
   - Identify recurring problems
   - Plan preventive training

2. **Vendor Analysis**:
   - Compare vendor performance
   - Identify fastest responders
   - Review costs

---

## Backup System

### Automatic Backup
1. Go to "Settings" → "Backup"
2. Enable automatic backup:
   - **Daily**: For critical data
   - **Weekly**: For complete backups
   - **Monthly**: For long-term archive

### Manual Backup
1. From backup page
2. Choose backup type:
   - **Complete Backup**: All data
   - **Partial Backup**: Specific data
3. Click "Create Backup"
4. Wait for completion
5. Download compressed file

### Restore Backups
1. In backup page
2. Choose required backup
3. Click "Restore"
4. **Warning**: This will erase current data

---

## Security and Permissions

### Permission Levels
1. **Admin**:
   - Create/delete users
   - Edit all data
   - Access advanced reports
   - Manage backups

2. **Technician**:
   - Edit assigned devices
   - Create/update tickets
   - Add internal notes
   - Update device status

3. **Support**:
   - View device information
   - Create tickets only
   - Search data
   - Cannot edit data

### Activity Logging
1. System automatically logs:
   - All logins
   - Data modifications
   - Record creation/deletion
   - Report exports

2. To review logs:
   - Go to "Settings" → "Activity Log"
   - Filter by user or activity
   - Export logs for review

### Secure Passwords
1. **Password Requirements**:
   - 8+ characters
   - Contains numbers and letters
   - Avoid common words

2. **Reset Password**:
   - From user management page
   - Click "Reset Password"
   - Send new password to user

---

## Troubleshooting

### Common Problems and Solutions

#### 1. Problem: User cannot login
**Possible Causes**:
- Wrong password
- Account not activated
- Browser issue

**Solutions**:
1. Reset password
2. Check user status
3. Ask user to clear cache
4. Try different browser

#### 2. Problem: Technician cannot see assigned devices
**Solution**:
1. Ensure devices are assigned to correct technician
2. Check user role
3. Re-login

#### 3. Problem: Tickets not sending to vendor
**Solution**:
1. Check vendor data
2. Verify email address
3. Review attachment size (less than 10MB)

#### 4. Problem: Reports are empty
**Solution**:
1. Check selected time period
2. Ensure data exists in chosen range
3. Try removing filters

#### 5. Problem: System slow
**Solution**:
1. Clean old archived data
2. Update browser
3. Check internet speed
4. Restart system

### Regular Maintenance

#### Daily:
- Review alerts
- Check delayed devices
- Monitor user activity

#### Weekly:
- Create backup
- Review vendor performance
- Clean archived data

#### Monthly:
- Review detailed reports
- Evaluate technician performance
- Update vendor data
- Review activity logs

---

## Effective Management Tips

### 1. Continuous Monitoring
- Use dashboard daily
- Monitor alerts constantly
- Follow up on delayed devices

### 2. Effective Communication
- Clarify roles and responsibilities
- Train new users
- Take quick action on issues

### 3. Continuous Improvement
- Use reports to identify weaknesses
- Request user feedback
- Update procedures as needed

### 4. Security
- Change passwords regularly
- Monitor activity logs
- Maintain backups

---

## Conclusion

This system is designed to facilitate efficient warranty operations management. Regular use of all features will ensure:

- **Accurate tracking** of all devices
- **Effective communication** with vendors
- **Comprehensive reports** for decision making
- **High security** for data
- **Greater efficiency** in operations

For best results, ensure:
- Continuous staff training
- Regular performance monitoring
- Constant data updates
- Utilization of all system features

---

*This guide covers all aspects of system management. For additional inquiries, contact technical support.*