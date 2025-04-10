package com.ticketing.repository;

import com.ticketing.entity.TicketComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository interface for TicketComment entity operations.
 */
@Repository
public interface TicketCommentRepository extends JpaRepository<TicketComment, Long> {

    /**
     * Find comments for a specific ticket.
     * @param ticketId the ticket ID
     * @param pageable pagination parameters
     * @return page of comments for the ticket
     */
    Page<TicketComment> findByTicketIdAndDeletedAtIsNullOrderByCreatedAtAsc(Long ticketId, Pageable pageable);

    /**
     * Find all comments for a specific ticket (for full history).
     * @param ticketId the ticket ID
     * @return list of all comments for the ticket
     */
    List<TicketComment> findByTicketIdAndDeletedAtIsNullOrderByCreatedAtAsc(Long ticketId);

    /**
     * Find public comments for a ticket (visible to ticket creator).
     * @param ticketId the ticket ID
     * @return list of public comments
     */
    List<TicketComment> findByTicketIdAndIsInternalFalseAndDeletedAtIsNullOrderByCreatedAtAsc(Long ticketId);

    /**
     * Count comments for a ticket.
     * @param ticketId the ticket ID
     * @return number of comments on the ticket
     */
    long countByTicketIdAndDeletedAtIsNull(Long ticketId);

    /**
     * Count public comments for a ticket.
     * @param ticketId the ticket ID
     * @return number of public comments on the ticket
     */
    long countByTicketIdAndIsInternalFalseAndDeletedAtIsNull(Long ticketId);

    /**
     * Find recent comments by a specific user.
     * @param userId the user ID
     * @param limit maximum number of comments to return
     * @return list of recent comments by the user
     */
    @Query("SELECT c FROM TicketComment c WHERE c.author.id = :userId AND c.deletedAt IS NULL ORDER BY c.createdAt DESC LIMIT :limit")
    List<TicketComment> findRecentCommentsByUser(@Param("userId") Long userId, @Param("limit") int limit);
}