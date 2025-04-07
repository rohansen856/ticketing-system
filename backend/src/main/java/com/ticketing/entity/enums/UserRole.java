package com.ticketing.entity.enums;

/**
 * User roles in the ticketing system with hierarchical permissions.
 * 
 * Role hierarchy (higher roles inherit lower role permissions):
 * ADMIN > SUPPORT_AGENT > USER
 */
public enum UserRole {
    /**
     * Regular users who can create and manage their own tickets.
     * Permissions:
     * - Create tickets
     * - View own tickets
     * - Comment on own tickets
     * - Update personal profile
     */
    USER,

    /**
     * Support agents who can handle tickets assigned to them.
     * Inherits USER permissions plus:
     * - View assigned tickets
     * - Update ticket status
     * - Comment on assigned tickets
     * - Reassign tickets (if permitted)
     * - View basic system statistics
     */
    SUPPORT_AGENT,

    /**
     * System administrators with full access.
     * Inherits all permissions plus:
     * - User management (create, update, delete, assign roles)
     * - View all tickets system-wide
     * - Override any ticket operation
     * - System configuration
     * - Access admin panel and analytics
     * - Force close/resolve tickets
     */
    ADMIN
}