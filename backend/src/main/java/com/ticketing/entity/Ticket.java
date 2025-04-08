package com.ticketing.entity;

import com.ticketing.entity.enums.TicketPriority;
import com.ticketing.entity.enums.TicketStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Main ticket entity representing support requests in the system.
 * 
 * Features:
 * - Complete lifecycle management (Open → In Progress → Resolved → Closed)
 * - Priority-based queuing and SLA tracking
 * - Assignment to support agents
 * - Comment threads for communication
 * - File attachments support
 * - Audit trail with status change history
 * - User rating system for closed tickets
 * 
 * Business Rules:
 * - Users can only create and view their own tickets
 * - Support agents can view assigned tickets and update status
 * - Admins have full access to all tickets
 * - Status changes are tracked in audit history
 * - Email notifications sent on status changes
 */
@Entity
@Table(name = "tickets",
       indexes = {
           @Index(name = "idx_tickets_status", columnList = "status"),
           @Index(name = "idx_tickets_priority", columnList = "priority"),
           @Index(name = "idx_tickets_created_by", columnList = "created_by_id"),
           @Index(name = "idx_tickets_assigned_to", columnList = "assigned_to_id"),
           @Index(name = "idx_tickets_created_at", columnList = "created_at")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket extends BaseEntity {

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TicketStatus status = TicketStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TicketPriority priority = TicketPriority.MEDIUM;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_id", nullable = false)
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to_id")
    private User assignedTo;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    // Relationships
    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    @Builder.Default
    private List<TicketComment> comments = new ArrayList<>();

    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<TicketAttachment> attachments = new ArrayList<>();

    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    @Builder.Default
    private List<TicketHistory> history = new ArrayList<>();

    @OneToOne(mappedBy = "ticket", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private TicketRating rating;

    /**
     * Update ticket status and set appropriate timestamps.
     * @param newStatus the new status
     */
    public void updateStatus(TicketStatus newStatus) {
        this.status = newStatus;
        LocalDateTime now = LocalDateTime.now();
        
        switch (newStatus) {
            case RESOLVED -> this.resolvedAt = now;
            case CLOSED -> {
                this.closedAt = now;
                if (this.resolvedAt == null) {
                    this.resolvedAt = now;
                }
            }
            case OPEN, IN_PROGRESS -> {
                // Clear resolved/closed timestamps if reopened
                this.resolvedAt = null;
                this.closedAt = null;
            }
        }
    }

    /**
     * Assign ticket to a support agent.
     * @param agent the support agent to assign to
     */
    public void assignTo(User agent) {
        this.assignedTo = agent;
        if (this.status == TicketStatus.OPEN) {
            updateStatus(TicketStatus.IN_PROGRESS);
        }
    }

    /**
     * Check if ticket is open (new or in progress).
     * @return true if ticket can be worked on
     */
    public boolean isOpen() {
        return status == TicketStatus.OPEN || status == TicketStatus.IN_PROGRESS;
    }

    /**
     * Check if ticket is resolved.
     * @return true if ticket is resolved
     */
    public boolean isResolved() {
        return status == TicketStatus.RESOLVED;
    }

    /**
     * Check if ticket is closed.
     * @return true if ticket is closed
     */
    public boolean isClosed() {
        return status == TicketStatus.CLOSED;
    }

    /**
     * Check if ticket can be rated (must be closed).
     * @return true if ticket can receive a rating
     */
    public boolean canBeRated() {
        return isClosed() && rating == null;
    }

    /**
     * Get ticket age in days since creation.
     * @return days since ticket was created
     */
    public long getAgeInDays() {
        return java.time.temporal.ChronoUnit.DAYS.between(getCreatedAt(), LocalDateTime.now());
    }

    /**
     * Check if ticket is overdue based on priority SLA.
     * @return true if ticket exceeds SLA time
     */
    public boolean isOverdue() {
        if (isClosed()) return false;
        
        long hoursOld = java.time.temporal.ChronoUnit.HOURS.between(getCreatedAt(), LocalDateTime.now());
        return hoursOld > priority.getSlaHours();
    }

    /**
     * Add comment to ticket.
     * @param comment the comment to add
     */
    public void addComment(TicketComment comment) {
        comments.add(comment);
        comment.setTicket(this);
    }

    /**
     * Add attachment to ticket.
     * @param attachment the attachment to add
     */
    public void addAttachment(TicketAttachment attachment) {
        attachments.add(attachment);
        attachment.setTicket(this);
    }

    /**
     * Add history entry to ticket.
     * @param historyEntry the history entry to add
     */
    public void addHistory(TicketHistory historyEntry) {
        history.add(historyEntry);
        historyEntry.setTicket(this);
    }

    @Override
    public String toString() {
        return "Ticket{" +
                "id=" + getId() +
                ", title='" + title + '\'' +
                ", status=" + status +
                ", priority=" + priority +
                ", createdBy=" + (createdBy != null ? createdBy.getUsername() : "null") +
                ", assignedTo=" + (assignedTo != null ? assignedTo.getUsername() : "null") +
                ", createdAt=" + getCreatedAt() +
                '}';
    }
}