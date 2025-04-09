package com.ticketing.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Attachment entity for files uploaded to tickets.
 * 
 * Features:
 * - Secure file storage with original filename preservation
 * - File type validation and size limits
 * - Virus scanning integration ready
 * - Soft delete for file management
 * - Upload tracking and metadata
 * 
 * Security considerations:
 * - Files stored outside web root
 * - Access controlled through application (no direct file access)
 * - Filename sanitization to prevent directory traversal
 * - MIME type validation
 * - File size limits enforced
 */
@Entity
@Table(name = "ticket_attachments",
       indexes = {
           @Index(name = "idx_attachments_ticket", columnList = "ticket_id"),
           @Index(name = "idx_attachments_uploader", columnList = "uploaded_by_id")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketAttachment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false)
    private Ticket ticket;

    @Column(nullable = false)
    private String filename;

    @Column(name = "original_filename", nullable = false)
    private String originalFilename;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "uploaded_by_id", nullable = false)
    private User uploadedBy;

    /**
     * Get file size in human-readable format.
     * @return formatted file size (e.g., "1.5 MB")
     */
    public String getFormattedFileSize() {
        if (fileSize == null) return "Unknown";
        
        long bytes = fileSize;
        if (bytes < 1024) return bytes + " B";
        
        int exp = (int) (Math.log(bytes) / Math.log(1024));
        String pre = "KMGTPE".charAt(exp - 1) + "";
        return String.format("%.1f %sB", bytes / Math.pow(1024, exp), pre);
    }

    /**
     * Get file extension from original filename.
     * @return file extension (e.g., "pdf", "jpg") or empty string if none
     */
    public String getFileExtension() {
        if (originalFilename == null || !originalFilename.contains(".")) {
            return "";
        }
        return originalFilename.substring(originalFilename.lastIndexOf(".") + 1).toLowerCase();
    }

    /**
     * Check if file is an image based on MIME type.
     * @return true if file is an image
     */
    public boolean isImage() {
        return mimeType != null && mimeType.startsWith("image/");
    }

    /**
     * Check if file is a document based on MIME type.
     * @return true if file is a document
     */
    public boolean isDocument() {
        if (mimeType == null) return false;
        return mimeType.startsWith("application/pdf") ||
               mimeType.startsWith("application/msword") ||
               mimeType.startsWith("application/vnd.openxmlformats-officedocument") ||
               mimeType.startsWith("text/");
    }

    /**
     * Check if attachment is accessible to the given user.
     * @param user the user to check access for
     * @return true if user can access this attachment
     */
    public boolean isAccessibleTo(User user) {
        // Attachment access follows ticket access rules
        return ticket.getCreatedBy().equals(user) ||
               (ticket.getAssignedTo() != null && ticket.getAssignedTo().equals(user)) ||
               user.isAdmin();
    }

    @Override
    public String toString() {
        return "TicketAttachment{" +
                "id=" + getId() +
                ", ticketId=" + (ticket != null ? ticket.getId() : "null") +
                ", originalFilename='" + originalFilename + '\'' +
                ", fileSize=" + fileSize +
                ", mimeType='" + mimeType + '\'' +
                ", uploadedBy=" + (uploadedBy != null ? uploadedBy.getUsername() : "null") +
                ", createdAt=" + getCreatedAt() +
                '}';
    }
}