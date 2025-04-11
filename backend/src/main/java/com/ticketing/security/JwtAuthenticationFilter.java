package com.ticketing.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT Authentication Filter for processing JWT tokens in requests.
 * 
 * This filter runs on every request to extract and validate JWT tokens
 * from the Authorization header. If a valid token is found, it sets up
 * the Spring Security context with the authenticated user.
 * 
 * Features:
 * - Extracts JWT token from Authorization header
 * - Validates token signature and expiration
 * - Loads user details from token claims
 * - Sets up Spring Security authentication context
 * - Handles token validation errors gracefully
 * 
 * Security considerations:
 * - Only processes tokens with "Bearer " prefix
 * - Validates token signature to prevent tampering
 * - Checks token expiration
 * - Loads fresh user details for each request
 * - Clears security context on invalid tokens
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider tokenProvider;
    private final CustomUserDetailsService customUserDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, 
                                    FilterChain filterChain) throws ServletException, IOException {
        
        try {
            String jwt = getJwtFromRequest(request);
            
            if (StringUtils.hasText(jwt) && tokenProvider.validateToken(jwt)) {
                Long userId = tokenProvider.getUserIdFromToken(jwt);
                
                // Load user details
                UserDetails userDetails = customUserDetailsService.loadUserById(userId);
                
                // Create authentication token
                UsernamePasswordAuthenticationToken authentication = 
                    new UsernamePasswordAuthenticationToken(
                        userDetails, 
                        null, 
                        userDetails.getAuthorities()
                    );
                
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                
                // Set authentication in security context
                SecurityContextHolder.getContext().setAuthentication(authentication);
                
                log.debug("Successfully authenticated user: {} for request: {}", 
                         userDetails.getUsername(), request.getRequestURI());
            } else if (StringUtils.hasText(jwt)) {
                log.debug("Invalid JWT token for request: {}", request.getRequestURI());
                // Clear security context for invalid tokens
                SecurityContextHolder.clearContext();
            }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
            // Clear security context on any authentication error
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Extract JWT token from request Authorization header.
     * 
     * @param request HTTP request
     * @return JWT token string or null if not found/invalid format
     */
    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            String token = bearerToken.substring(7);
            log.debug("Extracted JWT token from Authorization header");
            return token;
        }
        
        return null;
    }

    /**
     * Check if request should skip JWT authentication.
     * Useful for public endpoints that don't require authentication.
     * 
     * @param request HTTP request
     * @return true if request should skip JWT processing
     */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        
        // Skip JWT processing for public endpoints only
        // Note: /auth/me requires authentication, so don't skip it
        return path.equals("/api/v1/auth/login") ||
               path.equals("/api/v1/auth/register") ||
               path.equals("/api/v1/auth/health") ||
               path.startsWith("/actuator/health") ||
               path.startsWith("/actuator/info") ||
               path.equals("/") ||
               path.startsWith("/swagger-") ||
               path.startsWith("/v3/api-docs") ||
               path.startsWith("/error");
    }
}