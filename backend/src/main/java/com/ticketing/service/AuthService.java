package com.ticketing.service;

import com.ticketing.dto.request.LoginRequest;
import com.ticketing.dto.response.AuthResponse;
import com.ticketing.entity.User;
import com.ticketing.entity.enums.UserRole;
import com.ticketing.exception.AuthenticationException;
import com.ticketing.repository.UserRepository;
import com.ticketing.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Authentication service handling user login, registration, and token management.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    /**
     * Authenticate user and generate JWT tokens.
     */
    @Transactional
    public AuthResponse login(LoginRequest loginRequest) {
        try {
            // Authenticate user
            Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                    loginRequest.getUsernameOrEmail(),
                    loginRequest.getPassword()
                )
            );

            // Get user details from authentication principal
            User user = userRepository.findByUsernameOrEmail(
                loginRequest.getUsernameOrEmail(), 
                loginRequest.getUsernameOrEmail()
            ).orElseThrow(() -> new AuthenticationException("User not found"));

            // Generate tokens
            String accessToken = tokenProvider.generateToken(authentication);
            String refreshToken = tokenProvider.generateRefreshToken(user.getId());
            
            user.updateLastLogin();
            userRepository.save(user);

            log.info("User {} logged in successfully", user.getUsername());

            return AuthResponse.builder()
                .token(accessToken)
                .refreshToken(refreshToken)
                .user(AuthResponse.UserInfo.builder()
                    .id(user.getId())
                    .username(user.getUsername())
                    .email(user.getEmail())
                    .firstName(user.getFirstName())
                    .lastName(user.getLastName())
                    .role(user.getRole())
                    .build())
                .build();

        } catch (BadCredentialsException ex) {
            log.warn("Failed login attempt for: {}", loginRequest.getUsernameOrEmail());
            throw new AuthenticationException("Invalid username/email or password");
        }
    }

    /**
     * Register a new user (admin functionality).
     */
    @Transactional
    public AuthResponse register(String username, String email, String password, 
                               String firstName, String lastName, UserRole role) {
        
        // Check if user already exists
        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username already exists");
        }
        
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists");
        }

        // Create new user
        User user = User.builder()
            .username(username)
            .email(email)
            .passwordHash(passwordEncoder.encode(password))
            .firstName(firstName)
            .lastName(lastName)
            .role(role != null ? role : UserRole.USER)
            .isActive(true)
            .build();

        user = userRepository.save(user);

        log.info("New user registered: {} with role: {}", username, user.getRole());

        return AuthResponse.builder()
            .user(AuthResponse.UserInfo.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole())
                .build())
            .build();
    }
}