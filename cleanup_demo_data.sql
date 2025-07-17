-- سكريبت تنظيف البيانات التجريبية
-- Data Cleanup Script for Demo Data
-- يجب تشغيل هذا السكريبت بعد النشر لإزالة البيانات التجريبية

-- تحذير: تأكد من وجود نسخة احتياطية قبل تشغيل هذا السكريبت
-- WARNING: Make sure you have a backup before running this script

BEGIN;

-- 1. حذف المستخدمين التجريبيين
-- Delete demo users
DELETE FROM users WHERE 
  email LIKE '%demo%' OR 
  email LIKE '%test%' OR 
  email LIKE '%example%' OR
  email = 'admin@demo.com' OR
  email = 'tech@example.com' OR
  email = 'support@example.com' OR
  email = 'gjj@gmail.com' OR
  email = 'test@example.com' OR
  email = 'GFD@gmail.com' OR
  email = 'technician@test.com' OR
  email = 'newuser@test.com' OR
  id = 'mock-user-id' OR
  id = 'user_technician_1752259887779' OR
  id = 'user_admin_demo';

-- 2. حذف الأجهزة التجريبية (اختياري - احذف حسب الحاجة)
-- Delete demo devices (optional - remove as needed)
-- DELETE FROM devices WHERE 
--   serial_number LIKE 'DEMO%' OR
--   serial_number LIKE 'TEST%' OR
--   model LIKE '%Demo%' OR
--   model LIKE '%Test%';

-- 3. حذف العملاء التجريبيين (اختياري)
-- Delete demo customers (optional)
-- DELETE FROM customers WHERE 
--   name LIKE '%Demo%' OR
--   name LIKE '%Test%' OR
--   email LIKE '%demo%' OR
--   email LIKE '%test%' OR
--   email LIKE '%example%';

-- 4. حذف المورِّدين التجريبيين (اختياري)
-- Delete demo vendors (optional)
-- DELETE FROM vendors WHERE 
--   name LIKE '%Demo%' OR
--   name LIKE '%Test%' OR
--   contact_email LIKE '%demo%' OR
--   contact_email LIKE '%test%' OR
--   contact_email LIKE '%example%';

-- 5. حذف تذاكر الوكلاء التجريبية (اختياري)
-- Delete demo agent tickets (optional)
-- DELETE FROM agent_tickets WHERE 
--   subject LIKE '%Demo%' OR
--   subject LIKE '%Test%' OR
--   message LIKE '%demo%' OR
--   message LIKE '%test%';

-- 6. حذف التسليمات التجريبية (اختياري)
-- Delete demo deliveries (optional)
-- DELETE FROM deliveries WHERE 
--   recipient_name LIKE '%Demo%' OR
--   recipient_name LIKE '%Test%' OR
--   notes LIKE '%demo%' OR
--   notes LIKE '%test%';

-- 7. حذف الملاحظات الداخلية التجريبية (اختياري)
-- Delete demo internal notes (optional)
-- DELETE FROM internal_notes WHERE 
--   content LIKE '%Demo%' OR
--   content LIKE '%Test%' OR
--   content LIKE '%demo%' OR
--   content LIKE '%test%';

-- 8. حذف سجلات الحالة التجريبية (اختياري)
-- Delete demo status logs (optional)
-- DELETE FROM status_logs WHERE 
--   notes LIKE '%Demo%' OR
--   notes LIKE '%Test%' OR
--   notes LIKE '%demo%' OR
--   notes LIKE '%test%';

-- 9. حذف تذاكر النظام التجريبية (اختياري)
-- Delete demo system tickets (optional)
-- DELETE FROM tickets WHERE 
--   subject LIKE '%Demo%' OR
--   subject LIKE '%Test%' OR
--   description LIKE '%demo%' OR
--   description LIKE '%test%';

-- 10. إعادة تعيين تسلسل الهوية (اختياري)
-- Reset identity sequences (optional)
-- SELECT setval('users_id_seq', COALESCE(MAX(id), 1)) FROM users;
-- SELECT setval('devices_id_seq', COALESCE(MAX(id), 1)) FROM devices;
-- SELECT setval('customers_id_seq', COALESCE(MAX(id), 1)) FROM customers;

-- عرض إحصائيات ما بعد التنظيف
-- Show post-cleanup statistics
SELECT 
  'Users' as table_name, 
  COUNT(*) as remaining_records 
FROM users

UNION ALL

SELECT 
  'Devices' as table_name, 
  COUNT(*) as remaining_records 
FROM devices

UNION ALL

SELECT 
  'Customers' as table_name, 
  COUNT(*) as remaining_records 
FROM customers

UNION ALL

SELECT 
  'Vendors' as table_name, 
  COUNT(*) as remaining_records 
FROM vendors

UNION ALL

SELECT 
  'Agent Tickets' as table_name, 
  COUNT(*) as remaining_records 
FROM agent_tickets

UNION ALL

SELECT 
  'Deliveries' as table_name, 
  COUNT(*) as remaining_records 
FROM deliveries;

COMMIT;

-- ملاحظات مهمة:
-- Important Notes:
-- 1. تأكد من وجود مستخدم admin واحد على الأقل قبل تشغيل هذا السكريبت
-- 2. قم بعمل نسخة احتياطية من قاعدة البيانات قبل التنظيف
-- 3. اختبر النظام بعد التنظيف للتأكد من عمله بشكل صحيح
-- 4. يمكنك إلغاء التعليق عن الأسطر حسب احتياجاتك

-- 1. Make sure you have at least one admin user before running this script
-- 2. Create a database backup before cleanup
-- 3. Test the system after cleanup to ensure it works correctly
-- 4. You can uncomment lines as needed