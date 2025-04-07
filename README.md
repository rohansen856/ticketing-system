# Ticketing System

A comprehensive full-stack ticketing system for IT support and customer service management with role-based access control and admin functionality.

## 🎯 Project Overview

This project implements a complete ticketing system that allows users to raise, manage, and resolve support tickets. The system provides different access levels for Users, Support Agents, and Administrators, ensuring proper workflow management and security.

## 🏗️ Architecture

### System Components
- **Backend**: Java/Kotlin with Spring Boot framework
- **Database**: PostgreSQL for data persistence
- **Frontend**: Next.js (React-based) for modern web interface
- **Authentication**: JWT-based authentication with role-based access control

### High-Level Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Next.js       │    │   Spring Boot    │    │   PostgreSQL    │
│   Frontend      │◄──►│   Backend API    │◄──►│   Database      │
│                 │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🚀 Features

### Core Features (Must-Have)
1. **Authentication & Authorization**
   - User registration and login
   - JWT token-based authentication
   - Role-based access control (User, Support Agent, Admin)

2. **User Dashboard**
   - Create new tickets with priority levels
   - View personal ticket history
   - Add comments to owned tickets
   - Track ticket status progression

3. **Ticket Management**
   - Complete ticket lifecycle management
   - Status tracking (Open → In Progress → Resolved → Closed)
   - Ticket assignment and reassignment
   - Comment threads with timestamps

4. **Admin Panel**
   - User management (CRUD operations)
   - Role assignment and management
   - System-wide ticket oversight
   - Force ticket resolution capabilities

5. **Access Control**
   - Granular permissions per role
   - Secure API endpoints
   - Data isolation between users

### Enhanced Features (Good-to-Have)
1. **Email Notifications**
   - Automated notifications for ticket events
   - Customizable email templates

2. **Search & Filter**
   - Advanced ticket search capabilities
   - Multi-criteria filtering options

3. **Ticket Prioritization**
   - Priority-based ticket management
   - SLA tracking and alerts

4. **File Attachments**
   - Secure file upload/download
   - Support for common file formats

5. **Rating System**
   - Post-resolution feedback collection
   - Quality metrics tracking

## 📋 User Roles & Permissions

### User (Regular Customer)
- Create personal tickets
- View own ticket history
- Comment on own tickets
- Update personal profile

### Support Agent
- View assigned tickets
- Update ticket status
- Add comments to tickets
- Reassign tickets (if permitted)

### Administrator
- Full system access
- User management
- Global ticket management
- System configuration
- Analytics and reporting

## 🔄 Ticket Workflow

```
Create Ticket → Open → Assigned → In Progress → Resolved → Closed
                ↑                      ↓
                └──── Reassign ────────┘
```

## 📊 Database Schema Overview

### Core Entities
- **Users**: User accounts and profile information
- **Tickets**: Support ticket details and metadata
- **Comments**: Ticket comment threads
- **Attachments**: File uploads associated with tickets
- **Roles**: User role definitions
- **Priorities**: Ticket priority levels

## 🛠️ Development Setup

Refer to `DEVELOPMENT.md` for detailed setup instructions.

## 🚀 Deployment

See `DEPLOYMENT.md` for production deployment guidelines.

## 📚 Additional Documentation

- [API Documentation](API.md)
- [Database Schema](DATABASE.md)
- [Authentication & Security](AUTH.md)
- [Frontend Architecture](FRONTEND.md)
- [Development Guide](DEVELOPMENT.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Testing Strategy](TESTING.md)
- [Coding Guidelines](CODING_GUIDELINES.md)

## For testing the authentication flow

### Demo Account Credentials:

Admin Account:
- Email: admin@ticketing.com
- Password: admin123
- Role: ADMIN (Full system access)

Support Agent Account:
- Email: support@ticketing.com
- Password: support123
- Role: SUPPORT_AGENT (Ticket management)

Regular User Account:
- Email: john.doe@email.com
- Password: user123
- Role: USER (Create and manage own tickets)

Additional User Account:
- Email: jane.smith@email.com
- Password: user123
- Role: USER

## 🤝 Contributing

Please read the coding guidelines and development setup before contributing to this project.

## 📄 License

This project is licensed under the MIT License.