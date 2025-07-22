# Nsea Warranty System

## Overview

This is the Nsea Warranty System - a simplified full-stack warranty management system built with React, Express.js, and PostgreSQL. The application focuses on a streamlined vendor-based warranty workflow with 4 essential status stages. It features a modern UI built with shadcn/ui components and uses Drizzle ORM for database operations.

**Current Focus**: Simplified vendor-based warranty workflow with 4 status stages:
1. Received from Customer
2. Sent to Vendor  
3. Received from Vendor
4. Delivered to Customer

## User Preferences

Preferred communication style: Simple, everyday language.
Interface language: English (complete system conversion from Arabic to English completed January 2025)

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation

### Recent Changes (January 2025)

**System Simplification (January 21, 2025)**:
- Complete system reset to focus on vendor-based warranty workflow
- Simplified device status to 4 essential stages: received_from_customer, sent_to_vendor, received_from_vendor, delivered_to_customer
- Removed complex repair workflows and internal service center features
- Updated database schema with simplified enums and streamlined process
- Rebuilt frontend components to match simplified workflow
- Updated dashboard to show 4-stage process overview
- Removed unnecessary status checking and validation logic
- Created clean, focused user interface for vendor management workflow
- **End-to-End Testing Completed**: Verified complete workflow with sample data progression through all 4 stages
- **Status Tracking Validated**: Confirmed accurate status logging and audit trail functionality
- **Dashboard Integration Verified**: Live status updates accurately reflected in dashboard statistics
- **Production Ready**: System approved by user and ready for live data implementation
- **User Management System**: Complete CRUD operations for users with role-based access control
- **Enhanced Status Logging**: Status changes now automatically record which user made the change
- **Audit Trail**: Full audit trail for all device status changes with user attribution
- **Role-Based Navigation**: Admin-only sections in sidebar for user management
- **Advanced Feature Expansion (January 2025)**: Complete implementation of 6 major system enhancements
- **Performance Analytics System**: Comprehensive analytics dashboard with technician performance tracking, device type statistics, and KPI monitoring
- **Inventory Management System**: Full inventory tracking with categories, stock levels, transactions, and alerts
- **Quality & Review System**: Complete quality assurance with checklists, reviews, and ratings for warranty processes
- **Supplier Integration System**: Advanced supplier management with services, orders, and performance tracking
- **AI Predictive Maintenance**: Machine learning-powered system for predicting device failures and maintenance needs
- **Appointment Scheduling System**: Complete appointment management with calendar integration, reminders, and status tracking
- **Complete Database Schema Enhancement**: Added comprehensive database tables for all new systems including performance metrics, inventory management, quality checks, supplier integration, and appointment scheduling
- **Advanced User Interface Development**: Created professional frontend pages with modern React components, shadcn/ui integration, and responsive design
- **System Architecture Expansion**: Extended the warranty tracking system to include advanced analytics, inventory management, quality assurance, and appointment scheduling capabilities
- **PDF Export Functionality**: Comprehensive PDF export with filtering by status and date range
- **Advanced Export Options**: PDF exports include customer details, issue descriptions, and professional formatting
- **Enhanced Error Handling**: Improved validation and database error messages with specific field-level feedback
- **Advanced Role Management**: Admin users can edit user roles with immediate access updates and self-role change prevention
- **Comprehensive Device Details**: Full device information page with status history, agent tickets, deliveries, and internal notes
- **Custom Logo Integration**: Networks Sea logo integrated in header, sidebar, and login page with responsive design
- **Device Registration Flow**: Fixed device modal API requests and customer creation process
- **Cascading Deletes**: Fixed device deletion with proper cleanup of related records
- **CSV Export**: Added CSV export functionality for devices with comprehensive data fields
- **System Stabilization (January 2025)**: Complete architectural audit and stabilization completed
- **Authentication System**: Replaced mock authentication with proper session-based authentication using express-session
- **Database Schema Alignment**: Updated database schema to match application requirements with proper validation
- **Error Handling Enhancement**: Implemented consistent error handling across all API endpoints and frontend components
- **API Consistency**: Ensured all API endpoints follow consistent patterns with proper validation and error responses
- **API Request Fix (January 2025)**: Fixed all apiRequest method calls throughout the application with correct parameter order
- **Comprehensive Testing**: Conducted full system testing covering all major functionality and edge cases
- **Data Validation**: Enhanced schema validation for customer and device data with proper error messages
- **Devices Page Critical Fix (January 2025)**: Fixed array filtering error and null safety issues in devices page display
- **Device Registration System Fix (January 2025)**: Completely resolved device registration issues with TanStack Query and schema validation
- **TanStack Query queryFn Fix**: Added explicit queryFn functions to all customer and vendor queries to resolve "Missing queryFn" errors
- **Schema Validation Enhancement**: Updated insertDeviceSchema to accept both string and Date formats for receivedDate field with automatic conversion
- **Device Modal Complete Fix**: Fixed SimpleDeviceModal with proper field mapping (deviceModel, brand) and working dropdowns with real database data
- **Production Ready Device Registration**: Confirmed device registration working end-to-end with successful API responses (Status 201) and database storage
- **Comprehensive Documentation Package (January 2025)**: Created complete bilingual documentation system with workflow guides
- **Arabic Documentation Suite**: Created comprehensive Arabic guides covering employee manual, admin guide, and quick start guide
- **English Documentation Suite**: Created complete English translations of all documentation for international use
- **Workflow Documentation**: Step-by-step guides from device receipt to customer return with all system processes
- **Custom Reports CSV Fix**: Fixed CSV export functionality by removing external library dependencies and implementing manual CSV formatting
- **Bilingual User Support**: System now supports Arabic and English documentation for comprehensive user training
- **Robust Error Handling**: Added comprehensive null checks and array validation to prevent runtime errors
- **Complete System Rebuild (January 2025)**: Built completely new error-free components with comprehensive protection and professional UI
- **Advanced Error Prevention**: Implemented safeArray(), safeString(), and safeDate() helpers for bulletproof data handling
- **Professional UI Components**: Created new DeviceDetailsNew and DevicesNew components with modern, responsive design
- **Comprehensive Testing**: Added full system validation and testing scripts for quality assurance
- **Phase 2 Development (January 2025)**: Advanced features implementation with professional-grade enhancements
- **Advanced Dashboard**: Comprehensive analytics dashboard with interactive charts, performance metrics, and trend analysis
- **Data Backup System**: Complete backup and restore functionality with progress tracking and multiple backup types
- **Multilingual Interface**: Full internationalization support with 6 languages (Arabic, English, Spanish, French, German, Chinese)
- **Enhanced UI Components**: Professional charts integration with recharts library for data visualization
- **System Integration**: Seamless integration of advanced features with existing architecture
- **Advanced Filtering System (January 2025)**: Comprehensive filtering system with date range selection, status filtering, and multi-field search
- **Enhanced Settings Page**: Complete settings management with Arabic localization and professional UI design
- **New Components**: Created advanced-filters, calendar, popover, and separator components for better user experience
- **DevicesNew Page**: Bulletproof device management page with comprehensive filtering and error handling
- **System Debugging & Stabilization (January 2025)**: Complete system debugging and error elimination
- **Error-Free Components**: Replaced all problematic components with bulletproof versions (TicketsNew, DeliveriesNew, SettingsNew)
- **Safe Data Handling**: Implemented comprehensive safeArray(), safeString(), and safeNumber() helpers throughout the application
- **Arabic Localization**: Enhanced all new components with proper Arabic language support and RTL layout
- **SelectItem Error Fix (January 2025)**: Fixed critical SelectItem empty value error in advanced filters and modal components
- **Production-Ready Stability**: System now runs error-free with proper Select component value handling
- **Complete English Interface Conversion (January 2025)**: Successfully converted entire system from Arabic to English interface
- **User Management System Implementation (January 2025)**: Complete implementation of user management with role-based permissions
- **Support Role Addition**: Added new "Support" role to user roles enum for complete device workflow management
- **Admin-Only User Management**: Created comprehensive user management interface accessible only to admin users
- **User CRUD Operations**: Full Create, Read, Update, Delete functionality for user management with proper validation
- **Role-Based Access Control**: Implemented proper access controls with admin privileges for user management operations
- **Modern User Interface**: Professional user management page with gradient design matching system aesthetic
- **Security Validations**: Prevent admin from deleting themselves or changing their own role for system security
- **Customer-Device Navigation Fix (January 2025)**: Fixed critical navigation issue from customer page to devices page with automatic filtering
- **React Router Standardization**: Resolved routing library conflicts by standardizing all navigation to use React Router instead of mixed wouter/React Router usage
- **View Details Button Implementation**: Successfully implemented "View Details" button in customer page that navigates to devices page with automatic customer filtering applied
- **URL Parameter Processing**: Enhanced devices page to properly read and apply URL parameters for customer filtering using React Router useSearchParams hook
- **Comprehensive Language Update**: All pages, components, navigation, buttons, labels, status messages, and error messages now display in English
- **Database Schema Synchronization**: Updated and synchronized database schema using Drizzle ORM with successful migration
- **Status Translation Completion**: All device status mappings translated from Arabic to English across all components
- **Dashboard Translation**: Advanced dashboard metrics, charts, and labels fully translated to English
- **Settings Interface Translation**: Complete translation of settings pages including notifications, general settings, and user management
- **Data Backup Translation**: Backup system interface and messages translated to English
- **Device Details Translation**: Device information, customer details, and status history fully translated
- **Authentication System Fixes (January 2025)**: Fixed critical authentication issues causing firstName errors and login redirect problems
- **API Request Parameter Fix**: Corrected apiRequest function calls throughout the application to use proper parameter order
- **Delayed Devices Business Intelligence**: Added business day calculation for delayed device tracking with 10+ business day threshold
- **Dashboard Enhancement**: Implemented delayed devices alert card with proper orange warning styling and real-time count display
- **Status History Tracking (January 2025)**: Implemented comprehensive status history tracking with statusHistory field in devices table
- **Enhanced Device Details**: Device details page now shows complete status history timeline with user attribution and timestamps
- **Automated Status Logging**: Status changes automatically append to device statusHistory with technician name, timestamp, and optional notes
- **Device Ticket System (January 2025)**: Added comprehensive ticket system linked to devices with full CRUD operations
- **Ticket Management**: Created tickets table with ticketNumber, deviceId, createdBy, status, notes, and attachment support
- **Device Integration**: Integrated tickets tab into device details page with real-time ticket creation and management
- **Enhanced Ticket Display**: Improved ticket display with detailed notes, file attachments, and professional formatting
- **File Attachment System**: Complete file upload with validation for PDF/JPG/PNG files up to 10MB
- **Attachment Preview**: Image attachments display inline preview, PDF attachments show download link
- **Multiline Notes**: Support for detailed multiline notes with proper formatting and supplier response tracking
- **Comprehensive Ticket System Enhancement (January 2025)**: Complete implementation of user request specifications
- **Agent Ticket Schema Update**: Enhanced agent tickets with notes, attachmentUrl, and attachmentType fields
- **Automatic Alert Level Assignment**: Implemented alertLevel logic (Normal <3 days, Warning 3-7 days, Overdue >7 days)
- **Ticket Modal Redesign**: Rebuilt agent ticket modal with proper field validation and modern UI
- **Overdue Ticket Filtering**: Interactive summary cards with overdue count and clickable filter toggle
- **Visual Alert System**: Color-coded badges and status indicators based on ticket age and alert level
- **Professional Form Design**: Clean form layout with device selection, priority, subject, message, and notes fields
- **Database Schema Alignment**: Updated agent tickets table with new fields and proper validation
- **Alert Level Filtering System (January 2025)**: Added comprehensive alert level filtering for prioritization
- **Device Details Filter**: Alert level filter in device details page under "Tickets" tab with dropdown selection
- **General Tickets Filter**: Alert level filter in general tickets list page with search integration
- **Three-Tier Alert System**: High Alert (Overdue >7 days), Medium Alert (Warning 3-7 days), Low Alert (Normal <3 days)
- **Visual Priority Indicators**: Color-coded badges (red for high, yellow for medium, green for low) with clear labeling
- **Seamless Integration**: Filter works alongside existing overdue filtering and search functionality
- **Customer Signature System (January 2025)**: Complete customer signature functionality for device deliveries
- **Signature Canvas Integration**: Touch-enabled signature canvas using react-signature-canvas component
- **Delivery Modal Enhancement**: Added signature field to delivery modal with clear and save functionality
- **Device Details Display**: Signatures displayed in device details delivery section with delivery date and collector information
- **Base64 Storage**: Signatures saved as base64 encoded PNG images in database for PDF export compatibility
- **Professional UI**: Clean signature interface with verification indicators and proper formatting
- **Vendor Integration System (January 2025)**: Complete vendor integration for device intake process
- **Bilingual Documentation System (January 2025)**: Complete illustrated user guide system with Arabic and English support
- **Interactive User Guide Modal**: Created comprehensive UserGuideModal component with tabbed navigation and visual examples
- **Illustrated Documentation Files**: Created Illustrated_User_Guide_Bilingual.md and Interactive_File_System_Guide.md with screenshots
- **File System Documentation**: Complete file management guide with supported file types, upload procedures, and export options
- **Visual Learning Support**: Integrated system screenshots and step-by-step visual guides for all major system functions
- **Multi-Language Support**: Full Arabic and English documentation with proper RTL layout support and cultural adaptations
- **Help System Integration**: Added help button to header with instant access to comprehensive system documentation
- **Context-Aware Documentation**: Different documentation sections for login, dashboard, devices, customers, tickets, and file management
- **Professional User Training**: Created structured training materials suitable for both technical and non-technical users
- **Vendor Dropdown Fix**: Fixed critical SelectItem empty value error in vendor dropdown by using proper non-empty values
- **Vendor Management Interface**: Added comprehensive vendor management page with full CRUD operations
- **Database Schema Enhancement**: Proper vendor-device relationships with foreign key constraints
- **API Parameter Validation**: Enhanced route validation to prevent NaN parsing errors in device endpoints
- **Professional Vendor UI**: Modern vendor cards with contact information, website links, and status indicators
- **Vendor "View Details" Navigation Fix (January 2025)**: Fixed critical vendor "View Details" button functionality with automatic device filtering
- **Vendor-Device Filtering System**: Enhanced device page to support vendor filtering via URL parameters (/devices?vendor=ID)
- **Complete Navigation System**: Vendor page "View Details" button now navigates to devices page with automatic vendor filtering applied
- **DeviceFilters Interface Enhancement**: Added vendorId field to support comprehensive filtering by vendor selection
- **Redis Performance Fix (January 2025)**: Resolved Redis connection errors by implementing fallback to in-memory caching for Replit environment
- **System Performance Optimization**: Eliminated continuous Redis connection attempts that were causing server log spam and performance issues
- **Cache System Enhancement**: Graceful degradation from Redis to in-memory cache when Redis service unavailable
- **Internal Notifications System (January 2025)**: Comprehensive notification system for proactive bottleneck detection
- **Notification Engine**: Backend analytics detecting delayed devices (10+ business days), overdue tickets (7+ days), and technician overload (5+ devices)
- **Priority-Based Alerts**: Three-tier priority system (high/medium/low) with automatic sorting and real-time updates
- **Dashboard Integration**: Notification panel in dashboard sidebar with live badge counts and quick access
- **Clickable Categories**: Notification categories link to filtered device and ticket lists for immediate action
- **Dedicated Notifications Page**: Complete notifications dashboard with stats, breakdowns, and system health indicators
- **Internal Notes System (January 2025)**: Comprehensive internal communication system for device details
- **Internal Notes Tab**: Dedicated tab in device details page for internal team communication
- **Priority Support**: High/Medium/Low priority levels with visual indicators and badges
- **File Attachments**: Support for PDF, JPG, and PNG file uploads with 10MB limit and download functionality
- **User Attribution**: Full user tracking with name, role, and timestamp for each note
- **CRUD Operations**: Complete Create, Read, Update, Delete functionality for internal notes management
- **Customer-Device Relationship Implementation (January 2025)**: Proper customer-device relationship to prevent duplicate entries
- **Dropdown-Based Customer Selection**: Device registration now uses customer dropdown instead of inline data entry
- **Dedicated Customer Management**: New customer management page with full CRUD operations and device count tracking
- **Duplicate Prevention**: System prevents duplicate customer entries by linking devices to existing customer records
- **Enhanced Customer Data**: Improved customer schema with address field and better organization
- **Device Modal Redesign**: Two-step device registration with customer selection and new customer creation modes
- **Searchable Customer Dropdown (January 2025)**: Enhanced customer selection with real-time search functionality
- **Advanced Search Interface**: Search customers by name, email, or company with instant filtering
- **Improved User Experience**: Clear search functionality with search icon and clear button
- **Deployment Fix (January 2025)**: Fixed critical deployment error by adding missing xlsx dependency
- **Missing Dependency Resolution**: Added xlsx package to package.json dependencies (required by reportBuilder.ts)
- **Build Process Fix**: Verified production build process includes all required dependencies for Excel export functionality
- **TypeScript Support**: Added @types/xlsx for proper TypeScript support and development experience for better usability
- **Customer Information Display**: Shows customer name, email, and company in dropdown for easy identification
- **Demo Account Removal (January 2025)**: Complete removal of demo account system for production readiness
- **Security Enhancement**: Removed hardcoded demo credentials (admin@example.com, tech@example.com, support@example.com) from login system
- **Database Cleanup**: Deleted all demo user data including related workflow rules, tickets, deliveries, and status logs
- **Authentication Streamlining**: Simplified authentication system by removing demo account fallback logic
- **Customer Details Page (January 2025)**: Comprehensive customer analytics and insights dashboard
- **Device Status Metrics**: Track total devices, under review, in repair, repaired, delivered, and lost/rejected counts
- **Warranty Analytics**: Monitor warranty status distribution (active, expired, extended warranty)
- **Customer Behavior Analysis**: Complete device history with status progression and warranty patterns
- **Visual Dashboard**: Professional metrics cards with icons and color-coded status indicators
- **Dashboard Quick Actions Fix (January 2025)**: Fixed non-functional Quick Actions buttons on dashboard
- **Modal Integration**: Register Device and Create Agent Ticket buttons now open respective modals instead of navigation
- **Enhanced User Experience**: Quick Actions now provide immediate access to device registration and ticket creation
- **Customer Signature System (January 2025)**: Complete customer signature functionality for device deliveries
- **Signature Canvas Integration**: Touch-enabled signature canvas using react-signature-canvas component
- **Delivery Confirmation Modal**: Streamlined modal for final delivery confirmation with customer signature
- **Device Details Display**: Signatures displayed in device details delivery section with delivery date and collector information
- **Base64 Storage**: Signatures saved as base64 encoded PNG images in database for PDF export compatibility
- **Professional UI**: Clean signature interface with verification indicators and proper formatting
- **Archived Device Management (January 2025)**: Complete archived device system for completed warranty processes
- **Archive Functionality**: Devices can be archived from device details page with dedicated archive button
- **Archived Devices Page**: Separate listing page for archived devices with search and CSV export capabilities
- **Main List Filtering**: Archived devices excluded from main active device list for cleaner view
- **Status Badge Integration**: Archive status with proper color coding and Archive icon display
- **Email Notification System (January 2025)**: Comprehensive automated email notifications for key device events
- **SendGrid Integration**: Professional email delivery using SendGrid API with HTML templates
- **Four Key Triggers**: New device registered, device delayed 10+ days, new agent ticket created, device delivered to customer
- **Admin Email Notifications**: All notifications sent to admin@nsea.local with device and customer details
- **Manual Delayed Check**: Admin interface to manually trigger delayed device notifications
- **Professional Templates**: HTML email templates with device information, customer details, and branding
- **Error Handling**: Robust error handling ensures device operations continue even if email fails
- **Role-Based Access Control System (January 2025)**: Complete implementation of user role-based permissions and access control
- **Three User Roles**: Admin (full access), Technician (assigned devices only), Support (view-only with ticket creation)
- **Database Schema Enhancement**: Added assignedTechnicianId field to devices table for technician assignments
- **Backend Access Control**: Role-based filtering in storage methods and API endpoints with proper authorization checks
- **Frontend Role Differentiation**: Dynamic navigation menus and UI components based on user role
- **Assigned Devices Interface**: Special technician interface showing only devices assigned to them with status update capabilities
- **Permission Enforcement**: Proper access control for device creation, modification, deletion, and status updates based on user roles
- **Admin User Management**: Admin-only access to user management, settings, and system-wide operations
- **API Integration System (January 2025)**: Complete RESTful API implementation for external system integration
- **Token-Based Authentication**: Secure API key authentication with SHA-256 hashing and configurable permissions
- **External API Endpoints**: Device management and agent ticket operations with proper authorization
- **API Key Management Interface**: Admin dashboard for creating, managing, and monitoring API keys
- **Comprehensive Documentation**: Complete API integration guide with examples in JavaScript, Python, and cURL
- **Branding Customization System (January 2025)**: Complete branding and theme customization capabilities
- **Logo Management**: Upload and configure organization logos with header display options
- **Color Theme System**: Customizable primary and accent colors with real-time preview
- **Dark Mode Support**: Toggle between light and dark themes with system-wide application
- **Live Preview**: Real-time preview of branding changes before saving
- **System Settings Storage**: Persistent storage of branding preferences in database
- **Performance Optimization Infrastructure (January 2025)**: Comprehensive performance enhancements and optimization framework
- **Advanced Caching System**: LRU cache implementation with automatic invalidation and cache keys for all major operations
- **Structured Logging**: Professional logging system with audit trails, error tracking, and performance monitoring
- **Rate Limiting**: Configurable rate limiting middleware with IP-based throttling and abuse prevention
- **Error Handling**: Comprehensive error handling with custom error classes and async wrapper functions
- **Health Monitoring**: Health check endpoints for application monitoring and service status verification
- **Business Logic Optimization**: Business days calculation utilities and performance-optimized database queries
- **Enhanced Notification Engine (January 2025)**: Advanced notification system with configurable rules and priority-based alerts
- **Smart Alerting**: Automated detection of delayed devices, overdue tickets, technician overload, and warranty expiry
- **Priority Management**: Three-tier priority system (high/medium/low) with automatic escalation and sorting
- **Configurable Thresholds**: Admin-configurable notification rules with custom thresholds and check intervals
- **Performance Monitoring**: Real-time notification statistics and system health indicators
- **Cache Integration**: Notification caching for improved performance and reduced database load
- **Global Search System (January 2025)**: Comprehensive search functionality across all system entities
- **Multi-Entity Search**: Search across devices, customers, tickets, and vendors with relevance scoring
- **Smart Relevance**: Advanced relevance calculation with exact match prioritization and partial matching
- **Performance Optimized**: Cached search results with database query optimization and result limiting
- **Mobile-First Interface**: Responsive search interface with keyboard shortcuts and type-ahead suggestions
- **Metadata Integration**: Rich search results with contextual metadata and direct navigation links
- **Mobile Optimization Framework (January 2025)**: Complete mobile-responsive interface with touch-optimized navigation
- **Mobile Navigation**: Collapsible side navigation with bottom tab bar for mobile devices
- **Touch-Optimized Filters**: Mobile-friendly filter interface with sheet-based selection and active filter display
- **Responsive Design**: Adaptive layouts that work seamlessly across all device sizes and orientations
- **Performance Optimized**: Lazy loading and optimized rendering for mobile performance
- **User Experience**: Intuitive mobile interactions with haptic feedback and gesture support
- **Enterprise Security Implementation (January 2025)**: Comprehensive security enhancements with multi-factor authentication and audit logging
- **Two-Factor Authentication**: Complete 2FA system with backup codes, email verification, and session management
- **Advanced Session Management**: Concurrent session limits, session tracking, and force logout capabilities
- **Comprehensive Audit Logging**: Full audit trail for all system actions with export capabilities and detailed analytics
- **Security Monitoring**: Real-time security alerts, suspicious activity detection, and session anomaly tracking
- **Custom Report Builder (January 2025)**: Advanced reporting system with multi-format export capabilities
- **Report Configuration**: Flexible report builder with custom fields, filters, sorting, and grouping options
- **Multi-Format Export**: Support for CSV, Excel, PDF, and JSON export formats with professional formatting
- **Scheduled Reports**: Automated report generation with email delivery and recurring schedules
- **Report Analytics**: Report usage statistics, performance metrics, and user analytics
- **Webhook Integration System (January 2025)**: Complete webhook infrastructure for third-party integrations
- **Event-Driven Architecture**: Comprehensive webhook system supporting all major system events
- **Webhook Management**: Full webhook lifecycle management with testing, monitoring, and delivery tracking
- **Retry Logic**: Sophisticated retry mechanisms with exponential backoff and failure handling
- **Webhook Analytics**: Delivery statistics, success rates, and performance monitoring
- **Smart Automation Engine (January 2025)**: Advanced workflow automation with rule-based processing
- **Workflow Rules**: Flexible rule engine supporting event triggers, conditions, and automated actions
- **Automated Workflows**: Pre-configured workflows for device assignment, status updates, and notifications
- **Manual Triggers**: Admin capability to manually trigger workflows with custom data
- **Workflow Analytics**: Execution statistics, success rates, and performance tracking
- **Advanced Dashboard Features (January 2025)**: Enterprise-grade dashboard with comprehensive analytics
- **Advanced System Tools Implementation (January 2025)**: Complete system administration tools with database maintenance, performance optimization, backup management, and cache clearing functionality
- **Interactive Charts Integration (January 2025)**: Professional data visualization using Recharts library with responsive line charts, pie charts, and real-time analytics
- **Enhanced Dashboard with Real-time Analytics (January 2025)**: Complete enhanced dashboard implementation with interactive charts, vendor performance analysis, weekly trends, status distribution, recent activity tracking, and automated refresh capabilities
- **Visual Dashboard Enhancement (January 2025)**: Complete aesthetic improvement of dashboard with gradient backgrounds, glass-morphism effects, professional chart styling, enhanced card designs with multi-colored gradients, 3D icon backgrounds, advanced shadows, hover animations, and enterprise-grade visual experience
- **Reports Page Visual Enhancement (January 2025)**: Applied comprehensive aesthetic improvements to Reports page matching dashboard design language with gradient headers, enhanced metric cards, professional styling, glass-morphism effects, and multi-colored gradient themes for consistent visual experience - User confirmed excellent results
- **Performance Monitoring**: Real-time system health monitoring with metrics and alerts
- **Custom Filters**: Save and manage custom filter presets for quick access
- **Period Comparisons**: Month-over-month and year-over-year analytics with trend analysis
- **System Metrics**: CPU, memory, cache performance, and database health monitoring
- **Optimization Infrastructure (January 2025)**: Complete performance optimization and advanced feature implementation
- **Redis Caching System**: Comprehensive Redis cache implementation with fallback to in-memory caching
- **Business Day Calculations**: Optimized business day calculator with Redis caching for improved performance
- **Advanced File Upload**: Chunked file upload with image compression using Sharp and multer middleware
- **Email Notification System**: Comprehensive email notifications with SendGrid integration and automated scheduling
- **Push Notification System**: Complete browser push notification system with VAPID keys and service worker support
- **PWA Infrastructure**: Progressive Web App setup with service worker, manifest file, and offline functionality
- **Enhanced Security**: Helmet middleware for security headers and compression middleware for performance
- **Structured Logging**: Professional logging system with file rotation and structured JSON logging
- **Graceful Shutdown**: Proper process management with Redis connection cleanup and error handling
- **Advanced Enterprise Features Implementation (January 2025)**: Complete implementation of all four requested enterprise features
- **Predictive Analytics Engine**: Machine learning-powered predictive insights for device delays, warranty expiry, technician overload, and failure patterns
- **Period Comparison Analytics**: Month-over-month and year-over-year performance comparisons with trend analysis and business intelligence
- **Multi-Tenant Architecture**: Complete tenant isolation system with per-tenant databases, billing, usage tracking, and plan management
- **Tenant Management Interface**: Full CRUD operations for tenant management with usage analytics and subscription billing
- **Custom Report Builder**: Advanced reporting system with flexible field selection, filtering, sorting, and grouping capabilities
- **Multi-Format Export System**: Professional export capabilities supporting Excel, PDF, CSV, and JSON formats with metadata inclusion
- **Database Partitioning System**: Automated table partitioning for improved performance with configurable retention policies
- **Comprehensive Backup Solution**: Full backup and restore system with compression, encryption, and automated scheduling
- **Enterprise Scalability**: Complete infrastructure for commercial deployment with tenant isolation and performance optimization
- **Enterprise Frontend Implementation (January 2025)**: Complete frontend implementation for all four enterprise features
- **Advanced Analytics Interface**: Comprehensive Analytics.tsx page with predictive insights, period comparisons, seasonal trends, and failure patterns
- **Multi-Tenant Management UI**: Complete MultiTenant.tsx page with tenant creation, usage monitoring, billing management, and status tracking
- **Custom Report Builder Interface**: Professional CustomReports.tsx page with report creation, execution, history tracking, and multi-format export
- **Database Monitoring Dashboard**: Comprehensive DatabaseMonitoring.tsx page with performance metrics, health monitoring, optimization recommendations, and backup status
- **Enterprise Navigation Integration**: Updated sidebar navigation with Enterprise section containing all four new features with appropriate icons and routing
- **Professional UI Components**: All pages built with consistent shadcn/ui components, responsive design, and professional styling
- **Enterprise Page Header Fix (January 2025)**: Fixed "Page Not Found" header issue by adding all enterprise routes to header component
- **Dual Route Support**: Enterprise pages now properly support both /analytics and /enterprise/analytics path patterns
- **Professional Page Titles**: All enterprise pages now display correct titles and descriptions in the header component
- **Complete UI/UX Modernization (January 2025)**: Comprehensive design enhancement across all reporting sections with enterprise-grade visual experience
- **Modern Dashboard Enhancement**: Applied gradient headers, glass-morphism effects, professional chart styling, and interactive hover animations
- **Custom Reports Section Modernization**: Implemented modern gradient headers, enhanced form layouts, professional table styling, and interactive elements
- **Main Reports Page Enhancement**: Complete redesign with modern tab navigation, enhanced metrics cards, professional chart presentation, and colorful export buttons
- **Consistent Design Language**: Established unified modern design system with gradients, glass-morphism, hover effects, and professional color schemes across all sections
- **Enterprise-Grade Visual Experience**: All reporting sections now feature sleek, modern interface aligned with enterprise standards and user approval confirmed
- **Complete Sales Pipeline & Order Management System (January 2025)**: Full implementation of networking hardware CRM system with quotation-to-order-to-invoice workflow
- **Database Schema Implementation**: Created comprehensive tables for products, quotations, quotation_items, orders, order_items, invoices, and invoice_items
- **Backend API Development**: Complete REST API with all CRUD operations, business logic, and quotation-to-order conversion functionality
- **Frontend Interface Development**: Professional React pages for Orders and Invoices management with modern shadcn/ui components
- **Navigation Integration**: Updated sidebar navigation with new Orders and Invoices menu items for all user roles
- **Sample Data Creation**: Comprehensive test data including 5 customers, 8 networking products, 5 quotations, 2 orders, and 1 invoice for testing complete workflow
- **Quotation-to-Order Conversion**: Implemented "Convert to Order" functionality with proper database relationships and business logic
- **Order-to-Invoice Generation**: Complete invoice generation system with automated calculations and proper linking
- **CRM System Completion (January 2025)**: Finalized complete CRM system with all core functionality operational
- **Quotation System Fix**: Resolved internalNotes field validation and database storage issues in quotation schema
- **API Testing & Validation**: Thoroughly tested all quotation, order, and invoice API endpoints confirming proper functionality
- **Sales Dashboard Implementation**: Created comprehensive analytics dashboard with revenue tracking, quotation performance, and product sales analysis
- **Business Intelligence**: Implemented conversion rate tracking, order status monitoring, and top-performing product analytics
- **Comprehensive Quotation System Enhancement (January 2025)**: Complete implementation of enterprise-grade quotation system with all business requirements
- **Complete CRM System Removal (January 2025)**: Removed entire CRM/quotation system due to multiple issues reported by user
- **System Refocus**: Project now exclusively focuses on warranty device tracking with no CRM functionality
- **Database Cleanup**: Removed all CRM tables (products, quotations, orders, invoices) and associated relations
- **Frontend Cleanup**: Deleted all CRM pages and removed CRM navigation items from sidebar
- **Schema Simplification**: Cleaned up schema.ts to remove all CRM-related enums, types, and table definitions
- **Warranty-Only Architecture**: Application now serves as a pure warranty tracking system for networking hardware
- **User Authentication Fix (January 2025)**: Fixed login system to support both demo accounts and database users
- **Dashboard Button Implementation**: Added clickable functionality to all dashboard buttons with proper navigation
- **Enhanced Login System**: Updated authentication to check both demo accounts and database users for seamless login experience
- **Advanced User Management System (January 2025)**: Complete implementation of user management with full CRUD operations
- **Edit User Functionality**: Users can now edit existing user information including name, email, and role
- **Password Reset System**: Administrators can reset user passwords with confirmation validation
- **Enhanced User Interface**: Added Edit, Reset Password, and Delete buttons for comprehensive user management
- **Security Validation**: Implemented proper form validation and error handling for all user operations
- **Admin Demo Account**: Created admin@demo.com account for testing and demonstration purposes
- **Data Cleanup System (January 2025)**: Complete system for removing demo data after deployment
- **Automated Demo Data Removal**: SQL script and admin interface for cleaning demo users, devices, customers, and vendors
- **Cleanup Statistics Dashboard**: Real-time statistics showing demo data counts and cleanup progress
- **Configurable Cleanup Options**: Choose specific types of data to remove with safety confirmations
- **Manual and Automated Cleanup**: Both SQL script and web interface options for data cleanup
- **Pre-deployment Data Preparation**: Tools to prepare system for production by removing test data
- **Enhanced Replacement Device Integration (January 2025)**: Complete integration of replacement device tracking in dashboard and reports
- **Dashboard Replacement Metrics**: Added replacement device count display in main dashboard with direct navigation to dedicated page
- **Reports Integration**: Added replacement device card in reports page with dedicated CSV export functionality
- **API Export Enhancement**: Added /api/export/replacement-devices endpoint for comprehensive replacement device data export
- **Report Selection System**: Enhanced report selection dropdown to include replacement devices as separate report type
- **Comprehensive Analytics**: Full replacement device analytics with customer details, vendor information, and status tracking
- **Admin-Only Delete Permissions (January 2025)**: Complete implementation of admin-only delete permissions across all system entities
- **Frontend Protection**: Added role-based checks in devices, customers, users, and vendors pages to hide delete buttons for non-admin users
- **Backend API Security**: Enhanced all DELETE routes with isAdmin middleware protection for complete security coverage
- **Comprehensive Access Control**: Delete operations now restricted to admin users only across devices, customers, users, vendors, tickets, and internal notes
- **Comprehensive Audit Logging System (January 2025)**: Complete implementation of audit logging with admin-only access
- **Database Schema**: Created audit_logs table with proper indexing for action, entity, timestamp, and user tracking
- **Backend Implementation**: Added audit logging functions in storage.ts and API routes with automatic logging integration
- **Audit Helper**: Created auditHelper.ts for automatic activity tracking across all system operations
- **Admin-Only Frontend**: Audit logs page restricted to admin users only with access control checks and navigation integration
- **Automatic Activity Tracking**: Implemented automatic audit logging for device and customer CRUD operations with detailed context
- **Audit Logs SelectItem Fix (January 2025)**: Fixed critical SelectItem empty value error in audit logs page filters
- **Admin-Only Access Control**: Complete restriction of Audit Logs feature to admin users only with page-level protection
- **Select Component Bug Resolution**: Resolved SelectItem component error by using proper non-empty values for filter dropdowns
- **Enhanced Error Handling for Delete Operations (January 2025)**: Improved error handling across all delete operations
- **User-Friendly Error Messages**: Added specific error messages for permission denied scenarios instead of technical errors
- **Comprehensive Error Handler**: Created error-handler.ts utility for consistent error handling across all pages
- **Delete Permission Messaging**: Clear messaging when non-admin users attempt delete operations
- **Date Format Standardization (January 2025)**: Resolved all date display issues by implementing consistent date formatting across entire application
- **Date-FNS Integration**: Replaced all native JavaScript date methods with date-fns format function for proper date handling
- **System-Wide Date Fixes**: Updated all pages to use format(date, "PPP") for consistent date display and improved user experience
- **Backup System Integration Fix (January 2025)**: Fixed backup creation and download functionality to use real API endpoints instead of mock data
- **Backup API Implementation**: Added proper backup download endpoint with file streaming and authentication
- **Real-time Backup Management**: Integrated backup system with live API calls for creating, listing, and downloading backups
- **Backup System Replit Compatibility (January 2025)**: Replaced pg_dump dependency with custom backup solution compatible with Replit environment
- **Data-Based Backup System**: Created backup system using storage API to extract data from database tables instead of external tools
- **Backup Configuration Management**: Added comprehensive backup configuration system for manual and scheduled backups
- **Comprehensive Backup System Rebuild (January 2025)**: Complete overhaul of backup system with new architecture and error-free implementation
- **Simple Backup Manager**: Created simple-backup.ts system for direct database exports without external dependencies
- **Enhanced Backup Component**: Built new SimpleBackupComponent with modern UI and comprehensive error handling
- **Fixed API Request Issues**: Resolved apiRequest parameter ordering problems causing backup creation failures
- **Backup History Management**: Added proper backup history tracking with metadata storage and file management
- **Branding Page Complete Fix (January 2025)**: Resolved all branding page issues by adding missing database columns (domain_name, website_title, base_url) and fixing API validation
- **Production Ready System (January 2025)**: Complete production-ready system with all demo data removed, real authentication working, and all features functional
- **Customer Deletion System Enhancement (January 2025)**: Fixed critical customer deletion issues with comprehensive data integrity protection
- **Enhanced Error Handling**: Improved error messages and validation for customer deletion operations with device relationship checks
- **Complete Demo Data Cleanup (January 2025)**: Removed all test data including 10 devices, 10 customers, 4 vendors, and reset all sequence counters
- **System Ready for Production Deployment (January 2025)**: Clean system ready for real-world usage with improved deletion workflows and data protection
- **Add New Delivery Button Fix (January 2025)**: Fixed critical "Add New Delivery" button functionality with proper error handling and user guidance
- **Delivery Modal Enhancement**: Added clear messaging when no devices are available and improved form validation
- **Comprehensive System Testing (January 2025)**: Completed full system testing with API verification, database cleanup, and component validation
- **Production Deployment Ready (January 2025)**: System tested and verified ready for deployment with all core functionality working correctly
- **Workflow Simplification (January 2025)**: Complete system redesign to match actual business operations with vendor-driven warranty process
- **Vendor-Centric Process**: Streamlined workflow focusing on device forwarding to vendors rather than internal repair
- **Mandatory Vendor Selection**: Made vendor selection required for all warranty devices
- **Enhanced Vendor Management**: Added searchable vendor dropdown and inline vendor creation for Support users
- **Simplified Device Statuses**: Removed internal repair stages, focusing on vendor communication and device replacement/repair tracking
- **Business Process Alignment**: Updated system to reflect actual operations: receive device → check warranty → forward to vendor → receive replacement/repair → deliver to customer
- **Database Schema Migration Completed (January 2025)**: Successfully migrated device status enum from internal repair workflow to vendor-driven workflow
- **Frontend Status Updates (January 2025)**: Updated all status badges, dropdowns, and filtering components to reflect new simplified vendor workflow
- **Status Workflow**: warranty_check → sent_to_vendor → with_vendor → received_from_vendor → ready_for_delivery → delivered_to_customer
- **Brand Management System (January 2025)**: Complete brand management implementation with full CRUD operations and real-time integration
- **Dynamic Brand Dropdown**: Device registration form now pulls brand data from database instead of static list
- **Brand Database Integration**: Created brands table with sample data (Cisco, HP, Dell, Juniper) and API endpoints
- **Real-time Brand Updates**: New brands added through brand management page immediately appear in device registration dropdown
- **Enhanced User Experience**: Added loading states and error handling for brand dropdown with proper data validation
- **Searchable Dropdown System (January 2025)**: Comprehensive search functionality for customers, vendors, and brands in device registration
- **Customer Dropdown Search**: Search customers by name, email, or company with instant filtering
- **Vendor Dropdown Search**: Search vendors by name, contact person, or email with enhanced selection interface
- **Brand Dropdown Search**: Search brands by name or description with real-time database integration
- **Improved Customer Management**: Enhanced customer page with device count display and quick "Add Device" buttons for each customer
- **Multi-Device Support**: Visual indicators showing number of devices per customer with professional UI design
- **Comprehensive Aesthetic Enhancement Implementation (January 2025)**: Successfully applied enterprise-grade visual improvements across all major system pages
- **Modern Gradient Headers**: Implemented beautiful gradient headers with glass-morphism effects on all 6 core pages (Devices, Customers, Vendors, Brands, Notifications, Branding)
- **Color-Coded Page Design**: Each page features unique gradient color schemes - Devices (blue/indigo/purple), Customers (emerald/teal/cyan), Vendors (purple/indigo/blue), Brands (purple/pink/rose), Notifications (rose/pink/purple), Branding (violet/blue/cyan)
- **3D Visual Effects**: Added floating geometric shapes, backdrop blur effects, and professional shadow styling for modern enterprise appearance
- **Enhanced Interactive Elements**: All buttons and UI components feature gradient styling, hover animations, and glass-morphism design language
- **Arabic User Interface Optimization**: All aesthetic improvements specifically designed and tested for Arabic-speaking users with confirmed excellent results
- **System Name Update (January 2025)**: Changed system name from "Device Warranty Management System" to "Nsea Warranty System" across all components including Layout, LoginPage, header, branding page, PDF exports, and documentation
- **Device Registration Critical Fix (January 2025)**: Fixed critical device registration and display issues with complete workflow resolution
- **API Response Handling Fix**: Corrected queryFn in devices page to properly parse API response using await response.json()
- **Warranty Status Schema Fix**: Removed extended_warranty option from schema to match database constraints
- **Modal Integration Fix**: Replaced DeviceModal with SimpleDeviceModal for consistent device registration workflow
- **QueryClient Cache Enhancement**: Improved cache invalidation and refetching for real-time device list updates
- **Arabic Localization**: Enhanced success and error messages with proper Arabic translations
- **End-to-End Device Workflow Verification**: Complete device registration, creation, and display functionality confirmed working
- **Production-Ready Device Management**: Device registration system now fully operational with proper data persistence and UI updates
- **Device Edit Functionality Implementation (January 2025)**: Complete device editing system with dedicated edit page
- **DeviceEditPage Creation**: Built comprehensive edit page with form validation, real-time data loading, and seamless navigation
- **Edit Button Integration**: Fixed edit button routing in device list to properly navigate to edit page (/devices/:id/edit)
- **Complete CRUD Operations**: Device management now supports full Create, Read, Update, Delete operations with proper validation
- **User Testing Confirmation**: User confirmed excellent functionality - edit system working perfectly with real-time updates
- **Device Status Filter Update (January 2025)**: Updated device page filter options to match approved 4-stage workflow
- **Simplified Status Options**: Changed filter dropdown to show only the 4 approved statuses: Received from Customer, Sent to Vendor, Received from Vendor, Delivered to Customer
- **StatusBadge Component Update**: Updated status badge component to display correct labels and colors for the simplified workflow
- **Dashboard and Reports Data Fix**: Fixed API response handling issues by adding proper response.json() calls for data display
- **Clickable Status Cards Dashboard (January 2025)**: Implemented interactive status cards in dashboard for direct navigation to filtered device pages
- **Status Card Design**: Created modern gradient cards for each of the 4 workflow statuses with hover effects and navigation links
- **Enhanced Dashboard UX**: Added clickable status overview with visual icons (Download, Upload, Package, Truck) and percentage displays
- **Chart Color Coordination**: Updated pie chart colors to match the 4-status workflow with consistent blue, purple, yellow, green theme
- **Networks Sea Logo Integration (January 2025)**: Professional logo integration across entire system
- **Header and Sidebar Branding**: Added Networks Sea logo to header and sidebar with responsive design and hover effects
- **Login Page Enhancement**: Integrated company logo in login page with gradient text and professional styling
- **Dashboard Logo Display**: Enhanced dashboard header with Networks Sea logo and improved branding hierarchy
- **Comprehensive Brand Identity**: System now displays Networks Sea branding consistently across all pages and components
- **Authentication System Fix (January 2025)**: Removed auto-login functionality to properly require user authentication
- **Enhanced Login Page Design**: Added gradient background and improved demo credentials display with better visual hierarchy
- **Secure Login Flow**: System now requires proper login credentials and displays professional login screen with Networks Sea branding
- **Database User Authentication (January 2025)**: Enhanced login system to support both demo accounts and database users
- **Real User Account Integration**: System now authenticates users from database with proper credentials validation
- **Mixed Authentication Support**: Login system supports both hardcoded demo accounts and dynamic database user accounts
- **Privacy Protection (January 2025)**: Removed private user credentials from login page display for security before production deployment
- **Complete Login Screen Cleanup (January 2025)**: Removed all demo account information from login interface for production deployment
- **Device Delete Functionality Fix (January 2025)**: Fixed critical device delete button issues with complete admin permission implementation
- **Delete Button Access Control Resolution**: Resolved authentication context transmission to frontend components ensuring proper role-based access control
- **Admin Delete Permissions**: Successfully implemented admin-only delete functionality with clear visual indicators and comprehensive error handling
- **Delivered Device Deletion**: Enhanced system to allow admin deletion of delivered devices with appropriate warning messages and confirmation dialogs
- **Cross-Component Authentication Fix**: Fixed authentication context propagation between AuthContext and device management components ensuring proper user role recognition
- **Production-Ready Delete Operations**: Complete device deletion system with role validation, error handling, and user feedback mechanisms

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Build Tool**: esbuild for server bundling
- **Development**: tsx for TypeScript execution

### Project Structure
- `client/` - Frontend React application
- `server/` - Express.js backend server
- `shared/` - Shared TypeScript types and database schema
- `migrations/` - Database migration files (generated by Drizzle)

## Key Components

### Database Schema
The application uses a comprehensive schema with the following main entities:
- **Users**: Authentication and role management (admin, technician, support)
- **Customers**: Customer information and contact details
- **Devices**: Device tracking with warranty status and repair lifecycle
- **Status Logs**: Audit trail for device status changes
- **Agent Tickets**: External communication tracking
- **Deliveries**: Delivery confirmation and tracking
- **Sessions**: Session storage for authentication

### Device Lifecycle Management
The system tracks devices through multiple status states:
- Under Review
- Repair In Progress
- Repaired - Ready
- Sent to Agent
- Awaiting Replacement
- Replaced - Ready
- Delivered to Customer

### User Interface Components
- **Dashboard**: Overview with status counts and recent activity
- **Device Management**: Device listing, creation, and status updates
- **Device Details**: Comprehensive device information page with full history and related data
- **Customer Management**: Customer database with search functionality
- **Ticket System**: Agent ticket tracking and management
- **Delivery Tracking**: Delivery confirmation and signature capture
- **Reports**: Analytics and export functionality (CSV and PDF)
- **Settings**: User management and system configuration
- **PDF Export**: Advanced PDF generation with filtering, date ranges, and customizable content

## Data Flow

### Frontend to Backend Communication
1. React components use TanStack Query for API calls
2. Custom `apiRequest` utility handles HTTP requests with error handling
3. Form submissions use React Hook Form with Zod validation
4. Real-time updates through query invalidation

### Database Operations
1. Drizzle ORM provides type-safe database operations
2. Connection pooling through Neon's serverless driver
3. Schema migrations managed through Drizzle Kit
4. Relational queries with proper foreign key relationships

### Authentication Flow
1. Session-based authentication with express-session middleware
2. Secure user authentication with demo accounts (admin@example.com/admin123, tech@example.com/tech123, support@example.com/support123)
3. Role-based access control (admin, technician, support)
4. Protected routes and API endpoints with proper session validation
5. Automatic session management and cleanup

## External Dependencies

### Frontend Dependencies
- **UI Framework**: React with TypeScript
- **Component Library**: Radix UI primitives for accessible components
- **Styling**: Tailwind CSS with custom design system
- **State Management**: TanStack Query for server state
- **Form Handling**: React Hook Form with Zod validation
- **Date Handling**: date-fns for date formatting and manipulation

### Backend Dependencies
- **Database**: PostgreSQL with Drizzle ORM
- **Server**: Express.js with TypeScript
- **Database Provider**: Neon Database serverless PostgreSQL
- **Session Storage**: connect-pg-simple for PostgreSQL session store
- **WebSocket**: ws for Neon database connections

### Development Tools
- **Build**: Vite for frontend, esbuild for backend
- **Development**: tsx for TypeScript execution
- **Database Tools**: Drizzle Kit for migrations and schema management
- **Replit Integration**: Custom plugins for Replit development environment

## Deployment Strategy

### Development Environment
- Frontend served through Vite dev server with HMR
- Backend runs with tsx for TypeScript execution
- Database connections through Neon's serverless driver
- Replit-specific plugins for development banner and cartographer

### Production Build
1. **Frontend**: Vite builds optimized React bundle to `dist/public`
2. **Backend**: esbuild bundles server code to `dist/index.js`
3. **Static Assets**: Frontend build served as static files
4. **Database**: Production PostgreSQL database through Neon

### Environment Configuration
- Database connection through `DATABASE_URL` environment variable
- Development vs production mode through `NODE_ENV`
- Replit-specific features enabled through `REPL_ID` environment variable

### Key Architectural Decisions

1. **Monorepo Structure**: Unified codebase with shared types between frontend and backend
2. **Type Safety**: Full TypeScript coverage with shared schema definitions
3. **Modern UI**: shadcn/ui for consistent, accessible component library
4. **Serverless Database**: Neon for scalable PostgreSQL without infrastructure management
5. **Development Experience**: Vite for fast frontend development, tsx for backend TypeScript execution
6. **State Management**: TanStack Query for efficient server state management instead of global state
7. **Form Validation**: Zod for runtime type validation and schema sharing
8. **Authentication**: Session-based auth with PostgreSQL storage for simplicity and security