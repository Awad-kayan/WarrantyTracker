#!/bin/bash

# Test script for API endpoints
BASE_URL="http://localhost:5000"

echo "Testing API endpoints..."

# Test 1: Create an API key (requires admin authentication)
echo "Creating API key..."
curl -X POST "$BASE_URL/api/admin/api-keys" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test API Key",
    "permissions": ["devices:read", "devices:write", "tickets:read"]
  }' \
  --cookie-jar cookies.txt

echo -e "\n\n"

# Test 2: List API keys
echo "Listing API keys..."
curl -X GET "$BASE_URL/api/admin/api-keys" \
  --cookie cookies.txt

echo -e "\n\n"

# Test 3: Get system settings
echo "Getting system settings..."
curl -X GET "$BASE_URL/api/admin/system-settings" \
  --cookie cookies.txt

echo -e "\n\n"

# Test 4: Update system settings
echo "Updating system settings..."
curl -X PATCH "$BASE_URL/api/admin/system-settings" \
  -H "Content-Type: application/json" \
  -d '{
    "primaryColor": "#ff5722",
    "accentColor": "#2196f3",
    "showLogoInHeader": true
  }' \
  --cookie cookies.txt

echo -e "\n\n"

# Test 5: Test external API endpoints (requires API key)
echo "Testing external API endpoints..."
echo "Note: Replace 'YOUR_API_KEY' with actual API key from creation response"

# Example API key usage
# curl -X GET "$BASE_URL/api/external/devices" \
#   -H "Authorization: Bearer YOUR_API_KEY"

echo "API tests completed."