package com.ticketing;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Main Spring Boot application class for the Ticketing System.
 * 
 * This application provides a comprehensive ticketing system with:
 * - Role-based access control (User, Support Agent, Admin)
 * - JWT-based authentication
 * - Complete ticket lifecycle management
 * - Email notifications
 * - File attachments
 * - Audit logging
 * 
 * @author Ticketing System Team
 * @version 1.0.0
 */
@SpringBootApplication
@EnableJpaAuditing
@EnableAsync
public class TicketingApplication {

    public static void main(String[] args) {
        SpringApplication.run(TicketingApplication.class, args);
    }
}