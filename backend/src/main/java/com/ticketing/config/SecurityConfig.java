package com.ticketing.config;

import com.ticketing.security.CustomUserDetailsService;
import com.ticketing.security.JwtAuthenticationEntryPoint;
import com.ticketing.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Security configuration for the Ticketing System.
 * 
 * Configures:
 * - JWT-based authentication
 * - Role-based access control
 * - CORS for frontend integration
 * - Method-level security
 * - Password encoding
 * - Session management (stateless)
 * 
 * Security Features:
 * - Stateless authentication with JWT
 * - BCrypt password hashing
 * - Role-based endpoint protection
 * - CORS support for frontend
 * - Method-level security annotations
 * - Custom authentication entry point
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService customUserDetailsService;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    /**
     * Configure HTTP security settings.
     * 
     * @param http HttpSecurity configuration
     * @return SecurityFilterChain
     * @throws Exception configuration errors
     */
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // Disable CSRF for stateless API
                .csrf(AbstractHttpConfigurer::disable)
                
                // Configure CORS
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                
                // Configure session management (stateless)
                .sessionManagement(session -> 
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                
                // Configure authentication entry point
                .exceptionHandling(exceptions -> 
                    exceptions.authenticationEntryPoint(jwtAuthenticationEntryPoint))
                
                // Configure authorization rules
                .authorizeHttpRequests(auth -> auth
                        // Public auth endpoints (no authentication required)
                        .requestMatchers("/api/v1/auth/login").permitAll()
                        .requestMatchers("/api/v1/auth/register").permitAll()
                        .requestMatchers("/api/v1/auth/health").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/actuator/info").permitAll()
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        
                        // Protected auth endpoints (require authentication)
                        .requestMatchers("/api/v1/auth/me").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        
                        // Admin-only endpoints
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/actuator/**").hasRole("ADMIN")
                        
                        // Ticket management endpoints
                        .requestMatchers(HttpMethod.POST, "/api/v1/tickets").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/tickets").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/tickets/*/status").hasAnyRole("SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/tickets/*/assign").hasAnyRole("SUPPORT_AGENT", "ADMIN")
                        
                        // Comment endpoints
                        .requestMatchers(HttpMethod.POST, "/api/v1/tickets/*/comments").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/tickets/*/comments").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        
                        // Attachment endpoints
                        .requestMatchers(HttpMethod.POST, "/api/v1/tickets/*/attachments").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/attachments/*").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        
                        // Rating endpoints
                        .requestMatchers(HttpMethod.POST, "/api/v1/tickets/*/rating").hasRole("USER")
                        
                        // User profile endpoints
                        .requestMatchers(HttpMethod.GET, "/api/v1/users/me").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/users/me").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        
                        // Statistics endpoints
                        .requestMatchers(HttpMethod.GET, "/api/v1/stats/user").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/stats/dashboard").hasAnyRole("SUPPORT_AGENT", "ADMIN")
                        
                        // All other requests require authentication
                        .anyRequest().authenticated()
                )
                
                // Add JWT filter before UsernamePasswordAuthenticationFilter
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * Configure CORS for frontend integration.
     * 
     * @return CorsConfigurationSource
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        // Allow origins (configure based on environment)
        configuration.setAllowedOrigins(List.of(
                "http://localhost:3000"
        ));
        
        // Allow methods
        configuration.setAllowedMethods(Arrays.asList(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));
        
        // Allow headers
        configuration.setAllowedHeaders(Arrays.asList(
                "Authorization",
                "Content-Type",
                "X-Requested-With",
                "Accept",
                "Origin",
                "Access-Control-Request-Method",
                "Access-Control-Request-Headers"
        ));
        
        // Expose headers
        configuration.setExposedHeaders(Arrays.asList(
                "Access-Control-Allow-Origin",
                "Access-Control-Allow-Credentials"
        ));
        
        // Allow credentials
        configuration.setAllowCredentials(true);
        
        // Cache preflight for 1 hour
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Password encoder bean for secure password hashing.
     * 
     * @return BCryptPasswordEncoder
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12); // Strength 12 for good security/performance balance
    }

    /**
     * Authentication provider configuration.
     * 
     * @return DaoAuthenticationProvider
     */
    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(customUserDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    /**
     * Authentication manager bean.
     * 
     * @param config AuthenticationConfiguration
     * @return AuthenticationManager
     * @throws Exception configuration errors
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}