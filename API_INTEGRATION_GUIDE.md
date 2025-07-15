# API Integration Guide

This guide explains how to integrate with the Device Management System API for external applications.

## Overview

The system provides RESTful API endpoints for external integration with proper authentication and authorization. The API supports device management and agent ticket operations.

## Authentication

The API uses token-based authentication with API keys. Each API key has specific permissions that control access to different resources.

### API Key Format
API keys use the format: `nsea_<64-character-hex-string>`

### Authentication Header
Include the API key in the Authorization header:
```
Authorization: Bearer nsea_your_api_key_here
```

## API Key Management

### Creating API Keys (Admin Only)
Access the API Keys page in the admin dashboard to create and manage API keys.

Available permissions:
- `devices:read` - Read device information
- `devices:write` - Create and update devices
- `tickets:read` - Read agent tickets
- `tickets:write` - Create and update agent tickets

### API Key Security
- API keys are hashed and stored securely
- Only the key prefix is displayed after creation
- Keys can be activated/deactivated as needed
- Set expiration dates for enhanced security

## API Endpoints

### Device Management

#### Get All Devices
```
GET /api/external/devices
```
**Required Permission:** `devices:read`

Query Parameters:
- `search` (optional) - Search by device model, brand, or serial number
- `status` (optional) - Filter by device status

#### Get Device by ID
```
GET /api/external/devices/{id}
```
**Required Permission:** `devices:read`

#### Create Device
```
POST /api/external/devices
```
**Required Permission:** `devices:write`

Request Body:
```json
{
  "customerId": 1,
  "model": "iPhone 13",
  "brand": "Apple",
  "serialNumber": "ABC123456",
  "issueDescription": "Screen cracked",
  "receivedDate": "2025-01-15",
  "warrantyStatus": "active"
}
```

#### Update Device
```
PATCH /api/external/devices/{id}
```
**Required Permission:** `devices:write`

### Agent Ticket Management

#### Get All Agent Tickets
```
GET /api/external/agent-tickets
```
**Required Permission:** `tickets:read`

Query Parameters:
- `deviceId` (optional) - Filter tickets by device ID

#### Get Agent Ticket by ID
```
GET /api/external/agent-tickets/{id}
```
**Required Permission:** `tickets:read`

#### Create Agent Ticket
```
POST /api/external/agent-tickets
```
**Required Permission:** `tickets:write`

Request Body:
```json
{
  "deviceId": 1,
  "subject": "Replacement request",
  "message": "Customer needs device replacement",
  "priority": "high",
  "status": "open"
}
```

#### Update Agent Ticket
```
PATCH /api/external/agent-tickets/{id}
```
**Required Permission:** `tickets:write`

## Response Format

### Success Response
```json
{
  "id": 1,
  "field1": "value1",
  "field2": "value2",
  "createdAt": "2025-01-15T12:00:00Z",
  "updatedAt": "2025-01-15T12:00:00Z"
}
```

### Error Response
```json
{
  "error": "Error Type",
  "message": "Detailed error message"
}
```

## Error Codes

- `401 Unauthorized` - Invalid or missing API key
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `400 Bad Request` - Invalid request data
- `500 Internal Server Error` - Server error

## Example Usage

### JavaScript/Node.js
```javascript
const apiKey = 'nsea_your_api_key_here';
const baseUrl = 'http://localhost:5000';

async function getDevices() {
  const response = await fetch(`${baseUrl}/api/external/devices`, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return await response.json();
}

async function createDevice(deviceData) {
  const response = await fetch(`${baseUrl}/api/external/devices`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(deviceData)
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return await response.json();
}
```

### Python
```python
import requests

api_key = 'nsea_your_api_key_here'
base_url = 'http://localhost:5000'

headers = {
    'Authorization': f'Bearer {api_key}',
    'Content-Type': 'application/json'
}

def get_devices():
    response = requests.get(f'{base_url}/api/external/devices', headers=headers)
    response.raise_for_status()
    return response.json()

def create_device(device_data):
    response = requests.post(
        f'{base_url}/api/external/devices',
        headers=headers,
        json=device_data
    )
    response.raise_for_status()
    return response.json()
```

### cURL
```bash
# Get all devices
curl -X GET "http://localhost:5000/api/external/devices" \
  -H "Authorization: Bearer nsea_your_api_key_here"

# Create a device
curl -X POST "http://localhost:5000/api/external/devices" \
  -H "Authorization: Bearer nsea_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": 1,
    "model": "iPhone 13",
    "brand": "Apple",
    "serialNumber": "ABC123456",
    "issueDescription": "Screen cracked",
    "receivedDate": "2025-01-15",
    "warrantyStatus": "active"
  }'
```

## Best Practices

1. **Secure Storage**: Store API keys securely and never commit them to version control
2. **Error Handling**: Always implement proper error handling for API calls
3. **Rate Limiting**: Implement reasonable rate limiting to avoid overwhelming the server
4. **Validation**: Validate data before sending to the API
5. **Logging**: Log API requests and responses for debugging and monitoring
6. **Permissions**: Use the minimum required permissions for each API key
7. **Expiration**: Set appropriate expiration dates for API keys

## Support

For API support and questions, contact your system administrator or check the application logs for detailed error information.