package com.ticketing.repository;

import com.ticketing.entity.TicketHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository interface for TicketHistory entity operations.
 */
@Repository
public interface TicketHistoryRepository extends JpaRepository<TicketHistory, Long> {

    /**
     * Find history for a specific ticket.
     * @param ticketId the ticket ID
     * @param pageable pagination parameters
     * @return page of history entries for the ticket
     */
    Page<TicketHistory> findByTicketIdOrderByCreatedAtDesc(Long ticketId, Pageable pageable);

    /**
     * Find all history for a specific ticket.
     * @param ticketId the ticket ID
     * @return list of all history entries for the ticket
     */
    List<TicketHistory> findByTicketIdOrderByCreatedAtDesc(Long ticketId);

    /**
     * Find history entries by action type.
     * @param action the action type
     * @param pageable pagination parameters
     * @return page of history entries with the specified action
     */
    Page<TicketHistory> findByActionOrderByCreatedAtDesc(String action, Pageable pageable);

    /**
     * Find recent activity by a specific user.
     * @param userId the user ID
     * @param limit maximum number of entries to return
     * @return list of recent activity by the user
     */
    @Query("SELECT h FROM TicketHistory h WHERE h.changedBy.id = :userId ORDER BY h.createdAt DESC LIMIT :limit")
    List<TicketHistory> findRecentActivityByUser(@Param("userId") Long userId, @Param("limit") int limit);

    /**
     * Find history entries within a date range.
     * @param startDate start of date range
     * @param endDate end of date range
     * @param pageable pagination parameters
     * @return page of history entries in the date range
     */
    Page<TicketHistory> findByCreatedAtBetweenOrderByCreatedAtDesc(
            LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

    /**
     * Count history entries by action type.
     * @param action the action type
     * @return number of history entries with the specified action
     */
    long countByAction(String action);

    /**
     * Get activity statistics for a date range.
     * @param startDate start of date range
     * @param endDate end of date range
     * @return list of action counts
     */
    @Query("SELECT h.action, COUNT(h) FROM TicketHistory h WHERE h.createdAt BETWEEN :startDate AND :endDate GROUP BY h.action ORDER BY COUNT(h) DESC")
    List<Object[]> getActivityStatistics(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
}