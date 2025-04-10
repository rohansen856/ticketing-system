package com.ticketing.security;

import com.ticketing.entity.User;
import com.ticketing.entity.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;

/**
 * Custom UserDetails implementation for Spring Security.
 * 
 * Wraps User entity to provide authentication and authorization information
 * required by Spring Security. Implements UserDetails interface to integrate
 * with Spring Security's authentication mechanisms.
 * 
 * Features:
 * - User authentication status
 * - Role-based authority mapping
 * - Account status management
 * - Integration with JWT token generation
 */
@AllArgsConstructor
@Getter
public class UserPrincipal implements UserDetails {
    
    private Long id;
    private String username;
    private String email;
    private String password;
    private UserRole role;
    private boolean active;
    
    /**
     * Create UserPrincipal from User entity.
     * @param user the user entity
     * @return UserPrincipal instance
     */
    public static UserPrincipal create(User user) {
        return new UserPrincipal(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getPasswordHash(),
                user.getRole(),
                user.getIsActive()
        );
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Map user role to Spring Security authority
        // Prefix with "ROLE_" as per Spring Security convention
        String authority = "ROLE_" + role.name();
        return Collections.singletonList(new SimpleGrantedAuthority(authority));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true; // We don't implement account expiration
    }

    @Override
    public boolean isAccountNonLocked() {
        return true; // We don't implement account locking
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true; // We don't implement credential expiration
    }

    @Override
    public boolean isEnabled() {
        return active;
    }

    /**
     * Check if user has admin role.
     * @return true if user is admin
     */
    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }

    /**
     * Check if user has support agent role or higher.
     * @return true if user is support agent or admin
     */
    public boolean isSupportAgent() {
        return role == UserRole.SUPPORT_AGENT || role == UserRole.ADMIN;
    }

    /**
     * Check if user can access a ticket.
     * This is a basic check - detailed authorization should be done in service layer.
     * @param ticketCreatorId ID of ticket creator
     * @param ticketAssigneeId ID of ticket assignee (can be null)
     * @return true if user can access the ticket
     */
    public boolean canAccessTicket(Long ticketCreatorId, Long ticketAssigneeId) {
        // Admin can access all tickets
        if (isAdmin()) {
            return true;
        }
        
        // Users can access their own tickets
        if (id.equals(ticketCreatorId)) {
            return true;
        }
        
        // Support agents can access tickets assigned to them
        if (isSupportAgent() && id.equals(ticketAssigneeId)) {
            return true;
        }
        
        return false;
    }

    @Override
    public String toString() {
        return "UserPrincipal{" +
                "id=" + id +
                ", username='" + username + '\'' +
                ", email='" + email + '\'' +
                ", role=" + role +
                ", active=" + active +
                '}';
    }
}