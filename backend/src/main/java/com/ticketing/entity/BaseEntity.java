package com.ticketing.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Base entity class that provides common fields for all entities.
 * 
 * Includes:
 * - Auto-generated ID
 * - Created timestamp (automatically set on creation)
 * - Updated timestamp (automatically updated on modification)
 * - Soft delete support with deletedAt timestamp
 * 
 * Uses Spring Data JPA auditing for automatic timestamp management.
 */
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
public abstract class BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    /**
     * Soft delete method - sets deletedAt timestamp instead of physically deleting the record.
     */
    public void markAsDeleted() {
        this.deletedAt = LocalDateTime.now();
    }

    /**
     * Check if entity is soft deleted.
     * @return true if entity is marked as deleted
     */
    public boolean isDeleted() {
        return deletedAt != null;
    }

    /**
     * Restore soft deleted entity.
     */
    public void restore() {
        this.deletedAt = null;
    }
}