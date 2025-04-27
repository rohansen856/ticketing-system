# Coding Guidelines

## Overview

This document establishes coding standards, best practices, and conventions for the Ticketing System project. Following these guidelines ensures code consistency, maintainability, and quality across the entire codebase.

## General Principles

### Code Quality Standards
1. **Readability First**: Code should be self-documenting and easy to understand
2. **SOLID Principles**: Follow Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion
3. **DRY (Don't Repeat Yourself)**: Avoid code duplication
4. **YAGNI (You Aren't Gonna Need It)**: Don't over-engineer
5. **Fail Fast**: Validate inputs early and provide clear error messages
6. **Security by Design**: Consider security implications in every decision

### Code Review Process
- All code must be reviewed before merging
- Reviewers should check for functionality, performance, security, and adherence to guidelines
- Use meaningful commit messages following conventional commits
- Address all review comments before merging

## Backend Guidelines (Java/Spring Boot)

### Project Structure
```
src/
├── main/
│   ├── java/com/ticketing/
│   │   ├── TicketingApplication.java
│   │   ├── config/              # Configuration classes
│   │   ├── controller/          # REST controllers
│   │   ├── dto/                 # Data Transfer Objects
│   │   ├── entity/              # JPA entities
│   │   ├── exception/           # Custom exceptions
│   │   ├── mapper/              # Object mappers
│   │   ├── repository/          # JPA repositories
│   │   ├── security/            # Security configurations
│   │   ├── service/             # Business logic
│   │   └── util/                # Utility classes
│   └── resources/
│       ├── application.yml
│       ├── db/migration/        # Flyway migrations
│       └── static/
└── test/                        # Test classes mirror main structure
```

### Naming Conventions

#### Classes
```java
// Use PascalCase for class names
public class TicketService { }
public class UserController { }
public class TicketNotFoundException extends RuntimeException { }

// Use descriptive names that indicate purpose
public class EmailNotificationService { }  // Good
public class ENS { }                        // Bad - unclear abbreviation
```

#### Methods
```java
// Use camelCase, start with verbs
public TicketDto createTicket(CreateTicketRequest request) { }
public boolean isTicketOwner(Long ticketId, String username) { }
public List<TicketDto> findTicketsByStatus(TicketStatus status) { }

// Use consistent naming patterns
public void validateTicketData() { }     // Good - clear action
public void checkTicket() { }            // Avoid - vague
```

#### Variables
```java
// Use camelCase, descriptive names
String userEmail = "user@example.com";
List<Ticket> openTickets = ticketRepository.findByStatus(TicketStatus.OPEN);
LocalDateTime ticketCreatedAt = ticket.getCreatedAt();

// Avoid abbreviations and single letters (except for loops)
String email = getEmail();     // Good
String e = getEmail();         // Bad
for (int i = 0; i < list.size(); i++) { } // Acceptable for simple loops
```

#### Constants
```java
// Use UPPER_SNAKE_CASE
public static final String DEFAULT_PRIORITY = "MEDIUM";
public static final int MAX_FILE_SIZE_MB = 10;
public static final long JWT_EXPIRATION_TIME = 86400000L;
```

### Code Style

#### Class Structure
```java
@Service
@RequiredArgsConstructor
@Slf4j
public class TicketService {
    
    // Constants first
    private static final int MAX_TITLE_LENGTH = 255;
    
    // Dependencies (final fields)
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    
    // Public methods first
    @Transactional
    public TicketDto createTicket(Long userId, CreateTicketRequest request) {
        validateCreateTicketRequest(request);
        
        User user = findUserById(userId);
        Ticket ticket = buildTicket(request, user);
        
        Ticket savedTicket = ticketRepository.save(ticket);
        emailService.sendTicketCreatedNotification(user, savedTicket);
        
        log.info("Created ticket with ID: {} for user: {}", savedTicket.getId(), user.getUsername());
        return TicketMapper.toDto(savedTicket);
    }
    
    // Private methods last
    private void validateCreateTicketRequest(CreateTicketRequest request) {
        if (StringUtils.isBlank(request.getTitle())) {
            throw new IllegalArgumentException("Ticket title cannot be empty");
        }
        if (request.getTitle().length() > MAX_TITLE_LENGTH) {
            throw new IllegalArgumentException("Ticket title too long");
        }
    }
    
    private User findUserById(Long userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));
    }
    
    private Ticket buildTicket(CreateTicketRequest request, User user) {
        return Ticket.builder()
            .title(request.getTitle())
            .description(request.getDescription())
            .priority(request.getPriority())
            .status(TicketStatus.OPEN)
            .createdBy(user)
            .createdAt(LocalDateTime.now())
            .build();
    }
}
```

#### Error Handling
```java
// Use specific exception types
public class TicketNotFoundException extends RuntimeException {
    public TicketNotFoundException(String message) {
        super(message);
    }
    
    public TicketNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}

// Handle exceptions at appropriate levels
@RestControllerAdvice
public class GlobalExceptionHandler {
    
    @ExceptionHandler(TicketNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleTicketNotFound(TicketNotFoundException ex) {
        ErrorResponse error = ErrorResponse.builder()
            .code("TICKET_NOT_FOUND")
            .message(ex.getMessage())
            .timestamp(LocalDateTime.now())
            .build();
            
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }
}
```

#### Data Access
```java
// Repository interface
@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {
    
    // Use descriptive query method names
    List<Ticket> findByCreatedByIdAndStatus(Long userId, TicketStatus status);
    
    Page<Ticket> findByStatusOrderByCreatedAtDesc(TicketStatus status, Pageable pageable);
    
    // Use @Query for complex queries
    @Query("""
        SELECT t FROM Ticket t 
        WHERE t.createdBy.id = :userId 
        AND t.status IN :statuses 
        AND t.createdAt >= :fromDate
        """)
    List<Ticket> findUserTicketsByStatusesAndDate(
        @Param("userId") Long userId,
        @Param("statuses") List<TicketStatus> statuses,
        @Param("fromDate") LocalDateTime fromDate
    );
}
```

#### Configuration
```java
// Use configuration classes for settings
@Configuration
@ConfigurationProperties(prefix = "app")
@Data
public class AppProperties {
    private Security security = new Security();
    private FileUpload fileUpload = new FileUpload();
    
    @Data
    public static class Security {
        private String jwtSecret;
        private long jwtExpiration = 86400000L; // Default 24 hours
    }
    
    @Data
    public static class FileUpload {
        private String uploadDir = "./uploads";
        private long maxFileSize = 10485760L; // 10MB
    }
}
```

### Validation and Security

#### Input Validation
```java
// Use Bean Validation annotations
@Data
@Builder
public class CreateTicketRequest {
    
    @NotBlank(message = "Title is required")
    @Size(min = 5, max = 255, message = "Title must be between 5 and 255 characters")
    private String title;
    
    @NotBlank(message = "Description is required")
    @Size(min = 20, max = 5000, message = "Description must be between 20 and 5000 characters")
    private String description;
    
    @NotNull(message = "Priority is required")
    private TicketPriority priority;
}

// Validate in controllers
@PostMapping("/tickets")
@PreAuthorize("hasRole('USER')")
public ResponseEntity<ApiResponse<TicketDto>> createTicket(
        @Valid @RequestBody CreateTicketRequest request,
        Authentication authentication) {
    
    Long userId = SecurityUtils.getCurrentUserId(authentication);
    TicketDto ticket = ticketService.createTicket(userId, request);
    
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(ApiResponse.success(ticket));
}
```

#### Security Best Practices
```java
// Use @PreAuthorize for method-level security
@PreAuthorize("hasRole('ADMIN') or @ticketSecurityService.isTicketOwner(#ticketId, authentication.name)")
public TicketDto updateTicket(Long ticketId, UpdateTicketRequest request) {
    // Implementation
}

// Sanitize inputs
public String sanitizeInput(String input) {
    return StringEscapeUtils.escapeHtml4(input.trim());
}

// Use parameterized queries (JPA does this automatically)
@Query("SELECT t FROM Ticket t WHERE t.title LIKE %:searchTerm%")
List<Ticket> searchTicketsByTitle(@Param("searchTerm") String searchTerm);
```

### Testing Guidelines

#### Unit Tests
```java
@ExtendWith(MockitoExtension.class)
class TicketServiceTest {
    
    @Mock private TicketRepository ticketRepository;
    @Mock private UserRepository userRepository;
    @InjectMocks private TicketService ticketService;
    
    @Test
    @DisplayName("Should create ticket when valid request provided")
    void shouldCreateTicketWhenValidRequest() {
        // Given - Arrange
        Long userId = 1L;
        User user = TestDataBuilder.createUser(userId);
        CreateTicketRequest request = TestDataBuilder.createTicketRequest();
        
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket ticket = invocation.getArgument(0);
            ticket.setId(1L);
            return ticket;
        });
        
        // When - Act
        TicketDto result = ticketService.createTicket(userId, request);
        
        // Then - Assert
        assertThat(result).isNotNull();
        assertThat(result.getTitle()).isEqualTo(request.getTitle());
        assertThat(result.getStatus()).isEqualTo(TicketStatus.OPEN);
        
        verify(ticketRepository).save(any(Ticket.class));
    }
}
```

## Frontend Guidelines (TypeScript/Next.js)

### Project Structure
```
src/
├── app/                  # Next.js 13+ App Router
│   ├── (auth)/          # Route groups
│   ├── api/             # API routes
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/              # Reusable UI components
│   ├── features/        # Feature-specific components
│   └── layout/          # Layout components
├── hooks/               # Custom React hooks
├── lib/                 # Utility functions
├── stores/              # State management
├── types/               # TypeScript type definitions
└── utils/               # Helper functions
```

### Naming Conventions

#### Files and Directories
```
// Use kebab-case for files and directories
components/ticket-list.tsx
hooks/use-tickets.ts
utils/date-formatter.ts

// Use PascalCase for component files
components/TicketCard.tsx
components/UserProfile.tsx

// Use camelCase for hook files
hooks/useTickets.ts
hooks/useAuth.ts
```

#### Components
```typescript
// Use PascalCase for component names
export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{ticket.title}</CardTitle>
      </CardHeader>
    </Card>
  )
}

// Use descriptive prop interface names
interface TicketCardProps {
  ticket: Ticket
  onStatusChange?: (ticketId: number, status: TicketStatus) => void
  showActions?: boolean
}
```

#### Variables and Functions
```typescript
// Use camelCase
const userTickets = await fetchUserTickets()
const isTicketOwner = checkTicketOwnership(ticket, user)

// Use descriptive names
const handleTicketStatusChange = (ticketId: number, status: TicketStatus) => {
  updateTicketStatus.mutate({ ticketId, status })
}

// Avoid abbreviations
const ticketDescription = ticket.description  // Good
const ticketDesc = ticket.description         // Avoid
```

### TypeScript Guidelines

#### Type Definitions
```typescript
// Define interfaces for all data structures
interface Ticket {
  id: number
  title: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  createdBy: User
  assignedTo?: User
  createdAt: string
  updatedAt: string
}

// Use enums for constants
enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

// Use union types when appropriate
type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

// Use generic types for reusable interfaces
interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
  }
}

interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    size: number
    totalElements: number
    totalPages: number
  }
}
```

#### Component Props
```typescript
// Define props interfaces
interface TicketListProps {
  tickets: Ticket[]
  loading?: boolean
  error?: string
  onRefresh?: () => void
}

// Use optional props with default values
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

export function Button({ 
  variant = 'primary', 
  size = 'md', 
  loading = false,
  children,
  ...props 
}: ButtonProps) {
  return (
    <button 
      className={cn(buttonVariants({ variant, size }))}
      disabled={loading}
      {...props}
    >
      {loading && <Spinner className="mr-2" />}
      {children}
    </button>
  )
}
```

### React Best Practices

#### Component Structure
```typescript
// Use functional components with hooks
export function TicketList({ filters }: TicketListProps) {
  // Hooks at the top
  const { user } = useAuth()
  const { data: tickets, isLoading, error, refetch } = useTickets(filters)
  const updateTicketStatus = useUpdateTicketStatus()
  
  // Event handlers
  const handleStatusChange = useCallback((ticketId: number, status: TicketStatus) => {
    updateTicketStatus.mutate(
      { ticketId, status },
      {
        onSuccess: () => {
          toast.success('Ticket status updated')
          refetch()
        },
        onError: (error) => {
          toast.error(`Failed to update ticket: ${error.message}`)
        }
      }
    )
  }, [updateTicketStatus, refetch])
  
  // Early returns for loading/error states
  if (isLoading) return <TicketListSkeleton />
  if (error) return <ErrorMessage error={error} onRetry={refetch} />
  if (!tickets?.length) return <EmptyState />
  
  // Main render
  return (
    <div className="space-y-4">
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          onStatusChange={handleStatusChange}
          showActions={user?.role !== 'USER' || ticket.createdBy.id === user.id}
        />
      ))}
    </div>
  )
}
```

#### Hooks
```typescript
// Custom hooks for reusable logic
export function useTickets(filters?: TicketFilters) {
  return useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => api.tickets.getAll(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: number, status: TicketStatus }) =>
      api.tickets.updateStatus(ticketId, status),
    onSuccess: () => {
      queryClient.invalidateQueries(['tickets'])
    },
  })
}

// Use custom hooks for complex state logic
export function useTicketForm(initialData?: Ticket) {
  const [formData, setFormData] = useState<TicketFormData>(() => ({
    title: initialData?.title || '',
    description: initialData?.description || '',
    priority: initialData?.priority || 'MEDIUM'
  }))
  
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    } else if (formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters'
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    } else if (formData.description.length < 20) {
      newErrors.description = 'Description must be at least 20 characters'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])
  
  return {
    formData,
    setFormData,
    errors,
    validateForm,
    isValid: Object.keys(errors).length === 0
  }
}
```

#### State Management
```typescript
// Use Zustand for global state
interface UIStore {
  sidebarOpen: boolean
  theme: 'light' | 'dark' | 'system'
  notifications: Notification[]
  
  toggleSidebar: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  addNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
}

export const useUIStore = create<UIStore>((set, get) => ({
  sidebarOpen: true,
  theme: 'system',
  notifications: [],
  
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  
  setTheme: (theme) => set({ theme }),
  
  addNotification: (notification) => {
    const id = nanoid()
    const newNotification = { ...notification, id }
    
    set((state) => ({
      notifications: [...state.notifications, newNotification]
    }))
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      get().removeNotification(id)
    }, 5000)
  },
  
  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter((n) => n.id !== id)
  }))
}))
```

### Styling Guidelines

#### Tailwind CSS
```typescript
// Use consistent spacing and sizing
<div className="p-6 space-y-4">
  <h1 className="text-2xl font-bold">Tickets</h1>
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {/* Content */}
  </div>
</div>

// Use semantic color classes
<Badge 
  className={cn(
    "px-2 py-1 text-xs font-medium rounded-full",
    {
      "bg-green-100 text-green-800": status === 'RESOLVED',
      "bg-blue-100 text-blue-800": status === 'OPEN',
      "bg-yellow-100 text-yellow-800": status === 'IN_PROGRESS',
      "bg-gray-100 text-gray-800": status === 'CLOSED',
    }
  )}
>
  {status}
</Badge>

// Use responsive design classes
<div className="flex flex-col space-y-4 md:flex-row md:space-x-4 md:space-y-0">
  {/* Content */}
</div>
```

#### CSS Modules (if used)
```css
/* Use kebab-case for class names */
.ticket-card {
  @apply bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow;
}

.ticket-card__header {
  @apply flex justify-between items-start mb-4;
}

.ticket-card__title {
  @apply text-lg font-semibold text-gray-900;
}

/* Use BEM methodology for complex components */
.form-field {
  @apply mb-4;
}

.form-field__label {
  @apply block text-sm font-medium text-gray-700 mb-1;
}

.form-field__input {
  @apply w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500;
}

.form-field__error {
  @apply mt-1 text-sm text-red-600;
}
```

### Performance Guidelines

#### Code Splitting
```typescript
// Lazy load heavy components
const AdminPanel = lazy(() => import('../components/admin/AdminPanel'))
const ChartComponent = lazy(() => import('../components/charts/ChartComponent'))

// Use dynamic imports for route-based splitting
const TicketDetails = dynamic(() => import('../components/TicketDetails'), {
  loading: () => <TicketDetailsSkeleton />,
  ssr: false // Disable SSR if needed
})
```

#### Memoization
```typescript
// Use React.memo for pure components
export const TicketCard = React.memo<TicketCardProps>(({ ticket, onStatusChange }) => {
  return (
    <Card>
      {/* Component content */}
    </Card>
  )
})

// Use useMemo for expensive calculations
const sortedTickets = useMemo(() => {
  return tickets.sort((a, b) => {
    if (sortBy === 'date') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    }
    if (sortBy === 'priority') {
      const priorityOrder = { 'URGENT': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    }
    return 0
  })
}, [tickets, sortBy])

// Use useCallback for event handlers passed as props
const handleTicketClick = useCallback((ticketId: number) => {
  router.push(`/tickets/${ticketId}`)
}, [router])
```

## Documentation Guidelines

### Code Comments
```java
// Java: Use JavaDoc for public APIs
/**
 * Creates a new ticket for the specified user.
 * 
 * @param userId the ID of the user creating the ticket
 * @param request the ticket creation request containing title, description, and priority
 * @return the created ticket as a DTO
 * @throws UserNotFoundException if the user is not found
 * @throws IllegalArgumentException if the request data is invalid
 */
public TicketDto createTicket(Long userId, CreateTicketRequest request) {
    // Implementation
}

// Use single-line comments sparingly for complex logic
// Calculate priority score based on urgency and user role
int priorityScore = calculatePriorityScore(ticket.getPriority(), user.getRole());
```

```typescript
// TypeScript: Use TSDoc for complex functions
/**
 * Fetches tickets with optional filtering and pagination
 * 
 * @param filters - Optional filters to apply
 * @param pagination - Pagination parameters
 * @returns Promise resolving to paginated ticket data
 */
export async function fetchTickets(
  filters?: TicketFilters,
  pagination?: PaginationParams
): Promise<PaginatedResponse<Ticket>> {
  // Implementation
}

// Avoid obvious comments
const userName = user.name // Bad - obvious
const isExpired = ticket.dueDate < new Date() // Good - explains business logic
```

### README Files
- Each major component/module should have a README
- Include setup instructions, usage examples, and API documentation
- Keep documentation up to date with code changes

## Performance and Optimization

### Backend Performance
```java
// Use appropriate JPA fetch strategies
@Entity
public class Ticket {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;
    
    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY)
    private List<Comment> comments = new ArrayList<>();
}

// Use pagination for large datasets
public Page<TicketDto> getTickets(TicketFilters filters, Pageable pageable) {
    return ticketRepository.findWithFilters(filters, pageable)
        .map(TicketMapper::toDto);
}

// Cache frequently accessed data
@Cacheable(value = "users", key = "#userId")
public UserDto getUserById(Long userId) {
    return userRepository.findById(userId)
        .map(UserMapper::toDto)
        .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));
}
```

### Frontend Performance
```typescript
// Use proper dependency arrays in hooks
useEffect(() => {
  fetchTickets()
}, [filters]) // Only re-run when filters change

// Debounce search inputs
const debouncedSearchTerm = useDebounce(searchTerm, 300)

useEffect(() => {
  if (debouncedSearchTerm) {
    searchTickets(debouncedSearchTerm)
  }
}, [debouncedSearchTerm])

// Use virtual scrolling for large lists
import { FixedSizeList as List } from 'react-window'

const TicketList = ({ tickets }: { tickets: Ticket[] }) => (
  <List
    height={600}
    itemCount={tickets.length}
    itemSize={80}
    itemData={tickets}
  >
    {TicketRow}
  </List>
)
```

This comprehensive coding guideline ensures consistent, maintainable, and high-quality code across the entire ticketing system project.