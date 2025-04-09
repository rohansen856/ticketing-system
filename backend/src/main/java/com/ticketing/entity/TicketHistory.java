package com.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Audit trail entity for tracking ticket changes and important events.
 * 
 * Features:
 * - Complete audit log of all ticket modifications
 * - Before/after value tracking for changes
 * - Action categorization for reporting
 * - Immutable records (append-only)
 * - User accountability for all changes
 * 
 * Tracked actions:
 * - Status changes
 * - Assignment changes
 * - Priority modifications
 * - Comment additions
 * - Attachment uploads
 * - Administrative overrides
 */
@Entity
@Table(name = "ticket_history",
       indexes = {
           @Index(name = "idx_history_ticket", columnList = "ticket_id"),
           @Index(name = "idx_history_created_at", columnList = "created_at"),
           @Index(name = "idx_history_action", columnList = "action")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketHistory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false)
    private Ticket ticket;

    @Column(nullable = false, length = 50)
    private String action;

    @Column(name = "old_value")
    private String oldValue;

    @Column(name = "new_value")
    private String newValue;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "changed_by_id", nullable = false)
    private User changedBy;

    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * Action types for ticket history.
     */
    public static final class Actions {
        public static final String CREATED = "CREATED";
        public static final String STATUS_CHANGED = "STATUS_CHANGED";
        public static final String ASSIGNED = "ASSIGNED";
        public static final String UNASSIGNED = "UNASSIGNED";
        public static final String PRIORITY_CHANGED = "PRIORITY_CHANGED";
        public static final String COMMENT_ADDED = "COMMENT_ADDED";
        public static final String ATTACHMENT_ADDED = "ATTACHMENT_ADDED";
        public static final String ATTACHMENT_REMOVED = "ATTACHMENT_REMOVED";
        public static final String RATED = "RATED";
        public static final String REOPENED = "REOPENED";
        public static final String ESCALATED = "ESCALATED";
    }

    /**
     * Create a history entry for ticket creation.
     * @param ticket the created ticket
     * @param createdBy the user who created the ticket
     * @return new history entry
     */
    public static TicketHistory forCreation(Ticket ticket, User createdBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.CREATED)
                .newValue(ticket.getStatus().toString())
                .changedBy(createdBy)
                .description("Ticket created with priority " + ticket.getPriority())
                .build();
    }

    /**
     * Create a history entry for status change.
     * @param ticket the ticket
     * @param oldStatus the previous status
     * @param newStatus the new status
     * @param changedBy the user who made the change
     * @return new history entry
     */
    public static TicketHistory forStatusChange(Ticket ticket, String oldStatus, String newStatus, User changedBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.STATUS_CHANGED)
                .oldValue(oldStatus)
                .newValue(newStatus)
                .changedBy(changedBy)
                .description("Status changed from " + oldStatus + " to " + newStatus)
                .build();
    }

    /**
     * Create a history entry for ticket assignment.
     * @param ticket the ticket
     * @param assignedTo the assigned user
     * @param assignedBy the user who made the assignment
     * @return new history entry
     */
    public static TicketHistory forAssignment(Ticket ticket, User assignedTo, User assignedBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.ASSIGNED)
                .newValue(assignedTo.getUsername())
                .changedBy(assignedBy)
                .description("Ticket assigned to " + assignedTo.getFullName())
                .build();
    }

    /**
     * Create a history entry for ticket unassignment.
     * @param ticket the ticket
     * @param previouslyAssigned the previously assigned user
     * @param unassignedBy the user who made the change
     * @return new history entry
     */
    public static TicketHistory forUnassignment(Ticket ticket, User previouslyAssigned, User unassignedBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.UNASSIGNED)
                .oldValue(previouslyAssigned.getUsername())
                .changedBy(unassignedBy)
                .description("Ticket unassigned from " + previouslyAssigned.getFullName())
                .build();
    }

    /**
     * Create a history entry for priority change.
     * @param ticket the ticket
     * @param oldPriority the previous priority
     * @param newPriority the new priority
     * @param changedBy the user who made the change
     * @return new history entry
     */
    public static TicketHistory forPriorityChange(Ticket ticket, String oldPriority, String newPriority, User changedBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.PRIORITY_CHANGED)
                .oldValue(oldPriority)
                .newValue(newPriority)
                .changedBy(changedBy)
                .description("Priority changed from " + oldPriority + " to " + newPriority)
                .build();
    }

    /**
     * Create a history entry for comment addition.
     * @param ticket the ticket
     * @param author the comment author
     * @param isInternal whether the comment is internal
     * @return new history entry
     */
    public static TicketHistory forCommentAdded(Ticket ticket, User author, boolean isInternal) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.COMMENT_ADDED)
                .newValue(author.getUsername())
                .changedBy(author)
                .description((isInternal ? "Internal comment" : "Comment") + " added by " + author.getFullName())
                .build();
    }

    /**
     * Create a history entry for attachment addition.
     * @param ticket the ticket
     * @param filename the uploaded filename
     * @param uploadedBy the user who uploaded the file
     * @return new history entry
     */
    public static TicketHistory forAttachmentAdded(Ticket ticket, String filename, User uploadedBy) {
        return TicketHistory.builder()
                .ticket(ticket)
                .action(Actions.ATTACHMENT_ADDED)
                .newValue(filename)
                .changedBy(uploadedBy)
                .description("Attachment '" + filename + "' uploaded by " + uploadedBy.getFullName())
                .build();
    }

    @Override
    public String toString() {
        return "TicketHistory{" +
                "id=" + getId() +
                ", ticketId=" + (ticket != null ? ticket.getId() : "null") +
                ", action='" + action + '\'' +
                ", oldValue='" + oldValue + '\'' +
                ", newValue='" + newValue + '\'' +
                ", changedBy=" + (changedBy != null ? changedBy.getUsername() : "null") +
                ", createdAt=" + getCreatedAt() +
                '}';
    }
}