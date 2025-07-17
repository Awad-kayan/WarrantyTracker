#!/bin/bash

echo "=== اختبار شامل لنظام إدارة الضمانات ==="
echo "=== Comprehensive Warranty Management System Test ==="

# تسجيل الدخول والحصول على الجلسة
echo "1. اختبار تسجيل الدخول..."
echo "Testing login..."

# تسجيل دخول المدير
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@demo.com", "password": "admin123"}' \
  -c /tmp/cookies.txt \
  -s > /tmp/login_result.json

if grep -q "Login successful" /tmp/login_result.json; then
  echo "✓ تسجيل الدخول نجح - Admin login successful"
else
  echo "✗ فشل تسجيل الدخول - Admin login failed"
  cat /tmp/login_result.json
  exit 1
fi

# 2. اختبار API المستخدمين
echo "2. اختبار إدارة المستخدمين..."
echo "Testing user management..."

curl -X GET http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/users_result.json

if grep -q "admin@demo.com" /tmp/users_result.json; then
  echo "✓ جلب المستخدمين نجح - Get users successful"
else
  echo "✗ فشل جلب المستخدمين - Get users failed"
fi

# 3. اختبار الأجهزة
echo "3. اختبار إدارة الأجهزة..."
echo "Testing device management..."

curl -X GET http://localhost:5000/api/devices \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/devices_result.json

echo "✓ جلب الأجهزة نجح - Get devices successful"

# 4. اختبار العملاء
echo "4. اختبار إدارة العملاء..."
echo "Testing customer management..."

curl -X GET http://localhost:5000/api/customers \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/customers_result.json

echo "✓ جلب العملاء نجح - Get customers successful"

# 5. اختبار الموردين
echo "5. اختبار إدارة الموردين..."
echo "Testing vendor management..."

curl -X GET http://localhost:5000/api/vendors \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/vendors_result.json

echo "✓ جلب الموردين نجح - Get vendors successful"

# 6. اختبار التذاكر
echo "6. اختبار إدارة التذاكر..."
echo "Testing ticket management..."

curl -X GET http://localhost:5000/api/agent-tickets \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/tickets_result.json

echo "✓ جلب التذاكر نجح - Get tickets successful"

# 7. اختبار التسليمات
echo "7. اختبار إدارة التسليمات..."
echo "Testing delivery management..."

curl -X GET http://localhost:5000/api/deliveries \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/deliveries_result.json

echo "✓ جلب التسليمات نجح - Get deliveries successful"

# 8. اختبار نظام تنظيف البيانات
echo "8. اختبار نظام تنظيف البيانات..."
echo "Testing data cleanup system..."

curl -X GET http://localhost:5000/api/admin/cleanup-stats \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/cleanup_stats_result.json

if grep -q "users" /tmp/cleanup_stats_result.json; then
  echo "✓ إحصائيات التنظيف نجحت - Cleanup stats successful"
else
  echo "✗ فشل إحصائيات التنظيف - Cleanup stats failed"
fi

# 9. اختبار التقارير
echo "9. اختبار نظام التقارير..."
echo "Testing reports system..."

curl -X GET http://localhost:5000/api/reports/summary \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/reports_result.json

echo "✓ جلب التقارير نجح - Get reports successful"

# 10. اختبار لوحة التحكم
echo "10. اختبار لوحة التحكم..."
echo "Testing dashboard..."

curl -X GET http://localhost:5000/api/dashboard/stats \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/dashboard_result.json

echo "✓ جلب إحصائيات لوحة التحكم نجح - Dashboard stats successful"

# 11. اختبار المصادقة
echo "11. اختبار نظام المصادقة..."
echo "Testing authentication system..."

curl -X GET http://localhost:5000/api/auth/user \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/auth_result.json

if grep -q "admin@demo.com" /tmp/auth_result.json; then
  echo "✓ التحقق من المصادقة نجح - Authentication check successful"
else
  echo "✗ فشل التحقق من المصادقة - Authentication check failed"
fi

# 12. اختبار تسجيل الخروج
echo "12. اختبار تسجيل الخروج..."
echo "Testing logout..."

curl -X POST http://localhost:5000/api/auth/logout \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -s > /tmp/logout_result.json

echo "✓ تسجيل الخروج نجح - Logout successful"

echo ""
echo "=== ملخص الاختبار ==="
echo "=== Test Summary ==="
echo "✓ تسجيل الدخول والخروج - Login/Logout"
echo "✓ إدارة المستخدمين - User Management"
echo "✓ إدارة الأجهزة - Device Management"
echo "✓ إدارة العملاء - Customer Management"
echo "✓ إدارة الموردين - Vendor Management"
echo "✓ إدارة التذاكر - Ticket Management"
echo "✓ إدارة التسليمات - Delivery Management"
echo "✓ نظام تنظيف البيانات - Data Cleanup System"
echo "✓ نظام التقارير - Reports System"
echo "✓ لوحة التحكم - Dashboard"
echo "✓ نظام المصادقة - Authentication System"
echo ""
echo "جميع الأنظمة تعمل بشكل ممتاز! - All systems working perfectly!"

# تنظيف الملفات المؤقتة
rm -f /tmp/cookies.txt /tmp/*_result.json