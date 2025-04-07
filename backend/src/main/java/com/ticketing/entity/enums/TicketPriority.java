package com.ticketing.entity.enums;

/**
 * Ticket priority levels for managing support request urgency.
 * 
 * Used for:
 * - Queue management and sorting
 * - SLA compliance tracking
 * - Resource allocation decisions
 * - Escalation workflows
 */
public enum TicketPriority {
    /**
     * Low priority - non-urgent requests.
     * - Minor issues or questions
     * - Feature requests
     * - Documentation updates
     * - SLA: 7 business days
     */
    LOW,

    /**
     * Medium priority - standard requests.
     * - Regular support issues
     * - Non-critical bugs
     * - Standard configuration changes
     * - SLA: 3 business days
     */
    MEDIUM,

    /**
     * High priority - important issues.
     * - Issues affecting multiple users
     * - Performance problems
     * - Security concerns (non-critical)
     * - SLA: 1 business day
     */
    HIGH,

    /**
     * Urgent priority - critical issues requiring immediate attention.
     * - System outages
     * - Security vulnerabilities
     * - Data loss scenarios
     * - Issues blocking business operations
     * - SLA: 2 hours
     */
    URGENT;

    /**
     * Get priority level as integer for sorting (higher number = higher priority).
     * @return priority weight
     */
    public int getWeight() {
        return switch (this) {
            case LOW -> 1;
            case MEDIUM -> 2;
            case HIGH -> 3;
            case URGENT -> 4;
        };
    }

    /**
     * Get SLA response time in hours for this priority.
     * @return hours until response required
     */
    public int getSlaHours() {
        return switch (this) {
            case LOW -> 168;    // 7 days
            case MEDIUM -> 72;   // 3 days
            case HIGH -> 24;     // 1 day
            case URGENT -> 2;    // 2 hours
        };
    }
}