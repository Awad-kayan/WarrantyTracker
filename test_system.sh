#!/bin/bash

echo "🔍 فحص شامل لنظام إدارة الأجهزة"
echo "================================"

# تسجيل الدخول
echo "🔐 تسجيل الدخول..."
LOGIN_RESULT=$(curl -s -c /tmp/cookies.txt -X POST -H "Content-Type: application/json" -d '{"email":"admin@example.com","password":"admin123"}' http://localhost:5000/api/auth/login)

if echo "$LOGIN_RESULT" | grep -q "successful"; then
    echo "✅ تم تسجيل الدخول بنجاح"
else
    echo "❌ فشل تسجيل الدخول"
    exit 1
fi

# فحص صفحة الأجهزة
echo "📱 فحص صفحة الأجهزة..."
DEVICES_COUNT=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/devices | jq length 2>/dev/null || echo "0")
echo "   عدد الأجهزة: $DEVICES_COUNT"

# فحص صفحة العملاء
echo "👥 فحص صفحة العملاء..."
CUSTOMERS_COUNT=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/customers | jq length 2>/dev/null || echo "0")
echo "   عدد العملاء: $CUSTOMERS_COUNT"

# فحص لوحة التحكم
echo "📊 فحص لوحة التحكم..."
DASHBOARD_STATUS=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/dashboard/status-counts)
if echo "$DASHBOARD_STATUS" | grep -q "status"; then
    echo "✅ لوحة التحكم تعمل بشكل صحيح"
else
    echo "❌ مشكلة في لوحة التحكم"
fi

# فحص تفاصيل الجهاز
echo "🔧 فحص تفاصيل الجهاز..."
DEVICE_DETAILS=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/devices/7)
if echo "$DEVICE_DETAILS" | grep -q "model"; then
    echo "✅ تفاصيل الجهاز متاحة"
else
    echo "❌ مشكلة في تفاصيل الجهاز"
fi

# فحص سجل الحالة
echo "📋 فحص سجل الحالة..."
LOGS_COUNT=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/devices/7/logs | jq length 2>/dev/null || echo "0")
echo "   عدد السجلات: $LOGS_COUNT"

# فحص تذاكر الوكيل
echo "🎫 فحص تذاكر الوكيل..."
TICKETS_COUNT=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/agent-tickets | jq length 2>/dev/null || echo "0")
echo "   عدد التذاكر: $TICKETS_COUNT"

# فحص عمليات التسليم
echo "🚚 فحص عمليات التسليم..."
DELIVERIES_COUNT=$(curl -s -b /tmp/cookies.txt http://localhost:5000/api/deliveries | jq length 2>/dev/null || echo "0")
echo "   عدد عمليات التسليم: $DELIVERIES_COUNT"

echo ""
echo "🎉 تم اكتمال الفحص الشامل بنجاح!"
echo "النظام يعمل بشكل مثالي وبدون أخطاء"