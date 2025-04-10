package com.ticketing.repository;

import com.ticketing.entity.Ticket;
import com.ticketing.entity.User;
import com.ticketing.entity.enums.TicketPriority;
import com.ticketing.entity.enums.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository interface for Ticket entity operations.
 * 
 * Provides methods for:
 * - Ticket CRUD operations
 * - User-specific ticket queries
 * - Status and priority filtering
 * - Search and pagination
 * - Analytics and reporting
 * - SLA and performance tracking
 */
@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {

    /**
     * Find tickets created by a specific user.
     * @param userId the user ID
     * @param pageable pagination parameters
     * @return page of user's tickets
     */
    Page<Ticket> findByCreatedByIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long userId, Pageable pageable);

    /**
     * Find tickets assigned to a specific user.
     * @param userId the assigned user ID
     * @param pageable pagination parameters
     * @return page of assigned tickets
     */
    Page<Ticket> findByAssignedToIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long userId, Pageable pageable);

    /**
     * Find tickets by status.
     * @param status the ticket status
     * @param pageable pagination parameters
     * @return page of tickets with the specified status
     */
    Page<Ticket> findByStatusAndDeletedAtIsNullOrderByCreatedAtDesc(TicketStatus status, Pageable pageable);

    /**
     * Find tickets by priority.
     * @param priority the ticket priority
     * @param pageable pagination parameters
     * @return page of tickets with the specified priority
     */
    Page<Ticket> findByPriorityAndDeletedAtIsNullOrderByCreatedAtDesc(TicketPriority priority, Pageable pageable);

    /**
     * Find tickets by creator and status.
     * @param userId the creator user ID
     * @param status the ticket status
     * @param pageable pagination parameters
     * @return page of user's tickets with the specified status
     */
    Page<Ticket> findByCreatedByIdAndStatusAndDeletedAtIsNullOrderByCreatedAtDesc(
            Long userId, TicketStatus status, Pageable pageable);

    /**
     * Find tickets by assignee and status.
     * @param userId the assigned user ID
     * @param status the ticket status
     * @param pageable pagination parameters
     * @return page of assigned tickets with the specified status
     */
    Page<Ticket> findByAssignedToIdAndStatusAndDeletedAtIsNullOrderByCreatedAtDesc(
            Long userId, TicketStatus status, Pageable pageable);

    /**
     * Search tickets by title or description.
     * @param searchTerm the search term
     * @param pageable pagination parameters
     * @return page of tickets matching the search term
     */
    @Query("SELECT t FROM Ticket t WHERE t.deletedAt IS NULL AND " +
           "(LOWER(t.title) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', :searchTerm, '%')))")
    Page<Ticket> searchTickets(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Search user's tickets by title or description.
     * @param userId the user ID
     * @param searchTerm the search term
     * @param pageable pagination parameters
     * @return page of user's tickets matching the search term
     */
    @Query("SELECT t FROM Ticket t WHERE t.createdBy.id = :userId AND t.deletedAt IS NULL AND " +
           "(LOWER(t.title) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', :searchTerm, '%')))")
    Page<Ticket> searchUserTickets(@Param("userId") Long userId, @Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Find tickets with complex filtering.
     * @param status optional status filter
     * @param priority optional priority filter
     * @param assignedToId optional assignee filter
     * @param createdById optional creator filter
     * @param pageable pagination parameters
     * @return page of filtered tickets
     */
    @Query("SELECT t FROM Ticket t WHERE t.deletedAt IS NULL " +
           "AND (:status IS NULL OR t.status = :status) " +
           "AND (:priority IS NULL OR t.priority = :priority) " +
           "AND (:assignedToId IS NULL OR t.assignedTo.id = :assignedToId) " +
           "AND (:createdById IS NULL OR t.createdBy.id = :createdById) " +
           "ORDER BY t.createdAt DESC")
    Page<Ticket> findWithFilters(@Param("status") TicketStatus status,
                                 @Param("priority") TicketPriority priority,
                                 @Param("assignedToId") Long assignedToId,
                                 @Param("createdById") Long createdById,
                                 Pageable pageable);

    /**
     * Find unassigned open tickets.
     * @param pageable pagination parameters
     * @return page of unassigned tickets
     */
    @Query("SELECT t FROM Ticket t WHERE t.assignedTo IS NULL AND t.status = 'OPEN' AND t.deletedAt IS NULL ORDER BY t.priority DESC, t.createdAt ASC")
    Page<Ticket> findUnassignedTickets(Pageable pageable);

    /**
     * Find overdue tickets based on SLA.
     * @return list of overdue tickets
     */
    @Query("SELECT t FROM Ticket t WHERE t.deletedAt IS NULL AND t.status IN ('OPEN', 'IN_PROGRESS') AND " +
           "((t.priority = 'URGENT' AND t.createdAt < CURRENT_TIMESTAMP - 2 HOUR) OR " +
           "(t.priority = 'HIGH' AND t.createdAt < CURRENT_TIMESTAMP - 1 DAY) OR " +
           "(t.priority = 'MEDIUM' AND t.createdAt < CURRENT_TIMESTAMP - 3 DAY) OR " +
           "(t.priority = 'LOW' AND t.createdAt < CURRENT_TIMESTAMP - 7 DAY))")
    List<Ticket> findOverdueTickets();

    /**
     * Get ticket statistics for dashboard.
     * @return array containing [total, open, in_progress, resolved, closed]
     */
    @Query("SELECT COUNT(t), " +
           "SUM(CASE WHEN t.status = 'OPEN' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'IN_PROGRESS' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'RESOLVED' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'CLOSED' THEN 1 ELSE 0 END) " +
           "FROM Ticket t WHERE t.deletedAt IS NULL")
    Object[] getTicketStatistics();

    /**
     * Get user's ticket statistics.
     * @param userId the user ID
     * @return array containing [total, open, in_progress, resolved, closed]
     */
    @Query("SELECT COUNT(t), " +
           "SUM(CASE WHEN t.status = 'OPEN' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'IN_PROGRESS' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'RESOLVED' THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN t.status = 'CLOSED' THEN 1 ELSE 0 END) " +
           "FROM Ticket t WHERE t.createdBy.id = :userId AND t.deletedAt IS NULL")
    Object[] getUserTicketStatistics(@Param("userId") Long userId);

    /**
     * Count tickets by status.
     * @param status the status to count
     * @return number of tickets with the specified status
     */
    long countByStatusAndDeletedAtIsNull(TicketStatus status);

    /**
     * Count tickets by priority.
     * @param priority the priority to count
     * @return number of tickets with the specified priority
     */
    long countByPriorityAndDeletedAtIsNull(TicketPriority priority);

    /**
     * Find tickets created in the last N days.
     * @param days number of days to look back
     * @return list of recent tickets
     */
    @Query("SELECT t FROM Ticket t WHERE t.deletedAt IS NULL AND t.createdAt >= CURRENT_TIMESTAMP - :days DAY ORDER BY t.createdAt DESC")
    List<Ticket> findTicketsCreatedInLastDays(@Param("days") int days);

    /**
     * Find tickets assigned to user that need attention.
     * @param userId the assigned user ID
     * @return list of tickets needing attention
     */
    @Query("SELECT t FROM Ticket t WHERE t.assignedTo.id = :userId AND t.status = 'IN_PROGRESS' AND t.deletedAt IS NULL " +
           "ORDER BY t.priority DESC, t.createdAt ASC")
    List<Ticket> findAssignedTicketsNeedingAttention(@Param("userId") Long userId);

    /**
     * Calculate average resolution time in hours.
     * @return average resolution time
     */
    @Query(value = "SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) FROM tickets " +
           "WHERE resolved_at IS NOT NULL AND deleted_at IS NULL", nativeQuery = true)
    Double getAverageResolutionTimeInHours();

    /**
     * Find tickets that can be rated (closed tickets without ratings).
     * @param userId the user ID
     * @return list of tickets that can be rated by the user
     */
    @Query("SELECT t FROM Ticket t LEFT JOIN t.rating r WHERE t.createdBy.id = :userId AND t.status = 'CLOSED' " +
           "AND r.id IS NULL AND t.deletedAt IS NULL ORDER BY t.closedAt DESC")
    List<Ticket> findRateableTicketsForUser(@Param("userId") Long userId);
}