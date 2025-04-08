package com.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Comment entity for ticket communication threads.
 * 
 * Features:
 * - Comments are ordered chronologically
 * - Support for internal comments (visible only to agents/admins)
 * - Soft delete support for comment moderation
 * - Author tracking for accountability
 * 
 * Business Rules:
 * - Users can only comment on their own tickets
 * - Support agents can comment on assigned tickets
 * - Admins can comment on any ticket
 * - Internal comments are only visible to agents and admins
 * - Comments cannot be edited once posted (append-only for audit)
 */
@Entity
@Table(name = "ticket_comments",
       indexes = {
           @Index(name = "idx_comments_ticket", columnList = "ticket_id"),
           @Index(name = "idx_comments_author", columnList = "author_id"),
           @Index(name = "idx_comments_created_at", columnList = "created_at")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketComment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false)
    private Ticket ticket;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "is_internal", nullable = false)
    @Builder.Default
    private Boolean isInternal = false;

    /**
     * Check if comment is visible to the given user.
     * @param user the user to check visibility for
     * @return true if user can see this comment
     */
    public boolean isVisibleTo(User user) {
        // Internal comments only visible to agents and admins
        if (isInternal && !user.isSupportAgent()) {
            return false;
        }
        
        // Regular comments visible to:
        // - Comment author
        // - Ticket creator
        // - Assigned agent
        // - Admins
        return author.equals(user) || 
               ticket.getCreatedBy().equals(user) || 
               (ticket.getAssignedTo() != null && ticket.getAssignedTo().equals(user)) ||
               user.isAdmin();
    }

    /**
     * Create an internal comment (only visible to agents/admins).
     * @param ticket the ticket to comment on
     * @param author the comment author
     * @param content the comment content
     * @return new internal comment
     */
    public static TicketComment createInternal(Ticket ticket, User author, String content) {
        return TicketComment.builder()
                .ticket(ticket)
                .author(author)
                .content(content)
                .isInternal(true)
                .build();
    }

    /**
     * Create a public comment (visible to all ticket participants).
     * @param ticket the ticket to comment on
     * @param author the comment author
     * @param content the comment content
     * @return new public comment
     */
    public static TicketComment createPublic(Ticket ticket, User author, String content) {
        return TicketComment.builder()
                .ticket(ticket)
                .author(author)
                .content(content)
                .isInternal(false)
                .build();
    }

    @Override
    public String toString() {
        return "TicketComment{" +
                "id=" + getId() +
                ", ticketId=" + (ticket != null ? ticket.getId() : "null") +
                ", author=" + (author != null ? author.getUsername() : "null") +
                ", isInternal=" + isInternal +
                ", createdAt=" + getCreatedAt() +
                '}';
    }
}