-- Sample data for testing and development
-- This migration inserts initial users and sample tickets

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, first_name, last_name, role, is_active) 
VALUES (
    'admin', 
    'admin@ticketing.com', 
    '$2a$12$LQvNlPVLmPm/WcHhNO7A/OB7ZbL7Q7Qp1hRz3XZiG5q3.a4fWqXmy', 
    'System', 
    'Administrator', 
    'ADMIN', 
    true
);

-- Insert sample support agent (password: support123)
INSERT INTO users (username, email, password_hash, first_name, last_name, role, is_active) 
VALUES (
    'support', 
    'support@ticketing.com', 
    '$2a$12$LQvNlPVLmPm/WcHhNO7A/OB7ZbL7Q7Qp1hRz3XZiG5q3.a4fWqXmy', 
    'Support', 
    'Agent', 
    'SUPPORT_AGENT', 
    true
);

-- Insert sample regular user (password: user123)
INSERT INTO users (username, email, password_hash, first_name, last_name, role, is_active) 
VALUES (
    'johndoe', 
    'john.doe@email.com', 
    '$2a$12$LQvNlPVLmPm/WcHhNO7A/OB7ZbL7Q7Qp1hRz3XZiG5q3.a4fWqXmy', 
    'John', 
    'Doe', 
    'USER', 
    true
);

-- Insert sample user 2 (password: user123)
INSERT INTO users (username, email, password_hash, first_name, last_name, role, is_active) 
VALUES (
    'janesmith', 
    'jane.smith@email.com', 
    '$2a$12$LQvNlPVLmPm/WcHhNO7A/OB7ZbL7Q7Qp1hRz3XZiG5q3.a4fWqXmy', 
    'Jane', 
    'Smith', 
    'USER', 
    true
);

-- Insert sample tickets
INSERT INTO tickets (title, description, status, priority, created_by_id, assigned_to_id) 
VALUES (
    'Login Issues', 
    'Unable to login to the application. Keep getting "Invalid credentials" error.',
    'OPEN',
    'HIGH',
    3, -- johndoe
    2  -- support agent
);

INSERT INTO tickets (title, description, status, priority, created_by_id) 
VALUES (
    'Feature Request: Dark Mode', 
    'It would be great to have a dark mode option in the application for better user experience during night time usage.',
    'OPEN',
    'LOW',
    3 -- johndoe
);

INSERT INTO tickets (title, description, status, priority, created_by_id, assigned_to_id) 
VALUES (
    'Performance Issue', 
    'The application is running very slowly, especially when loading the dashboard page.',
    'IN_PROGRESS',
    'MEDIUM',
    4, -- janesmith
    2  -- support agent
);

-- Insert sample comments
INSERT INTO ticket_comments (ticket_id, author_id, content, is_internal) 
VALUES (
    1, 
    2, -- support agent
    'I''ve received your login issue report. Let me investigate this for you.',
    false
);

INSERT INTO ticket_comments (ticket_id, author_id, content, is_internal) 
VALUES (
    1, 
    3, -- johndoe
    'Thank you! I''ve tried resetting my password but the issue persists.',
    false
);

INSERT INTO ticket_comments (ticket_id, author_id, content, is_internal) 
VALUES (
    3, 
    2, -- support agent
    'Investigating performance issues. Checking server logs and database queries.',
    true
);

-- Insert sample history entries
INSERT INTO ticket_history (ticket_id, action, new_value, changed_by_id, description) 
VALUES (
    1, 
    'CREATED', 
    'OPEN', 
    3, 
    'Ticket created with priority HIGH'
);

INSERT INTO ticket_history (ticket_id, action, old_value, new_value, changed_by_id, description) 
VALUES (
    1, 
    'ASSIGNED', 
    null, 
    'support', 
    2, 
    'Ticket assigned to Support Agent'
);

INSERT INTO ticket_history (ticket_id, action, new_value, changed_by_id, description) 
VALUES (
    2, 
    'CREATED', 
    'OPEN', 
    3, 
    'Ticket created with priority LOW'
);

INSERT INTO ticket_history (ticket_id, action, old_value, new_value, changed_by_id, description) 
VALUES (
    3, 
    'STATUS_CHANGED', 
    'OPEN', 
    'IN_PROGRESS', 
    2, 
    'Status changed from OPEN to IN_PROGRESS'
);