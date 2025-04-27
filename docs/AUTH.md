# Authentication & Authorization Documentation

## Overview

The Ticketing System implements a comprehensive authentication and authorization system using JWT tokens and role-based access control (RBAC). This ensures secure access to resources and proper permission management across different user types.

## Authentication Flow

### JWT Token-Based Authentication

1. **User Login**: Credentials validated against database
2. **Token Generation**: JWT token created with user claims
3. **Token Storage**: Client stores token (localStorage/sessionStorage)
4. **Request Authentication**: Token sent in Authorization header
5. **Token Validation**: Server validates token on each request

### Token Structure

```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "user_id",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "USER",
    "iat": 1642001234,
    "exp": 1642087634
  },
  "signature": "..."
}
```

## User Roles & Permissions

### Role Hierarchy

```
ADMIN (Full System Access)
  ↓
SUPPORT_AGENT (Ticket Management)
  ↓
USER (Personal Tickets Only)
```

### Permission Matrix

| Action | USER | SUPPORT_AGENT | ADMIN |
|--------|------|---------------|-------|
| Create Ticket | ✅ Own | ✅ | ✅ |
| View Tickets | ✅ Own | ✅ Assigned/All | ✅ All |
| Update Ticket Details | ✅ Own | ✅ Assigned | ✅ All |
| Change Ticket Status | ❌ | ✅ Assigned | ✅ All |
| Assign Tickets | ❌ | ✅ Limited | ✅ All |
| Add Comments | ✅ Own Tickets | ✅ Assigned | ✅ All |
| Upload Attachments | ✅ Own Tickets | ✅ Assigned | ✅ All |
| Rate Tickets | ✅ Own Resolved | ❌ | ❌ |
| Manage Users | ❌ | ❌ | ✅ |
| View Statistics | ✅ Own | ✅ Limited | ✅ All |
| System Configuration | ❌ | ❌ | ✅ |

## Security Implementation

### Backend Security (Spring Boot)

#### Security Configuration

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> 
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/v1/tickets").hasAnyRole("USER", "SUPPORT_AGENT", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/v1/tickets/*/assign").hasAnyRole("SUPPORT_AGENT", "ADMIN")
                .anyRequest().authenticated())
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        
        return http.build();
    }
}
```

#### JWT Authentication Filter

```java
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    
    @Override
    protected void doFilterInternal(HttpServletRequest request, 
                                  HttpServletResponse response, 
                                  FilterChain filterChain) throws ServletException, IOException {
        
        String token = extractTokenFromRequest(request);
        
        if (token != null && jwtTokenProvider.validateToken(token)) {
            Authentication authentication = jwtTokenProvider.getAuthentication(token);
            SecurityContextHolder.getContext().setAuthentication(authentication);
        }
        
        filterChain.doFilter(request, response);
    }
}
```

#### Method-Level Security

```java
@PreAuthorize("hasRole('ADMIN') or @ticketSecurityService.canAccessTicket(#ticketId, authentication.name)")
public TicketDto getTicket(Long ticketId) {
    // Implementation
}

@PreAuthorize("@ticketSecurityService.isTicketOwner(#ticketId, authentication.name) or hasRole('ADMIN')")
public void updateTicket(Long ticketId, UpdateTicketRequest request) {
    // Implementation
}
```

### Password Security

#### Hashing Strategy
- **Algorithm**: BCrypt with work factor 12
- **Salt**: Automatically generated per password
- **Validation**: Constant-time comparison

```java
@Service
public class PasswordService {
    
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(12);
    
    public String hashPassword(String plainPassword) {
        return passwordEncoder.encode(plainPassword);
    }
    
    public boolean verifyPassword(String plainPassword, String hashedPassword) {
        return passwordEncoder.matches(plainPassword, hashedPassword);
    }
}
```

#### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter  
- At least one digit
- At least one special character
- Maximum 128 characters

### Token Management

#### Token Configuration
```properties
# JWT Configuration
jwt.secret=${JWT_SECRET:your-secret-key-here}
jwt.expiration=86400000  # 24 hours in milliseconds
jwt.refresh-expiration=604800000  # 7 days in milliseconds
```

#### Token Blacklisting
```java
@Service
public class TokenBlacklistService {
    
    private final RedisTemplate<String, String> redisTemplate;
    
    public void blacklistToken(String token) {
        long expiration = jwtTokenProvider.getExpiration(token);
        long ttl = expiration - System.currentTimeMillis();
        
        if (ttl > 0) {
            redisTemplate.opsForValue().set("blacklist:" + token, "true", 
                Duration.ofMilliseconds(ttl));
        }
    }
    
    public boolean isTokenBlacklisted(String token) {
        return Boolean.TRUE.equals(redisTemplate.hasKey("blacklist:" + token));
    }
}
```

## Frontend Security (Next.js)

### Authentication Context

```typescript
interface AuthContext {
  user: User | null;
  token: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  hasRole: (role: string) => boolean;
  hasPermission: (permission: string) => boolean;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken && isValidToken(storedToken)) {
      setToken(storedToken);
      fetchUserProfile(storedToken);
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const response = await api.post('/auth/login', credentials);
    const { user, token } = response.data;
    
    localStorage.setItem('token', token);
    setToken(token);
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    api.post('/auth/logout').catch(() => {}); // Best effort
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, hasRole, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};
```

### Protected Routes

```typescript
export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  requiredRole?: string;
  requiredPermission?: string;
}> = ({ children, requiredRole, requiredPermission }) => {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else if (requiredRole && !hasRole(user.role, requiredRole)) {
        router.push('/unauthorized');
      } else if (requiredPermission && !hasPermission(user.role, requiredPermission)) {
        router.push('/unauthorized');
      }
    }
  }, [user, isLoading, requiredRole, requiredPermission]);

  if (isLoading) return <LoadingSpinner />;
  if (!user) return null;
  if (requiredRole && !hasRole(user.role, requiredRole)) return null;
  if (requiredPermission && !hasPermission(user.role, requiredPermission)) return null;

  return <>{children}</>;
};
```

### API Client Security

```typescript
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  timeout: 10000,
});

// Request interceptor to add auth token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

## Security Best Practices

### Input Validation
- Server-side validation for all inputs
- SQL injection prevention with parameterized queries
- XSS prevention with input sanitization
- CSRF protection with SameSite cookies

### Rate Limiting
```java
@Component
public class RateLimitingFilter implements Filter {
    
    private final RedisTemplate<String, String> redisTemplate;
    
    @Override
    public void doFilter(ServletRequest request, ServletResponse response, 
                        FilterChain chain) throws IOException, ServletException {
        
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        String clientId = getClientIdentifier(httpRequest);
        String endpoint = httpRequest.getRequestURI();
        
        RateLimit rateLimit = getRateLimit(endpoint);
        if (isRateLimitExceeded(clientId, endpoint, rateLimit)) {
            ((HttpServletResponse) response).setStatus(429);
            return;
        }
        
        incrementRequestCount(clientId, endpoint, rateLimit);
        chain.doFilter(request, response);
    }
}
```

### CORS Configuration
```java
@Configuration
public class CorsConfig {
    
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(Arrays.asList("https://*.yourdomain.com"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
```

## Session Management

### Token Refresh Strategy
- Access tokens: 24 hours expiration
- Refresh tokens: 7 days expiration
- Automatic token refresh on API calls
- Secure refresh token storage

### Logout Handling
- Token blacklisting on logout
- Clear all client-side storage
- Revoke refresh tokens
- Audit log entry

## Audit and Compliance

### Security Logging
```java
@Aspect
@Component
public class SecurityAuditAspect {
    
    @AfterReturning("@annotation(org.springframework.security.access.prepost.PreAuthorize)")
    public void logSecurityEvent(JoinPoint joinPoint) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String username = auth != null ? auth.getName() : "anonymous";
        String action = joinPoint.getSignature().toShortString();
        
        auditLogger.info("Security action: {} by user: {}", action, username);
    }
}
```

### Compliance Requirements
- GDPR: User data protection and right to erasure
- SOC 2: Access controls and monitoring
- ISO 27001: Information security management

## Incident Response

### Security Incident Procedures
1. **Detection**: Automated monitoring and alerting
2. **Isolation**: Immediate account lockdown if compromised
3. **Investigation**: Audit log analysis and forensics
4. **Recovery**: Password resets and token revocation
5. **Documentation**: Incident report and lessons learned

### Emergency Procedures
- Admin override capabilities
- Emergency access procedures
- Backup authentication methods
- Communication protocols