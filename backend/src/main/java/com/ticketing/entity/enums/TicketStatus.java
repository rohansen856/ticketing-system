package com.ticketing.entity.enums;

/**
 * Ticket status enumeration defining the lifecycle of a support ticket.
 * 
 * Standard workflow: OPEN → IN_PROGRESS → RESOLVED → CLOSED
 * 
 * Business Rules:
 * - Only support agents and admins can change status
 * - Users can only view status changes
 * - Status changes trigger email notifications
 * - Resolved tickets can be reopened if issues persist
 * - Closed tickets require admin privileges to reopen
 */
public enum TicketStatus {
    /**
     * Initial status when a ticket is created.
     * - Ticket is waiting for assignment or initial review
     * - Can transition to: IN_PROGRESS, RESOLVED (quick fixes)
     */
    OPEN,

    /**
     * Ticket is actively being worked on by a support agent.
     * - Assigned to a support agent
     * - Work is in progress
     * - Can transition to: OPEN (if reassigned), RESOLVED, CLOSED
     */
    IN_PROGRESS,

    /**
     * Issue has been resolved but awaiting user confirmation.
     * - Solution has been provided
     * - Waiting for user feedback or testing
     * - Can transition to: CLOSED, OPEN (if issue persists)
     */
    RESOLVED,

    /**
     * Ticket is closed and no further action is required.
     * - Issue is fully resolved and confirmed
     * - Final state for successful resolutions
     * - Can be reopened by admin if necessary
     */
    CLOSED
}