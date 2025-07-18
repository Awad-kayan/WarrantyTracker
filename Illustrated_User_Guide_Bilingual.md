# دليل المستخدم المصور - نظام إدارة الضمان
# Illustrated User Guide - Warranty Management System

<div style="text-align: center;">
  <img src="attached_assets/logo.png_1752258373518.png" alt="System Logo" width="200"/>
</div>

---

## المحتويات | Table of Contents

### [العربية](#arabic-section)
- [نظرة عامة](#overview-ar)
- [تسجيل الدخول](#login-ar)
- [لوحة التحكم](#dashboard-ar)
- [إدارة الأجهزة](#devices-ar)
- [إدارة العملاء](#customers-ar)
- [نظام التذاكر](#tickets-ar)
- [التقارير](#reports-ar)
- [الإعدادات](#settings-ar)

### [English](#english-section)
- [Overview](#overview-en)
- [System Login](#login-en)
- [Dashboard](#dashboard-en)
- [Device Management](#devices-en)
- [Customer Management](#customers-en)
- [Ticket System](#tickets-en)
- [Reports](#reports-en)
- [Settings](#settings-en)

---

<div id="arabic-section"></div>

# القسم العربي

<div id="overview-ar"></div>

## نظرة عامة | Overview

نظام إدارة الضمان هو نظام شامل لإدارة الأجهزة والعملاء والتذاكر مع دعم كامل للغة العربية.

### المستخدمون | User Types:
- **👨‍💼 المشرف (Admin)**: صلاحيات كاملة لإدارة النظام
- **👨‍🔧 الفني (Technician)**: العمل على الأجهزة المخصصة له
- **🎧 الدعم الفني (Support)**: عرض المعلومات وإنشاء التذاكر

---

<div id="login-ar"></div>

## تسجيل الدخول | System Login

<div style="text-align: center;">
  <img src="attached_assets/image_1752770754348.png" alt="Login Screen" width="400"/>
  <p><em>شاشة تسجيل الدخول للنظام</em></p>
</div>

### خطوات تسجيل الدخول:

1. **فتح النظام**: افتح المتصفح وادخل على رابط النظام
2. **أدخل البيانات**:
   - البريد الإلكتروني
   - كلمة المرور
3. **اضغط "تسجيل الدخول"**

### حسابات التجربة المتاحة:

<div style="text-align: center;">
  <img src="attached_assets/image_1752769723682.png" alt="Demo Accounts" width="300"/>
  <p><em>حسابات التجربة المتاحة</em></p>
</div>

| النوع | البريد الإلكتروني | كلمة المرور |
|-------|------------------|-------------|
| مشرف | admin@example.com | admin123 |
| فني | tech@example.com | tech123 |
| دعم فني | support@example.com | support123 |

---

<div id="dashboard-ar"></div>

## لوحة التحكم | Dashboard

بعد تسجيل الدخول، ستظهر لوحة التحكم الرئيسية التي تحتوي على:

### العناصر الرئيسية:
- **إحصائيات سريعة**: عدد الأجهزة، العملاء، التذاكر
- **التنبيهات**: الأجهزة المتأخرة، التذاكر المتأخرة
- **الوصول السريع**: إنشاء جهاز جديد، عميل جديد
- **النشاط الأخير**: آخر التحديثات في النظام

### الشريط الجانبي:
- لوحة التحكم
- الأجهزة
- العملاء
- الموردين
- التذاكر
- التسليم
- إدارة المستخدمين
- التقارير
- الإعدادات

---

<div id="devices-ar"></div>

## إدارة الأجهزة | Device Management

### إضافة جهاز جديد:

1. **من لوحة التحكم**: اضغط "تسجيل جهاز جديد"
2. **أو من القائمة**: الأجهزة → إضافة جهاز

### معلومات الجهاز المطلوبة:
- **العميل**: اختر من القائمة أو أضف عميل جديد
- **نوع الجهاز**: Router, Switch, Access Point, إلخ
- **العلامة التجارية**: Cisco, Mikrotik, Ubiquiti, إلخ
- **الموديل**: الموديل المحدد
- **الرقم التسلسلي**: الرقم الموجود على الجهاز
- **وصف المشكلة**: المشكلة التي يواجهها العميل
- **حالة الضمان**: نشط، منتهي، ممدد
- **تاريخ الشراء**: إذا كان معروفاً
- **انتهاء الضمان**: إذا كان معروفاً
- **المورد**: اختر المورد المسؤول
- **الفني المخصص**: اختر الفني الذي سيعمل على الجهاز

### حالات الجهاز:
| الحالة | المعنى | الإجراء التالي |
|---------|--------|----------------|
| 🔍 تحت المراجعة | الجهاز قيد الفحص | تشخيص المشكلة |
| 🔧 قيد الإصلاح | يتم إصلاحه داخلياً | متابعة الإصلاح |
| ✅ جاهز للتسليم | جاهز للتسليم | إشعار العميل |
| 📤 مع المورد | عند المورد | متابعة التذكرة |
| ⏳ في انتظار القطع | في انتظار القطع | متابعة المورد |
| 🔄 في انتظار البديل | يحتاج استبدال | متابعة المورد |
| 📦 البديل جاهز | وصل الجهاز البديل | الفحص والتسليم |

---

<div id="customers-ar"></div>

## إدارة العملاء | Customer Management

### إضافة عميل جديد:

1. **من الشريط الجانبي**: اضغط "العملاء"
2. **اضغط "إضافة عميل جديد"**

### بيانات العميل المطلوبة:
- الاسم الكامل
- البريد الإلكتروني
- رقم الهاتف
- الشركة (اختياري)
- العنوان

### عرض بيانات العميل:
- معلومات الاتصال
- تاريخ الأجهزة
- التذاكر المرتبطة
- حالة الحساب

---

<div id="tickets-ar"></div>

## نظام التذاكر | Ticket System

### إنشاء تذكرة جديدة:

1. **من تفاصيل الجهاز**: اذهب إلى تبويب "تذاكر المورد"
2. **اضغط "إنشاء تذكرة جديدة"**

### بيانات التذكرة:
- **الأولوية**: عادي، متوسط، عالي
- **الموضوع**: وصف مختصر للمشكلة
- **الرسالة**: وصف مفصل للمشكلة
- **ملاحظات**: معلومات إضافية للمورد
- **المرفقات**: يمكن إرفاق ملفات حتى 10 ميجابايت

### تصنيف التذاكر حسب المدة:
- **🟢 عادي**: أقل من 3 أيام
- **🟡 تحذير**: 3-7 أيام
- **🔴 متأخر**: أكثر من 7 أيام

---

<div id="reports-ar"></div>

## التقارير | Reports

### أنواع التقارير المتاحة:

1. **📋 تقرير الأجهزة**: جميع الأجهزة مع حالاتها
2. **👥 تقرير العملاء**: قائمة العملاء مع أجهزتهم
3. **📈 تقرير الأداء**: إحصائيات الفنيين والموردين

### تصدير التقارير:

<div style="text-align: center;">
  <img src="attached_assets/image_1752766307264.png" alt="Export Reports" width="300"/>
  <p><em>سجل التحميلات</em></p>
</div>

1. **اختر التقرير**: من قائمة "التقارير"
2. **حدد الفترة الزمنية**
3. **اضغط "تصدير CSV"**
4. **تحميل الملف**: يتم تحميل الملف مباشرة

---

<div id="settings-ar"></div>

## الإعدادات | Settings

### إعدادات النظام:
- إعدادات عامة
- إدارة المستخدمين
- إعدادات الإشعارات
- نسخ احتياطي من البيانات
- تنظيف البيانات

### إدارة المستخدمين:
- إضافة مستخدم جديد
- تعديل الصلاحيات
- إلغاء تفعيل المستخدمين

---

# English Section

<div id="english-section"></div>

<div id="overview-en"></div>

## Overview

The Warranty Management System is a comprehensive solution for managing devices, customers, and tickets with full Arabic language support and multilingual interface.

### User Types:
- **👨‍💼 Admin**: Full system management permissions
- **👨‍🔧 Technician**: Work on assigned devices
- **🎧 Support**: View information and create tickets

---

<div id="login-en"></div>

## System Login

<div style="text-align: center;">
  <img src="attached_assets/image_1752770754348.png" alt="Login Screen" width="400"/>
  <p><em>System Login Screen</em></p>
</div>

### Login Steps:

1. **Open System**: Launch browser and navigate to system URL
2. **Enter Credentials**:
   - Email Address
   - Password
3. **Click "Sign In"**

### Available Demo Accounts:

<div style="text-align: center;">
  <img src="attached_assets/image_1752769723682.png" alt="Demo Accounts" width="300"/>
  <p><em>Available Demo Accounts</em></p>
</div>

| Type | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | admin123 |
| Technician | tech@example.com | tech123 |
| Support | support@example.com | support123 |

---

<div id="dashboard-en"></div>

## Dashboard

After login, the main dashboard displays:

### Key Elements:
- **Quick Statistics**: Device count, customers, tickets
- **Alerts**: Delayed devices, overdue tickets
- **Quick Access**: Create new device, new customer
- **Recent Activity**: Latest system updates

### Sidebar Navigation:
- Dashboard
- Devices
- Customers
- Vendors
- Tickets
- Deliveries
- User Management
- Reports
- Settings

---

<div id="devices-en"></div>

## Device Management

### Adding New Device:

1. **From Dashboard**: Click "Register New Device"
2. **Or from Menu**: Devices → Add Device

### Required Device Information:
- **Customer**: Select from dropdown or add new customer
- **Device Type**: Router, Switch, Access Point, etc.
- **Brand**: Cisco, Mikrotik, Ubiquiti, etc.
- **Model**: Specific model number
- **Serial Number**: Number found on device
- **Issue Description**: Problem customer is facing
- **Warranty Status**: Active, Expired, Extended
- **Purchase Date**: If known
- **Warranty Expiry**: If known
- **Vendor**: Choose responsible vendor
- **Assigned Technician**: Choose technician to work on device

### Device Status:
| Status | Meaning | Next Action |
|--------|---------|-------------|
| 🔍 Under Review | Device being inspected | Diagnose issue |
| 🔧 Repair In Progress | Being repaired internally | Continue repair |
| ✅ Repaired - Ready | Ready for delivery | Notify customer |
| 📤 Sent to Agent | With vendor | Follow up ticket |
| ⏳ Awaiting Parts | Waiting for parts | Follow up vendor |
| 🔄 Awaiting Replacement | Needs replacement | Follow up vendor |
| 📦 Replacement Ready | Replacement device arrived | Test and deliver |

---

<div id="customers-en"></div>

## Customer Management

### Adding New Customer:

1. **From Sidebar**: Click "Customers"
2. **Click "Add New Customer"**

### Required Customer Information:
- Full Name
- Email Address
- Phone Number
- Company (optional)
- Address

### Customer View:
- Contact information
- Device history
- Associated tickets
- Account status

---

<div id="tickets-en"></div>

## Ticket System

### Creating New Ticket:

1. **From Device Details**: Go to "Agent Tickets" tab
2. **Click "Create New Ticket"**

### Ticket Information:
- **Priority**: Normal, Medium, High
- **Subject**: Brief problem description
- **Message**: Detailed problem description
- **Notes**: Additional information for vendor
- **Attachments**: Files up to 10MB can be attached

### Ticket Classification by Duration:
- **🟢 Normal**: Less than 3 days
- **🟡 Warning**: 3-7 days
- **🔴 Overdue**: More than 7 days

---

<div id="reports-en"></div>

## Reports

### Available Report Types:

1. **📋 Device Report**: All devices with their status
2. **👥 Customer Report**: Customer list with their devices
3. **📈 Performance Report**: Technician and vendor statistics

### Exporting Reports:

<div style="text-align: center;">
  <img src="attached_assets/image_1752766307264.png" alt="Export Reports" width="300"/>
  <p><em>Download History</em></p>
</div>

1. **Choose Report**: From "Reports" menu
2. **Select Time Period**
3. **Click "Export CSV"**
4. **Download File**: File downloads immediately

---

<div id="settings-en"></div>

## Settings

### System Settings:
- General Settings
- User Management
- Notification Settings
- Data Backup
- Data Cleanup

### User Management:
- Add new user
- Modify permissions
- Deactivate users

---

## نصائح للاستخدام الفعال | Tips for Effective Usage

### للكفاءة | For Efficiency:
- **استخدم البحث العام** في أعلى الصفحة للعثور على أي شيء بسرعة
- **اضغط على الأرقام** في لوحة التحكم للانتقال المباشر
- **استخدم "الأجهزة المخصصة لي"** (للفنيين) لرؤية مهامك فقط

### للجودة | For Quality:
- **اكتب ملاحظات واضحة** في كل خطوة
- **حدث الحالة فوراً** عند التقدم
- **أرفق صور** للأجهزة المعقدة

### للمتابعة | For Follow-up:
- **راقب التنبيهات** في الشريط الجانبي
- **تعامل مع الأجهزة المتأخرة** (+10 أيام) أولاً
- **استخدم التذاكر** للتواصل مع الموردين

---

## الدعم الفني | Technical Support

### لحل المشاكل التقنية | For Technical Issues:
- **إعادة تسجيل الدخول** أولاً
- **مسح ذاكرة التخزين المؤقت** للمتصفح
- **جرب متصفح مختلف**
- **اتصل بالمشرف** للدعم المتقدم

### للتدريب | For Training:
- **راجع هذا الدليل** للأساسيات
- **اقرأ دليل المستخدم الكامل** للتفاصيل
- **اسأل زميل** للمساعدة العملية
- **اتصل بالمشرف** للتدريب الرسمي

---

## الخلاصة | Conclusion

هذا الدليل يوفر نظرة شاملة على نظام إدارة الضمان بالصور التوضيحية. للحصول على أفضل النتائج، اتبع الخطوات المذكورة وارجع إلى هذا الدليل عند الحاجة.

This guide provides a comprehensive overview of the Warranty Management System with illustrative images. For best results, follow the mentioned steps and refer to this guide when needed.

---

*آخر تحديث: 18 يوليو 2025 | Last Updated: July 18, 2025*