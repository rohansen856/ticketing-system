# Database Schema Documentation

## Overview

This document outlines the PostgreSQL database schema for the Ticketing System. The schema is designed to support multi-tenant ticket management with role-based access control.

## Database Configuration

- **Database Engine**: PostgreSQL 15+
- **Connection Pool**: HikariCP
- **Migration Tool**: Flyway
- **ORM**: Spring Data JPA with Hibernate

## Schema Design Principles

1. **Normalization**: Follows 3NF to minimize redundancy
2. **Indexing**: Optimized for common query patterns
3. **Constraints**: Foreign keys and check constraints ensure data integrity
4. **Audit Trail**: Created/updated timestamps on all entities
5. **Soft Deletes**: Important entities use soft deletion

## Core Tables

### users
Stores user account information and authentication details.

```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT users_role_check CHECK (role IN ('USER', 'SUPPORT_AGENT', 'ADMIN'))
);

-- Indexes
CREATE INDEX idx_users_username ON users(username) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_active ON users(is_active) WHERE deleted_at IS NULL;
```

### tickets
Main ticket entity storing ticket information and metadata.

```sql
CREATE TABLE tickets (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(10) NOT NULL DEFAULT 'MEDIUM',
    created_by_id BIGINT NOT NULL,
    assigned_to_id BIGINT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT tickets_status_check CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    CONSTRAINT tickets_priority_check CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CONSTRAINT fk_tickets_created_by FOREIGN KEY (created_by_id) REFERENCES users(id),
    CONSTRAINT fk_tickets_assigned_to FOREIGN KEY (assigned_to_id) REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_priority ON tickets(priority);
CREATE INDEX idx_tickets_created_by ON tickets(created_by_id);
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to_id);
CREATE INDEX idx_tickets_created_at ON tickets(created_at);
CREATE INDEX idx_tickets_title_search ON tickets USING gin(to_tsvector('english', title));
CREATE INDEX idx_tickets_description_search ON tickets USING gin(to_tsvector('english', description));
```

### ticket_comments
Stores comments and communication history for tickets.

```sql
CREATE TABLE ticket_comments (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    author_id BIGINT NOT NULL,
    content TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_comments_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_comments_ticket ON ticket_comments(ticket_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_comments_author ON ticket_comments(author_id);
CREATE INDEX idx_comments_created_at ON ticket_comments(created_at);
```

### ticket_attachments
Manages file attachments associated with tickets.

```sql
CREATE TABLE ticket_attachments (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    filename VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    uploaded_by_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_attachments_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_uploader FOREIGN KEY (uploaded_by_id) REFERENCES users(id),
    CONSTRAINT attachments_file_size_check CHECK (file_size > 0 AND file_size <= 10485760) -- 10MB
);

-- Indexes
CREATE INDEX idx_attachments_ticket ON ticket_attachments(ticket_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_attachments_uploader ON ticket_attachments(uploaded_by_id);
```

### ticket_history
Audit trail for ticket status changes and important events.

```sql
CREATE TABLE ticket_history (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    changed_by_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_history_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_changer FOREIGN KEY (changed_by_id) REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_history_ticket ON ticket_history(ticket_id);
CREATE INDEX idx_history_created_at ON ticket_history(created_at);
```

### ticket_ratings
Stores user feedback and ratings for resolved tickets.

```sql
CREATE TABLE ticket_ratings (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL UNIQUE,
    rating INTEGER NOT NULL,
    feedback TEXT,
    rated_by_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_ratings_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ratings_rater FOREIGN KEY (rated_by_id) REFERENCES users(id),
    CONSTRAINT ratings_value_check CHECK (rating >= 1 AND rating <= 5)
);

-- Indexes
CREATE INDEX idx_ratings_ticket ON ticket_ratings(ticket_id);
CREATE INDEX idx_ratings_value ON ticket_ratings(rating);
```

## Support Tables

### user_sessions
Tracks active user sessions for JWT token management.

```sql
CREATE TABLE user_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_sessions_token ON user_sessions(token_hash);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);
```

### email_notifications
Queue for outbound email notifications.

```sql
CREATE TABLE email_notifications (
    id BIGSERIAL PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    email_type VARCHAR(50) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_text TEXT NOT NULL,
    body_html TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_notifications_recipient ON email_notifications(recipient_id);
CREATE INDEX idx_notifications_sent ON email_notifications(sent_at);
CREATE INDEX idx_notifications_failed ON email_notifications(failed_attempts) WHERE sent_at IS NULL;
```

## Views

### ticket_summary_view
Provides a comprehensive view of tickets with user details.

```sql
CREATE VIEW ticket_summary_view AS
SELECT 
    t.id,
    t.title,
    t.description,
    t.status,
    t.priority,
    t.created_at,
    t.updated_at,
    t.resolved_at,
    t.closed_at,
    creator.username AS created_by_username,
    creator.first_name AS created_by_first_name,
    creator.last_name AS created_by_last_name,
    assignee.username AS assigned_to_username,
    assignee.first_name AS assigned_to_first_name,
    assignee.last_name AS assigned_to_last_name,
    (SELECT COUNT(*) FROM ticket_comments tc WHERE tc.ticket_id = t.id AND tc.deleted_at IS NULL) AS comment_count,
    (SELECT COUNT(*) FROM ticket_attachments ta WHERE ta.ticket_id = t.id AND ta.deleted_at IS NULL) AS attachment_count,
    tr.rating,
    tr.feedback
FROM tickets t
LEFT JOIN users creator ON t.created_by_id = creator.id
LEFT JOIN users assignee ON t.assigned_to_id = assignee.id
LEFT JOIN ticket_ratings tr ON t.id = tr.ticket_id;
```

## Stored Procedures

### update_ticket_status
Handles ticket status updates with history tracking.

```sql
CREATE OR REPLACE FUNCTION update_ticket_status(
    p_ticket_id BIGINT,
    p_new_status VARCHAR(20),
    p_changed_by_id BIGINT,
    p_comment TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    v_old_status VARCHAR(20);
    v_current_time TIMESTAMP WITH TIME ZONE := CURRENT_TIMESTAMP;
BEGIN
    -- Get current status
    SELECT status INTO v_old_status FROM tickets WHERE id = p_ticket_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Update ticket
    UPDATE tickets 
    SET 
        status = p_new_status,
        updated_at = v_current_time,
        resolved_at = CASE WHEN p_new_status = 'RESOLVED' THEN v_current_time ELSE resolved_at END,
        closed_at = CASE WHEN p_new_status = 'CLOSED' THEN v_current_time ELSE closed_at END
    WHERE id = p_ticket_id;
    
    -- Insert history record
    INSERT INTO ticket_history (ticket_id, action, old_value, new_value, changed_by_id)
    VALUES (p_ticket_id, 'STATUS_CHANGE', v_old_status, p_new_status, p_changed_by_id);
    
    -- Add comment if provided
    IF p_comment IS NOT NULL THEN
        INSERT INTO ticket_comments (ticket_id, author_id, content)
        VALUES (p_ticket_id, p_changed_by_id, p_comment);
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;
```

## Data Migration Strategy

### Initial Data Setup

```sql
-- Create default admin user
INSERT INTO users (username, email, password_hash, first_name, last_name, role)
VALUES ('admin', 'admin@ticketing.com', '$2a$10$...', 'System', 'Administrator', 'ADMIN');

-- Create sample support agent
INSERT INTO users (username, email, password_hash, first_name, last_name, role)
VALUES ('support', 'support@ticketing.com', '$2a$10$...', 'Support', 'Agent', 'SUPPORT_AGENT');
```

## Performance Considerations

### Indexing Strategy
- Composite indexes on frequently queried column combinations
- Partial indexes on soft-deleted records
- Full-text search indexes for ticket content

### Query Optimization
- Use of prepared statements for all queries
- Connection pooling with HikariCP
- Database query monitoring and optimization

### Maintenance Tasks
- Regular VACUUM and ANALYZE operations
- Index maintenance and rebuilding
- Archive old tickets and comments

## Backup and Recovery

### Backup Strategy
- Daily full backups during low-traffic hours
- Point-in-time recovery with WAL archiving
- Cross-region backup replication for disaster recovery

### Recovery Procedures
- Automated backup verification
- Documented restoration procedures
- Regular disaster recovery testing

## Security Measures

### Database Security
- Encrypted connections (SSL/TLS)
- Principle of least privilege for database users
- Regular security updates and patches

### Data Protection
- Password hashing with bcrypt
- Sensitive data encryption at rest
- Audit logging for all data access

## Monitoring and Alerts

### Performance Monitoring
- Query execution time tracking
- Connection pool monitoring
- Disk usage and growth tracking

### Alert Thresholds
- High query execution times (>5 seconds)
- Connection pool exhaustion
- Disk space usage above 80%
- Failed backup operations