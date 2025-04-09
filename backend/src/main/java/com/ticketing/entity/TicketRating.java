package com.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Rating entity for collecting user feedback on resolved tickets.
 * 
 * Features:
 * - 1-5 star rating system
 * - Optional written feedback
 * - One rating per ticket (business rule)
 * - Only available after ticket closure
 * - Used for quality metrics and reporting
 * 
 * Business Rules:
 * - Only ticket creator can rate their ticket
 * - Rating only available after ticket is closed
 * - One rating per ticket (immutable once submitted)
 * - Rating affects agent performance metrics
 */
@Entity
@Table(name = "ticket_ratings",
       indexes = {
           @Index(name = "idx_ratings_ticket", columnList = "ticket_id"),
           @Index(name = "idx_ratings_value", columnList = "rating"),
           @Index(name = "idx_ratings_created_at", columnList = "created_at")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketRating extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false, unique = true)
    private Ticket ticket;

    @Column(nullable = false)
    private Integer rating;

    @Column(columnDefinition = "TEXT")
    private String feedback;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "rated_by_id", nullable = false)
    private User ratedBy;

    /**
     * Validate rating value is within acceptable range.
     * @param rating the rating value to validate
     * @throws IllegalArgumentException if rating is not between 1-5
     */
    public static void validateRating(Integer rating) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5 stars");
        }
    }

    /**
     * Get rating as descriptive text.
     * @return rating description
     */
    public String getRatingDescription() {
        return switch (rating) {
            case 1 -> "Very Poor";
            case 2 -> "Poor";
            case 3 -> "Average";
            case 4 -> "Good";
            case 5 -> "Excellent";
            default -> "Unknown";
        };
    }

    /**
     * Check if rating is positive (4-5 stars).
     * @return true if rating is 4 or 5 stars
     */
    public boolean isPositive() {
        return rating != null && rating >= 4;
    }

    /**
     * Check if rating is negative (1-2 stars).
     * @return true if rating is 1 or 2 stars
     */
    public boolean isNegative() {
        return rating != null && rating <= 2;
    }

    /**
     * Check if feedback was provided.
     * @return true if feedback text is not empty
     */
    public boolean hasFeedback() {
        return feedback != null && !feedback.trim().isEmpty();
    }

    /**
     * Create a new ticket rating.
     * @param ticket the ticket being rated
     * @param rating the rating value (1-5)
     * @param feedback optional feedback text
     * @param ratedBy the user providing the rating
     * @return new ticket rating
     * @throws IllegalArgumentException if rating is invalid
     */
    public static TicketRating create(Ticket ticket, Integer rating, String feedback, User ratedBy) {
        validateRating(rating);
        
        if (!ticket.isClosed()) {
            throw new IllegalStateException("Can only rate closed tickets");
        }
        
        if (!ticket.getCreatedBy().equals(ratedBy)) {
            throw new IllegalStateException("Only ticket creator can rate their ticket");
        }
        
        return TicketRating.builder()
                .ticket(ticket)
                .rating(rating)
                .feedback(feedback)
                .ratedBy(ratedBy)
                .build();
    }

    @Override
    public String toString() {
        return "TicketRating{" +
                "id=" + getId() +
                ", ticketId=" + (ticket != null ? ticket.getId() : "null") +
                ", rating=" + rating +
                ", hasFeedback=" + hasFeedback() +
                ", ratedBy=" + (ratedBy != null ? ratedBy.getUsername() : "null") +
                ", createdAt=" + getCreatedAt() +
                '}';
    }
}