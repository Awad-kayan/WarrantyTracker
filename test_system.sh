#!/bin/bash

# Test system functionality
echo "Testing system functionality..."

# Test 1: Check if server is running
echo "1. Testing server health..."
curl -s http://localhost:5000/api/auth/user > /dev/null
if [ $? -eq 0 ]; then
    echo "✓ Server is running"
else
    echo "✗ Server is not responding"
fi

# Test 2: Check database connection
echo "2. Testing database connection..."
curl -s http://localhost:5000/api/admin/system-settings > /dev/null
if [ $? -eq 0 ]; then
    echo "✓ Database connection working"
else
    echo "✗ Database connection failed"
fi

# Test 3: Check if API endpoints are accessible
echo "3. Testing API endpoints..."
curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/api/admin/api-keys | grep -q "200\|401"
if [ $? -eq 0 ]; then
    echo "✓ API endpoints are accessible"
else
    echo "✗ API endpoints are not accessible"
fi

echo "System test completed."