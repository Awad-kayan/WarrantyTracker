#!/bin/bash

# Test AI-Powered Predictive Maintenance Engine and Advanced Workflow Automation

echo "=== Testing AI-Powered Device Management System ==="
echo

# Login first to get session
echo "1. Logging in..."
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "admin123"}' \
  -c cookies.txt

echo -e "\n\n2. Testing AI Dashboard Overview..."
curl -s -X GET http://localhost:5000/api/ai/dashboard/overview \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n3. Testing Workflow Rules..."
curl -s -X GET http://localhost:5000/api/ai/workflow/rules \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n4. Creating Default Workflow Rules..."
curl -s -X POST http://localhost:5000/api/ai/workflow/create-defaults \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n5. Testing Workflow Rules After Creation..."
curl -s -X GET http://localhost:5000/api/ai/workflow/rules \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n6. Testing Bulk Health Analysis (empty array)..."
curl -s -X POST http://localhost:5000/api/ai/predictive/bulk-health-analysis \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"deviceIds": []}' | jq .

echo -e "\n\n7. Testing Device Health for Device ID 1..."
curl -s -X GET http://localhost:5000/api/ai/predictive/device-health/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n8. Testing Device Alerts for Device ID 1..."
curl -s -X GET http://localhost:5000/api/ai/predictive/alerts/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n9. Testing Generate Predictive Alerts for Device ID 1..."
curl -s -X POST http://localhost:5000/api/ai/predictive/generate-alerts/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq .

echo -e "\n\n=== AI System Test Complete ==="