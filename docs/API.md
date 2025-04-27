# API Documentation

## Base URL
```
http://localhost:8080/api/v1
```

## Authentication

All API endpoints (except login and registration) require JWT authentication via the `Authorization` header:
```
Authorization: Bearer <jwt_token>
```

## Response Format

### Success Response
```json
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation completed successfully"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": "Additional error details"
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Authentication Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "firstName": "string",
  "lastName": "string"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "johndoe",
      "email": "john@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "USER"
    },
    "token": "jwt_token_here"
  }
}
```

### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "johndoe",
      "email": "john@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "USER"
    },
    "token": "jwt_token_here"
  }
}
```

### POST /auth/logout
Invalidate current JWT token.

**Headers:** Authorization: Bearer <token>

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

## Ticket Endpoints

### GET /tickets
Get tickets based on user role.
- **Users**: Only their own tickets
- **Support Agents**: Assigned tickets
- **Admins**: All tickets

**Query Parameters:**
- `page` (optional): Page number (default: 0)
- `size` (optional): Page size (default: 10)
- `status` (optional): Filter by status
- `priority` (optional): Filter by priority
- `search` (optional): Search in title and description

**Response:**
```json
{
  "success": true,
  "data": {
    "tickets": [
      {
        "id": 1,
        "title": "Login issue",
        "description": "Cannot login to application",
        "status": "OPEN",
        "priority": "HIGH",
        "createdBy": {
          "id": 1,
          "username": "johndoe"
        },
        "assignedTo": {
          "id": 2,
          "username": "support_agent"
        },
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 0,
      "size": 10,
      "totalElements": 25,
      "totalPages": 3
    }
  }
}
```

### GET /tickets/{id}
Get specific ticket details.

**Response:**
```json
{
  "success": true,
  "data": {
    "ticket": {
      "id": 1,
      "title": "Login issue",
      "description": "Cannot login to application",
      "status": "OPEN",
      "priority": "HIGH",
      "createdBy": {
        "id": 1,
        "username": "johndoe",
        "email": "john@example.com"
      },
      "assignedTo": {
        "id": 2,
        "username": "support_agent",
        "email": "support@example.com"
      },
      "comments": [
        {
          "id": 1,
          "content": "Looking into this issue",
          "author": {
            "id": 2,
            "username": "support_agent"
          },
          "createdAt": "2024-01-01T01:00:00Z"
        }
      ],
      "attachments": [
        {
          "id": 1,
          "filename": "screenshot.png",
          "url": "/api/v1/attachments/1",
          "uploadedBy": {
            "id": 1,
            "username": "johndoe"
          },
          "uploadedAt": "2024-01-01T00:30:00Z"
        }
      ],
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T01:00:00Z"
    }
  }
}
```

### POST /tickets
Create a new ticket.

**Request Body:**
```json
{
  "title": "string",
  "description": "string",
  "priority": "LOW|MEDIUM|HIGH|URGENT"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "ticket": {
      "id": 1,
      "title": "New ticket",
      "description": "Ticket description",
      "status": "OPEN",
      "priority": "MEDIUM",
      "createdBy": {
        "id": 1,
        "username": "johndoe"
      },
      "assignedTo": null,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

### PUT /tickets/{id}
Update ticket (title, description, priority).
Only available to ticket owner and admins.

**Request Body:**
```json
{
  "title": "string (optional)",
  "description": "string (optional)",
  "priority": "LOW|MEDIUM|HIGH|URGENT (optional)"
}
```

### PUT /tickets/{id}/status
Update ticket status.
Available to assigned agent, admins, and ticket owner (limited transitions).

**Request Body:**
```json
{
  "status": "OPEN|IN_PROGRESS|RESOLVED|CLOSED",
  "comment": "string (optional)"
}
```

### PUT /tickets/{id}/assign
Assign ticket to support agent.
Only available to admins and support agents.

**Request Body:**
```json
{
  "assigneeId": 2
}
```

### POST /tickets/{id}/comments
Add comment to ticket.

**Request Body:**
```json
{
  "content": "string"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "comment": {
      "id": 1,
      "content": "Comment content",
      "author": {
        "id": 1,
        "username": "johndoe"
      },
      "createdAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

### POST /tickets/{id}/attachments
Upload file attachment to ticket.

**Request:** Multipart form data
- `file`: File to upload

**Response:**
```json
{
  "success": true,
  "data": {
    "attachment": {
      "id": 1,
      "filename": "screenshot.png",
      "url": "/api/v1/attachments/1",
      "uploadedBy": {
        "id": 1,
        "username": "johndoe"
      },
      "uploadedAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

### POST /tickets/{id}/rate
Rate ticket resolution (after ticket is closed).

**Request Body:**
```json
{
  "rating": 5,
  "feedback": "string (optional)"
}
```

## User Management Endpoints (Admin Only)

### GET /admin/users
Get all users with pagination.

**Query Parameters:**
- `page` (optional): Page number
- `size` (optional): Page size
- `search` (optional): Search username or email

### POST /admin/users
Create new user.

**Request Body:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "firstName": "string",
  "lastName": "string",
  "role": "USER|SUPPORT_AGENT|ADMIN"
}
```

### PUT /admin/users/{id}
Update user details.

### PUT /admin/users/{id}/role
Change user role.

**Request Body:**
```json
{
  "role": "USER|SUPPORT_AGENT|ADMIN"
}
```

### DELETE /admin/users/{id}
Deactivate user account.

## Statistics Endpoints

### GET /admin/stats/dashboard
Get admin dashboard statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTickets": 150,
    "openTickets": 25,
    "inProgressTickets": 30,
    "resolvedTickets": 80,
    "closedTickets": 15,
    "totalUsers": 50,
    "activeUsers": 45,
    "avgResolutionTime": 24.5
  }
}
```

### GET /stats/user
Get user-specific statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTickets": 10,
    "openTickets": 2,
    "resolvedTickets": 7,
    "closedTickets": 1,
    "avgResponseTime": 4.2
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `AUTH_001` | Invalid credentials |
| `AUTH_002` | Token expired |
| `AUTH_003` | Insufficient permissions |
| `TICKET_001` | Ticket not found |
| `TICKET_002` | Invalid status transition |
| `TICKET_003` | Cannot modify ticket |
| `USER_001` | User not found |
| `USER_002` | Username already exists |
| `FILE_001` | File upload failed |
| `FILE_002` | Invalid file format |
| `VALIDATION_001` | Invalid request data |

## Rate Limiting

- Authentication endpoints: 5 requests per minute per IP
- General API endpoints: 100 requests per minute per user
- File upload endpoints: 10 requests per minute per user

## File Upload Specifications

- Maximum file size: 10MB
- Allowed formats: PDF, DOC, DOCX, TXT, PNG, JPG, JPEG, GIF
- Files are stored securely and accessed via signed URLs
- Virus scanning performed on all uploads