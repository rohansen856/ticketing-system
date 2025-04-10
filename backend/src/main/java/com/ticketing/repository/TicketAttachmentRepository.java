package com.ticketing.repository;

import com.ticketing.entity.TicketAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository interface for TicketAttachment entity operations.
 */
@Repository
public interface TicketAttachmentRepository extends JpaRepository<TicketAttachment, Long> {

    /**
     * Find attachments for a specific ticket.
     * @param ticketId the ticket ID
     * @return list of attachments for the ticket
     */
    List<TicketAttachment> findByTicketIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long ticketId);

    /**
     * Count attachments for a ticket.
     * @param ticketId the ticket ID
     * @return number of attachments on the ticket
     */
    long countByTicketIdAndDeletedAtIsNull(Long ticketId);

    /**
     * Find attachments uploaded by a specific user.
     * @param userId the user ID
     * @return list of attachments uploaded by the user
     */
    List<TicketAttachment> findByUploadedByIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long userId);

    /**
     * Get total file size for a ticket.
     * @param ticketId the ticket ID
     * @return total file size in bytes
     */
    @Query("SELECT COALESCE(SUM(a.fileSize), 0) FROM TicketAttachment a WHERE a.ticket.id = :ticketId AND a.deletedAt IS NULL")
    Long getTotalFileSizeForTicket(@Param("ticketId") Long ticketId);

    /**
     * Get total file size for all attachments.
     * @return total file size in bytes
     */
    @Query("SELECT COALESCE(SUM(a.fileSize), 0) FROM TicketAttachment a WHERE a.deletedAt IS NULL")
    Long getTotalFileSize();

    /**
     * Find large attachments (over specified size).
     * @param sizeThreshold minimum file size in bytes
     * @return list of large attachments
     */
    @Query("SELECT a FROM TicketAttachment a WHERE a.fileSize > :sizeThreshold AND a.deletedAt IS NULL ORDER BY a.fileSize DESC")
    List<TicketAttachment> findLargeAttachments(@Param("sizeThreshold") Long sizeThreshold);
}