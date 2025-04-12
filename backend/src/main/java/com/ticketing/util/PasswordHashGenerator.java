package com.ticketing.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordHashGenerator {
    public static void main(String[] args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(12);
        
        System.out.println("Generating BCrypt hashes with strength 12:");
        System.out.println("admin123: " + encoder.encode("admin123"));
        System.out.println("support123: " + encoder.encode("support123")); 
        System.out.println("user123: " + encoder.encode("user123"));
    }
}