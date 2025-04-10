package com.ticketing.security;

import com.ticketing.entity.User;
import com.ticketing.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Custom UserDetailsService implementation for Spring Security.
 * 
 * Loads user-specific data during authentication process.
 * Integrates with the User entity and repository to provide
 * authentication information to Spring Security.
 * 
 * Features:
 * - Load user by username or email
 * - Support for soft-deleted users (excluded from authentication)
 * - Integration with UserPrincipal
 * - Transactional support for database operations
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    /**
     * Load user by username for Spring Security authentication.
     * Also supports email as username for flexible login.
     * 
     * @param usernameOrEmail username or email address
     * @return UserDetails implementation
     * @throws UsernameNotFoundException if user not found or deleted
     */
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        log.debug("Attempting to load user by username/email: {}", usernameOrEmail);
        
        User user = userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> {
                    log.warn("User not found with username/email: {}", usernameOrEmail);
                    return new UsernameNotFoundException("User not found with username/email: " + usernameOrEmail);
                });

        // Check if user is soft deleted
        if (user.isDeleted()) {
            log.warn("Attempt to authenticate deleted user: {}", usernameOrEmail);
            throw new UsernameNotFoundException("User account is no longer active: " + usernameOrEmail);
        }

        log.debug("Successfully loaded user: {} with role: {}", user.getUsername(), user.getRole());
        return UserPrincipal.create(user);
    }

    /**
     * Load user by ID for JWT token validation.
     * Used by JWT authentication filter to load user details from token.
     * 
     * @param userId user ID from JWT token
     * @return UserDetails implementation
     * @throws UsernameNotFoundException if user not found or deleted
     */
    @Transactional(readOnly = true)
    public UserDetails loadUserById(Long userId) throws UsernameNotFoundException {
        log.debug("Attempting to load user by ID: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.warn("User not found with ID: {}", userId);
                    return new UsernameNotFoundException("User not found with ID: " + userId);
                });

        // Check if user is soft deleted
        if (user.isDeleted()) {
            log.warn("Attempt to authenticate deleted user with ID: {}", userId);
            throw new UsernameNotFoundException("User account is no longer active with ID: " + userId);
        }

        // Check if user is active
        if (!user.getIsActive()) {
            log.warn("Attempt to authenticate inactive user with ID: {}", userId);
            throw new UsernameNotFoundException("User account is inactive with ID: " + userId);
        }

        log.debug("Successfully loaded user by ID: {} - {}", userId, user.getUsername());
        return UserPrincipal.create(user);
    }
}