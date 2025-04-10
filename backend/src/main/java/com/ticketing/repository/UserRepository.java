package com.ticketing.repository;

import com.ticketing.entity.User;
import com.ticketing.entity.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for User entity operations.
 * 
 * Provides methods for:
 * - User authentication and lookup
 * - Role-based queries
 * - User management operations
 * - Search and filtering
 * - Active user management
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Find user by username for authentication.
     * @param username the username to search for
     * @return Optional containing user if found
     */
    Optional<User> findByUsername(String username);

    /**
     * Find user by email for authentication and password reset.
     * @param email the email address to search for
     * @return Optional containing user if found
     */
    Optional<User> findByEmail(String email);

    /**
     * Find user by username or email (for login flexibility).
     * @param username the username to search for
     * @param email the email to search for
     * @return Optional containing user if found
     */
    Optional<User> findByUsernameOrEmail(String username, String email);

    /**
     * Check if username already exists (for registration validation).
     * @param username the username to check
     * @return true if username exists
     */
    boolean existsByUsername(String username);

    /**
     * Check if email already exists (for registration validation).
     * @param email the email to check
     * @return true if email exists
     */
    boolean existsByEmail(String email);

    /**
     * Find all active users.
     * @return list of active users
     */
    List<User> findByIsActiveTrue();

    /**
     * Find active users by role.
     * @param role the role to filter by
     * @return list of active users with the specified role
     */
    List<User> findByRoleAndIsActiveTrue(UserRole role);

    /**
     * Find all support agents (for ticket assignment).
     * @return list of active support agents
     */
    @Query("SELECT u FROM User u WHERE (u.role = 'SUPPORT_AGENT' OR u.role = 'ADMIN') AND u.isActive = true AND u.deletedAt IS NULL")
    List<User> findActiveSupportAgents();

    /**
     * Search users by username or email with pagination.
     * @param searchTerm the search term
     * @param pageable pagination parameters
     * @return page of users matching the search term
     */
    @Query("SELECT u FROM User u WHERE u.deletedAt IS NULL AND " +
           "(LOWER(u.username) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(u.firstName) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(u.lastName) LIKE LOWER(CONCAT('%', :searchTerm, '%')))")
    Page<User> searchUsers(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Find users by role with pagination.
     * @param role the role to filter by
     * @param pageable pagination parameters
     * @return page of users with the specified role
     */
    Page<User> findByRoleAndDeletedAtIsNull(UserRole role, Pageable pageable);

    /**
     * Find all non-deleted users with pagination.
     * @param pageable pagination parameters
     * @return page of active users
     */
    Page<User> findByDeletedAtIsNull(Pageable pageable);

    /**
     * Get user statistics for admin dashboard.
     * @return array containing [totalUsers, activeUsers, inactiveUsers]
     */
    @Query("SELECT COUNT(u), " +
           "SUM(CASE WHEN u.isActive = true THEN 1 ELSE 0 END), " +
           "SUM(CASE WHEN u.isActive = false THEN 1 ELSE 0 END) " +
           "FROM User u WHERE u.deletedAt IS NULL")
    Object[] getUserStatistics();

    /**
     * Count users by role.
     * @param role the role to count
     * @return number of users with the specified role
     */
    long countByRoleAndDeletedAtIsNull(UserRole role);

    /**
     * Find users created in the last N days.
     * @param days number of days to look back
     * @return list of recently created users
     */
    @Query("SELECT u FROM User u WHERE u.deletedAt IS NULL AND u.createdAt >= CURRENT_TIMESTAMP - :days DAY")
    List<User> findUsersCreatedInLastDays(@Param("days") int days);

    /**
     * Find inactive users (haven't logged in for specified days).
     * @param days number of days to consider as inactive
     * @return list of inactive users
     */
    @Query("SELECT u FROM User u WHERE u.deletedAt IS NULL AND u.isActive = true AND " +
           "(u.lastLoginAt IS NULL OR u.lastLoginAt < CURRENT_TIMESTAMP - :days DAY)")
    List<User> findInactiveUsers(@Param("days") int days);
}