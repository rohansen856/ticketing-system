package com.ticketing.repository;

import com.ticketing.entity.TicketRating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for TicketRating entity operations.
 */
@Repository
public interface TicketRatingRepository extends JpaRepository<TicketRating, Long> {

    /**
     * Find rating for a specific ticket.
     * @param ticketId the ticket ID
     * @return optional rating for the ticket
     */
    Optional<TicketRating> findByTicketId(Long ticketId);

    /**
     * Find ratings given by a specific user.
     * @param userId the user ID
     * @return list of ratings given by the user
     */
    List<TicketRating> findByRatedByIdOrderByCreatedAtDesc(Long userId);

    /**
     * Find ratings with feedback.
     * @return list of ratings that include written feedback
     */
    @Query("SELECT r FROM TicketRating r WHERE r.feedback IS NOT NULL AND TRIM(r.feedback) != '' ORDER BY r.createdAt DESC")
    List<TicketRating> findRatingsWithFeedback();

    /**
     * Find ratings by rating value.
     * @param rating the rating value (1-5)
     * @return list of ratings with the specified value
     */
    List<TicketRating> findByRatingOrderByCreatedAtDesc(Integer rating);

    /**
     * Get average rating for all tickets.
     * @return average rating value
     */
    @Query("SELECT AVG(r.rating) FROM TicketRating r")
    Double getAverageRating();

    /**
     * Get rating distribution.
     * @return array of counts for each rating value [1-star count, 2-star count, ...]
     */
    @Query("SELECT r.rating, COUNT(r) FROM TicketRating r GROUP BY r.rating ORDER BY r.rating")
    List<Object[]> getRatingDistribution();

    /**
     * Get average rating for tickets assigned to a specific user.
     * @param userId the assigned user ID
     * @return average rating for the user's resolved tickets
     */
    @Query("SELECT AVG(r.rating) FROM TicketRating r WHERE r.ticket.assignedTo.id = :userId")
    Double getAverageRatingForAssignee(@Param("userId") Long userId);

    /**
     * Count positive ratings (4-5 stars).
     * @return number of positive ratings
     */
    @Query("SELECT COUNT(r) FROM TicketRating r WHERE r.rating >= 4")
    long countPositiveRatings();

    /**
     * Count negative ratings (1-2 stars).
     * @return number of negative ratings
     */
    @Query("SELECT COUNT(r) FROM TicketRating r WHERE r.rating <= 2")
    long countNegativeRatings();

    /**
     * Find recent ratings with feedback.
     * @param limit maximum number of ratings to return
     * @return list of recent ratings with feedback
     */
    @Query("SELECT r FROM TicketRating r WHERE r.feedback IS NOT NULL AND TRIM(r.feedback) != '' ORDER BY r.createdAt DESC LIMIT :limit")
    List<TicketRating> findRecentRatingsWithFeedback(@Param("limit") int limit);
}