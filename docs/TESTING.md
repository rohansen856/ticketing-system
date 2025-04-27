# Testing Strategy

## Overview

This document outlines the comprehensive testing strategy for the Ticketing System, covering unit tests, integration tests, end-to-end tests, and testing best practices for both backend and frontend components.

## Testing Pyramid

```
                    /\
                   /  \
                  /E2E \
                 /Tests \
                /________\
               /          \
              /Integration \
             /    Tests     \
            /________________\
           /                  \
          /    Unit Tests      \
         /______________________\
```

### Test Distribution
- **Unit Tests (70%)**: Fast, isolated tests for individual components
- **Integration Tests (20%)**: Tests for component interactions
- **End-to-End Tests (10%)**: Full user journey testing

## Backend Testing (Spring Boot)

### Testing Framework Stack
- **JUnit 5**: Core testing framework
- **Spring Boot Test**: Spring-specific testing utilities
- **Mockito**: Mocking framework
- **Testcontainers**: Integration testing with real databases
- **WireMock**: HTTP service mocking
- **AssertJ**: Fluent assertion library

### Unit Testing

#### Service Layer Testing
```java
// src/test/java/com/ticketing/service/TicketServiceTest.java
@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock
    private TicketRepository ticketRepository;
    
    @Mock
    private UserRepository userRepository;
    
    @Mock
    private EmailService emailService;
    
    @InjectMocks
    private TicketService ticketService;

    @Test
    @DisplayName("Should create ticket successfully")
    void shouldCreateTicketSuccessfully() {
        // Given
        User user = TestDataBuilder.createUser();
        CreateTicketRequest request = TestDataBuilder.createTicketRequest();
        Ticket expectedTicket = TestDataBuilder.createTicket();
        
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(expectedTicket);
        
        // When
        TicketDto result = ticketService.createTicket(user.getId(), request);
        
        // Then
        assertThat(result).isNotNull();
        assertThat(result.getTitle()).isEqualTo(request.getTitle());
        assertThat(result.getStatus()).isEqualTo(TicketStatus.OPEN);
        
        verify(ticketRepository).save(any(Ticket.class));
        verify(emailService).sendTicketCreatedEmail(any(User.class), any(Ticket.class));
    }

    @Test
    @DisplayName("Should throw exception when user not found")
    void shouldThrowExceptionWhenUserNotFound() {
        // Given
        Long userId = 1L;
        CreateTicketRequest request = TestDataBuilder.createTicketRequest();
        
        when(userRepository.findById(userId)).thenReturn(Optional.empty());
        
        // When & Then
        assertThatThrownBy(() -> ticketService.createTicket(userId, request))
            .isInstanceOf(UserNotFoundException.class)
            .hasMessage("User not found with id: " + userId);
            
        verify(ticketRepository, never()).save(any());
        verify(emailService, never()).sendTicketCreatedEmail(any(), any());
    }
    
    @ParameterizedTest
    @EnumSource(TicketStatus.class)
    @DisplayName("Should update ticket status correctly")
    void shouldUpdateTicketStatusCorrectly(TicketStatus newStatus) {
        // Given
        Ticket ticket = TestDataBuilder.createTicket();
        User user = TestDataBuilder.createUser();
        
        when(ticketRepository.findById(ticket.getId())).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(ticket);
        
        // When
        ticketService.updateTicketStatus(ticket.getId(), newStatus, user.getId());
        
        // Then
        verify(ticketRepository).save(argThat(savedTicket -> 
            savedTicket.getStatus() == newStatus));
    }
}
```

#### Repository Layer Testing
```java
// src/test/java/com/ticketing/repository/TicketRepositoryTest.java
@DataJpaTest
class TicketRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;
    
    @Autowired
    private TicketRepository ticketRepository;

    @Test
    @DisplayName("Should find tickets by status")
    void shouldFindTicketsByStatus() {
        // Given
        User user = TestDataBuilder.createUser();
        entityManager.persistAndFlush(user);
        
        Ticket openTicket = TestDataBuilder.createTicket(user, TicketStatus.OPEN);
        Ticket closedTicket = TestDataBuilder.createTicket(user, TicketStatus.CLOSED);
        
        entityManager.persistAndFlush(openTicket);
        entityManager.persistAndFlush(closedTicket);
        
        // When
        List<Ticket> openTickets = ticketRepository.findByStatus(TicketStatus.OPEN);
        
        // Then
        assertThat(openTickets).hasSize(1);
        assertThat(openTickets.get(0).getStatus()).isEqualTo(TicketStatus.OPEN);
    }

    @Test
    @DisplayName("Should find tickets by user and status with pagination")
    void shouldFindTicketsByUserAndStatusWithPagination() {
        // Given
        User user = TestDataBuilder.createUser();
        entityManager.persistAndFlush(user);
        
        List<Ticket> tickets = IntStream.range(0, 15)
            .mapToObj(i -> TestDataBuilder.createTicket(user, TicketStatus.OPEN))
            .map(entityManager::persistAndFlush)
            .collect(toList());
        
        Pageable pageable = PageRequest.of(0, 10, Sort.by("createdAt").descending());
        
        // When
        Page<Ticket> result = ticketRepository.findByCreatedByIdAndStatus(
            user.getId(), TicketStatus.OPEN, pageable);
        
        // Then
        assertThat(result.getContent()).hasSize(10);
        assertThat(result.getTotalElements()).isEqualTo(15);
        assertThat(result.getTotalPages()).isEqualTo(2);
    }
}
```

#### Controller Layer Testing
```java
// src/test/java/com/ticketing/controller/TicketControllerTest.java
@WebMvcTest(TicketController.class)
class TicketControllerTest {

    @Autowired
    private MockMvc mockMvc;
    
    @MockBean
    private TicketService ticketService;
    
    @MockBean
    private JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    
    @MockBean
    private JwtTokenProvider jwtTokenProvider;
    
    @Test
    @DisplayName("Should create ticket successfully")
    @WithMockUser(roles = "USER")
    void shouldCreateTicketSuccessfully() throws Exception {
        // Given
        CreateTicketRequest request = TestDataBuilder.createTicketRequest();
        TicketDto response = TestDataBuilder.createTicketDto();
        
        when(ticketService.createTicket(anyLong(), any(CreateTicketRequest.class)))
            .thenReturn(response);
        
        // When & Then
        mockMvc.perform(post("/api/v1/tickets")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.title").value(request.getTitle()))
                .andExpected(jsonPath("$.data.status").value("OPEN"));
    }

    @Test
    @DisplayName("Should return validation error for invalid request")
    @WithMockUser(roles = "USER")
    void shouldReturnValidationErrorForInvalidRequest() throws Exception {
        // Given
        CreateTicketRequest invalidRequest = CreateTicketRequest.builder()
            .title("") // Invalid: empty title
            .description("Short") // Invalid: too short
            .build();
        
        // When & Then
        mockMvc.perform(post("/api/v1/tickets")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("Should require authentication")
    void shouldRequireAuthentication() throws Exception {
        // Given
        CreateTicketRequest request = TestDataBuilder.createTicketRequest();
        
        // When & Then
        mockMvc.perform(post("/api/v1/tickets")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }
}
```

### Integration Testing

#### Database Integration Tests
```java
// src/test/java/com/ticketing/integration/TicketIntegrationTest.java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class TicketIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("testdb")
            .withUsername("test")
            .withPassword("test");

    @Container
    static GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine")
            .withExposedPorts(6379);

    @Autowired
    private TestRestTemplate restTemplate;
    
    @Autowired
    private TicketRepository ticketRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.redis.host", redis::getHost);
        registry.add("spring.redis.port", () -> redis.getMappedPort(6379));
    }

    @Test
    @Transactional
    void shouldCreateTicketEndToEnd() {
        // Given
        User user = createAndSaveUser();
        String token = generateAuthToken(user);
        
        CreateTicketRequest request = CreateTicketRequest.builder()
            .title("Integration Test Ticket")
            .description("This is a test ticket created during integration testing")
            .priority(TicketPriority.HIGH)
            .build();
        
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        HttpEntity<CreateTicketRequest> entity = new HttpEntity<>(request, headers);
        
        // When
        ResponseEntity<ApiResponse<TicketDto>> response = restTemplate.exchange(
            "/api/v1/tickets",
            HttpMethod.POST,
            entity,
            new ParameterizedTypeReference<ApiResponse<TicketDto>>() {}
        );
        
        // Then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody().isSuccess()).isTrue();
        assertThat(response.getBody().getData().getTitle()).isEqualTo(request.getTitle());
        
        // Verify database persistence
        List<Ticket> tickets = ticketRepository.findByCreatedById(user.getId());
        assertThat(tickets).hasSize(1);
        assertThat(tickets.get(0).getTitle()).isEqualTo(request.getTitle());
    }
}
```

#### Security Integration Tests
```java
// src/test/java/com/ticketing/security/SecurityIntegrationTest.java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SecurityIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    void shouldDenyAccessWithoutAuthentication() {
        // When
        ResponseEntity<String> response = restTemplate.getForEntity("/api/v1/tickets", String.class);
        
        // Then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void shouldDenyAccessWithInvalidToken() {
        // Given
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth("invalid-token");
        HttpEntity<?> entity = new HttpEntity<>(headers);
        
        // When
        ResponseEntity<String> response = restTemplate.exchange(
            "/api/v1/tickets",
            HttpMethod.GET,
            entity,
            String.class
        );
        
        // Then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void shouldAllowAccessWithValidToken() {
        // Given
        User user = createTestUser();
        String token = generateValidToken(user);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        HttpEntity<?> entity = new HttpEntity<>(headers);
        
        // When
        ResponseEntity<String> response = restTemplate.exchange(
            "/api/v1/tickets",
            HttpMethod.GET,
            entity,
            String.class
        );
        
        // Then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    }
}
```

## Frontend Testing (Next.js)

### Testing Framework Stack
- **Jest**: JavaScript testing framework
- **React Testing Library**: React component testing
- **MSW (Mock Service Worker)**: API mocking
- **Cypress**: End-to-end testing
- **Playwright**: Cross-browser testing

### Unit Testing

#### Component Testing
```typescript
// __tests__/components/ticket-card.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TicketCard } from '@/components/features/ticket-card'
import { mockTicket } from '../__mocks__/tickets'

const createQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
})

const renderWithQueryClient = (component: React.ReactElement) => {
  const queryClient = createQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      {component}
    </QueryClientProvider>
  )
}

describe('TicketCard', () => {
  it('renders ticket information correctly', () => {
    renderWithQueryClient(<TicketCard ticket={mockTicket} />)
    
    expect(screen.getByText(mockTicket.title)).toBeInTheDocument()
    expect(screen.getByText(mockTicket.status)).toBeInTheDocument()
    expect(screen.getByText(`Created by ${mockTicket.createdBy.username}`)).toBeInTheDocument()
  })

  it('calls onStatusChange when status button is clicked', async () => {
    const onStatusChange = jest.fn()
    
    renderWithQueryClient(
      <TicketCard 
        ticket={mockTicket} 
        onStatusChange={onStatusChange}
        showActions={true}
      />
    )
    
    const statusButton = screen.getByRole('button', { name: /change status/i })
    fireEvent.click(statusButton)
    
    const inProgressOption = screen.getByText('In Progress')
    fireEvent.click(inProgressOption)
    
    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledWith(mockTicket.id, 'IN_PROGRESS')
    })
  })

  it('shows correct status badge color', () => {
    const openTicket = { ...mockTicket, status: 'OPEN' as const }
    renderWithQueryClient(<TicketCard ticket={openTicket} />)
    
    const statusBadge = screen.getByText('OPEN')
    expect(statusBadge).toHaveClass('bg-blue-100', 'text-blue-800')
  })

  it('handles long descriptions with truncation', () => {
    const longDescription = 'A'.repeat(200)
    const ticketWithLongDesc = { ...mockTicket, description: longDescription }
    
    renderWithQueryClient(<TicketCard ticket={ticketWithLongDesc} />)
    
    const description = screen.getByText(/A+\.\.\./)
    expect(description.textContent?.length).toBeLessThan(160)
  })
})
```

#### Hook Testing
```typescript
// __tests__/hooks/use-tickets.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useTickets } from '@/hooks/use-tickets'
import { server } from '../__mocks__/server'
import { rest } from 'msw'

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

describe('useTickets', () => {
  it('fetches tickets successfully', async () => {
    const { result } = renderHook(() => useTickets(), {
      wrapper: createWrapper(),
    })
    
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    
    expect(result.current.data).toBeDefined()
    expect(result.current.data?.tickets).toHaveLength(2)
    expect(result.current.error).toBeNull()
  })

  it('handles API errors', async () => {
    server.use(
      rest.get('/api/v1/tickets', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ message: 'Server error' }))
      })
    )
    
    const { result } = renderHook(() => useTickets(), {
      wrapper: createWrapper(),
    })
    
    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })
    
    expect(result.current.error).toBeDefined()
    expect(result.current.data).toBeUndefined()
  })

  it('filters tickets correctly', async () => {
    const filters = { status: 'OPEN', priority: 'HIGH' }
    
    const { result } = renderHook(() => useTickets(filters), {
      wrapper: createWrapper(),
    })
    
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    
    // Verify that the request was made with correct query parameters
    expect(result.current.data?.tickets.every(ticket => 
      ticket.status === 'OPEN' && ticket.priority === 'HIGH'
    )).toBe(true)
  })
})
```

#### Form Testing
```typescript
// __tests__/components/forms/create-ticket-form.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CreateTicketForm } from '@/components/forms/create-ticket-form'

describe('CreateTicketForm', () => {
  const mockOnSubmit = jest.fn()

  beforeEach(() => {
    mockOnSubmit.mockClear()
  })

  it('submits form with valid data', async () => {
    const user = userEvent.setup()
    render(<CreateTicketForm onSubmit={mockOnSubmit} />)
    
    await user.type(screen.getByLabelText(/title/i), 'Test Ticket')
    await user.type(screen.getByLabelText(/description/i), 'This is a test ticket description')
    await user.selectOptions(screen.getByLabelText(/priority/i), 'HIGH')
    
    await user.click(screen.getByRole('button', { name: /create ticket/i }))
    
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        title: 'Test Ticket',
        description: 'This is a test ticket description',
        priority: 'HIGH',
      })
    })
  })

  it('shows validation errors for invalid data', async () => {
    const user = userEvent.setup()
    render(<CreateTicketForm onSubmit={mockOnSubmit} />)
    
    // Try to submit without filling required fields
    await user.click(screen.getByRole('button', { name: /create ticket/i }))
    
    await waitFor(() => {
      expect(screen.getByText(/title must be at least 5 characters/i)).toBeInTheDocument()
      expect(screen.getByText(/description must be at least 20 characters/i)).toBeInTheDocument()
    })
    
    expect(mockOnSubmit).not.toHaveBeenCalled()
  })

  it('disables submit button while submitting', async () => {
    const user = userEvent.setup()
    const slowOnSubmit = jest.fn(() => new Promise(resolve => setTimeout(resolve, 1000)))
    
    render(<CreateTicketForm onSubmit={slowOnSubmit} />)
    
    await user.type(screen.getByLabelText(/title/i), 'Test Ticket')
    await user.type(screen.getByLabelText(/description/i), 'This is a test ticket description')
    
    const submitButton = screen.getByRole('button', { name: /create ticket/i })
    await user.click(submitButton)
    
    expect(submitButton).toBeDisabled()
    expect(screen.getByText(/creating/i)).toBeInTheDocument()
  })
})
```

### Integration Testing

#### Page Testing
```typescript
// __tests__/pages/tickets.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import { useRouter } from 'next/router'
import TicketsPage from '@/pages/tickets'
import { AuthProvider } from '@/contexts/auth-context'
import { server } from '../__mocks__/server'

// Mock Next.js router
jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}))

const mockRouterPush = jest.fn()
;(useRouter as jest.Mock).mockReturnValue({
  push: mockRouterPush,
  pathname: '/tickets',
  query: {},
})

const renderWithAuth = (component: React.ReactElement, user = mockUser) => {
  return render(
    <AuthProvider initialUser={user}>
      {component}
    </AuthProvider>
  )
}

describe('Tickets Page', () => {
  it('renders tickets list for authenticated user', async () => {
    renderWithAuth(<TicketsPage />)
    
    await waitFor(() => {
      expect(screen.getByText('My Tickets')).toBeInTheDocument()
    })
    
    expect(screen.getByText('Test Ticket 1')).toBeInTheDocument()
    expect(screen.getByText('Test Ticket 2')).toBeInTheDocument()
  })

  it('redirects to login for unauthenticated user', () => {
    renderWithAuth(<TicketsPage />, null)
    
    expect(mockRouterPush).toHaveBeenCalledWith('/login')
  })

  it('shows empty state when no tickets exist', async () => {
    server.use(
      rest.get('/api/v1/tickets', (req, res, ctx) => {
        return res(ctx.json({ 
          success: true, 
          data: { 
            tickets: [], 
            pagination: { totalElements: 0 } 
          } 
        }))
      })
    )
    
    renderWithAuth(<TicketsPage />)
    
    await waitFor(() => {
      expect(screen.getByText(/no tickets found/i)).toBeInTheDocument()
    })
  })
})
```

## End-to-End Testing

### Cypress Tests
```typescript
// cypress/e2e/ticket-management.cy.ts
describe('Ticket Management', () => {
  beforeEach(() => {
    cy.login('user@example.com', 'password123')
    cy.visit('/tickets')
  })

  it('should create a new ticket', () => {
    cy.get('[data-cy=create-ticket-button]').click()
    
    cy.get('[data-cy=ticket-title-input]').type('E2E Test Ticket')
    cy.get('[data-cy=ticket-description-textarea]').type('This ticket was created during E2E testing')
    cy.get('[data-cy=ticket-priority-select]').select('High')
    
    cy.get('[data-cy=submit-ticket-button]').click()
    
    cy.get('[data-cy=success-toast]').should('be.visible')
    cy.get('[data-cy=ticket-list]').should('contain', 'E2E Test Ticket')
  })

  it('should update ticket status', () => {
    cy.get('[data-cy=ticket-card]').first().within(() => {
      cy.get('[data-cy=status-dropdown]').click()
      cy.get('[data-cy=status-option-in-progress]').click()
    })
    
    cy.get('[data-cy=success-toast]').should('be.visible')
    cy.get('[data-cy=ticket-card]').first().should('contain', 'In Progress')
  })

  it('should add comment to ticket', () => {
    cy.get('[data-cy=ticket-card]').first().click()
    
    cy.get('[data-cy=comment-textarea]').type('This is a test comment')
    cy.get('[data-cy=add-comment-button]').click()
    
    cy.get('[data-cy=comment-list]').should('contain', 'This is a test comment')
  })

  it('should search tickets', () => {
    cy.get('[data-cy=search-input]').type('E2E Test')
    cy.get('[data-cy=search-button]').click()
    
    cy.get('[data-cy=ticket-list]').should('contain', 'E2E Test Ticket')
    cy.get('[data-cy=ticket-card]').should('have.length.at.least', 1)
  })
})

describe('Admin Panel', () => {
  beforeEach(() => {
    cy.login('admin@example.com', 'admin123')
    cy.visit('/admin')
  })

  it('should manage users', () => {
    cy.get('[data-cy=users-tab]').click()
    
    cy.get('[data-cy=create-user-button]').click()
    cy.get('[data-cy=username-input]').type('newuser')
    cy.get('[data-cy=email-input]').type('newuser@example.com')
    cy.get('[data-cy=password-input]').type('password123')
    cy.get('[data-cy=role-select]').select('User')
    cy.get('[data-cy=create-user-submit]').click()
    
    cy.get('[data-cy=users-table]').should('contain', 'newuser@example.com')
  })

  it('should view system statistics', () => {
    cy.get('[data-cy=stats-total-tickets]').should('be.visible')
    cy.get('[data-cy=stats-open-tickets]').should('be.visible')
    cy.get('[data-cy=stats-total-users]').should('be.visible')
  })
})
```

### Playwright Tests
```typescript
// tests/e2e/auth.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('should login successfully', async ({ page }) => {
    await page.goto('/login')
    
    await page.fill('[data-testid=email-input]', 'user@example.com')
    await page.fill('[data-testid=password-input]', 'password123')
    await page.click('[data-testid=login-button]')
    
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('[data-testid=user-menu]')).toBeVisible()
  })

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login')
    
    await page.fill('[data-testid=email-input]', 'user@example.com')
    await page.fill('[data-testid=password-input]', 'wrongpassword')
    await page.click('[data-testid=login-button]')
    
    await expect(page.locator('[data-testid=error-message]'))
      .toHaveText('Invalid credentials')
  })

  test('should logout successfully', async ({ page }) => {
    await page.goto('/login')
    await page.fill('[data-testid=email-input]', 'user@example.com')
    await page.fill('[data-testid=password-input]', 'password123')
    await page.click('[data-testid=login-button]')
    
    await page.click('[data-testid=user-menu]')
    await page.click('[data-testid=logout-button]')
    
    await expect(page).toHaveURL('/login')
  })
})
```

## Performance Testing

### Load Testing with K6
```javascript
// tests/performance/load-test.js
import http from 'k6/http'
import { check, sleep } from 'k6'

export let options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up
    { duration: '5m', target: 50 }, // Stay at 50 users
    { duration: '2m', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.05'],   // Less than 5% failure rate
  },
}

const BASE_URL = 'https://api.yourdomain.com/api/v1'
let authToken

export function setup() {
  // Login to get auth token
  const loginResponse = http.post(`${BASE_URL}/auth/login`, {
    username: 'testuser',
    password: 'testpass',
  })
  
  check(loginResponse, {
    'login successful': (r) => r.status === 200,
  })
  
  return { token: loginResponse.json('data.token') }
}

export default function(data) {
  const headers = {
    'Authorization': `Bearer ${data.token}`,
    'Content-Type': 'application/json',
  }
  
  // Get tickets
  const ticketsResponse = http.get(`${BASE_URL}/tickets`, { headers })
  check(ticketsResponse, {
    'tickets retrieved': (r) => r.status === 200,
  })
  
  // Create ticket
  const createResponse = http.post(`${BASE_URL}/tickets`, {
    title: `Load Test Ticket ${Date.now()}`,
    description: 'This ticket was created during load testing',
    priority: 'MEDIUM',
  }, { headers })
  
  check(createResponse, {
    'ticket created': (r) => r.status === 201,
  })
  
  sleep(1)
}
```

## Test Data Management

### Test Data Builders
```java
// src/test/java/com/ticketing/testutil/TestDataBuilder.java
public class TestDataBuilder {
    
    public static User createUser() {
        return User.builder()
            .id(1L)
            .username("testuser")
            .email("test@example.com")
            .firstName("Test")
            .lastName("User")
            .role(UserRole.USER)
            .isActive(true)
            .build();
    }
    
    public static Ticket createTicket() {
        return createTicket(createUser(), TicketStatus.OPEN);
    }
    
    public static Ticket createTicket(User user, TicketStatus status) {
        return Ticket.builder()
            .id(1L)
            .title("Test Ticket")
            .description("This is a test ticket")
            .status(status)
            .priority(TicketPriority.MEDIUM)
            .createdBy(user)
            .createdAt(LocalDateTime.now())
            .build();
    }
    
    public static CreateTicketRequest createTicketRequest() {
        return CreateTicketRequest.builder()
            .title("New Test Ticket")
            .description("This is a new test ticket")
            .priority(TicketPriority.HIGH)
            .build();
    }
}
```

### Mock Data for Frontend
```typescript
// __mocks__/tickets.ts
export const mockTicket: Ticket = {
  id: 1,
  title: 'Mock Ticket',
  description: 'This is a mock ticket for testing',
  status: 'OPEN',
  priority: 'MEDIUM',
  createdBy: {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
  },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
}

export const mockTickets: Ticket[] = [
  mockTicket,
  {
    ...mockTicket,
    id: 2,
    title: 'Second Mock Ticket',
    status: 'IN_PROGRESS',
  },
]

export const mockPaginatedResponse: PaginatedResponse<Ticket> = {
  tickets: mockTickets,
  pagination: {
    page: 0,
    size: 10,
    totalElements: 2,
    totalPages: 1,
  },
}
```

## Test Configuration

### Backend Test Configuration
```yaml
# src/test/resources/application-test.yml
spring:
  datasource:
    url: jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE
    driver-class-name: org.h2.Driver
    username: sa
    password: 
  
  jpa:
    hibernate:
      ddl-auto: create-drop
    show-sql: true
    properties:
      hibernate:
        dialect: org.hibernate.dialect.H2Dialect
  
  redis:
    host: localhost
    port: 6370 # Different port for testing
  
  mail:
    host: localhost
    port: 3025 # MockSMTP port

jwt:
  secret: test-secret-key
  expiration: 3600000 # 1 hour for testing

logging:
  level:
    com.ticketing: DEBUG
    org.springframework.security: DEBUG
```

### Frontend Test Configuration
```javascript
// jest.config.js
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testEnvironment: 'jest-environment-jsdom',
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/pages/_app.tsx',
    '!src/pages/_document.tsx',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
}

module.exports = createJestConfig(customJestConfig)
```

## Continuous Integration

### GitHub Actions Test Workflow
```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: testdb
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up JDK 17
      uses: actions/setup-java@v3
      with:
        java-version: '17'
        distribution: 'temurin'
        
    - name: Cache Maven packages
      uses: actions/cache@v3
      with:
        path: ~/.m2
        key: ${{ runner.os }}-m2-${{ hashFiles('**/pom.xml') }}
        
    - name: Run tests
      run: |
        cd backend
        ./mvnw test
        
    - name: Generate test report
      run: |
        cd backend
        ./mvnw jacoco:report
        
    - name: Upload coverage to Codecov
      uses: codecov/codecov-action@v3
      with:
        file: ./backend/target/site/jacoco/jacoco.xml

  frontend-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: frontend/package-lock.json
        
    - name: Install dependencies
      run: |
        cd frontend
        npm ci
        
    - name: Run tests
      run: |
        cd frontend
        npm run test:coverage
        
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: ./frontend/coverage/lcov.info

  e2e-tests:
    runs-on: ubuntu-latest
    needs: [backend-tests, frontend-tests]
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Run E2E tests
      run: |
        docker-compose up -d
        npm run test:e2e
        docker-compose down
```

This comprehensive testing strategy ensures high code quality, reliability, and maintainability of the ticketing system.