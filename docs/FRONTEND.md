# Frontend Architecture Documentation

## Overview

The frontend is built using Next.js 14 with React 18, TypeScript, and Tailwind CSS. It follows modern React patterns with server-side rendering (SSR) and static site generation (SSG) where appropriate.

## Technology Stack

### Core Technologies
- **Next.js 14**: React framework with App Router
- **React 18**: UI library with concurrent features
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS framework

### UI Components
- **shadcn/ui**: High-quality, accessible component library
- **Radix UI**: Headless UI primitives
- **Lucide React**: Icon library
- **React Hook Form**: Form management
- **Zod**: Schema validation

### State Management
- **React Context**: Global state (auth, theme)
- **Zustand**: Client-side state management
- **TanStack Query**: Server state management
- **React Hook Form**: Form state

### Development Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Husky**: Git hooks
- **TypeScript**: Static type checking

## Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Auth route group
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── dashboard/         # User dashboard
│   │   ├── tickets/          # Ticket management
│   │   ├── admin/            # Admin panel
│   │   ├── globals.css       # Global styles
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Home page
│   ├── components/           # Reusable components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── forms/           # Form components
│   │   ├── layout/          # Layout components
│   │   └── features/        # Feature-specific components
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utility functions
│   │   ├── api.ts          # API client
│   │   ├── auth.ts         # Auth utilities
│   │   ├── utils.ts        # General utilities
│   │   └── validations.ts  # Form validations
│   ├── stores/             # Zustand stores
│   ├── types/              # TypeScript type definitions
│   └── constants/          # Application constants
├── public/                 # Static assets
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── next.config.js
```

## Architecture Patterns

### Component Architecture

#### Atomic Design Principles
```
Pages (Organisms)
  ↓
Templates (Organisms)
  ↓
Components (Molecules)
  ↓
UI Elements (Atoms)
```

#### Component Types

**1. UI Components (Atoms)**
```typescript
// components/ui/button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
```

**2. Feature Components (Molecules)**
```typescript
// components/features/ticket-card.tsx
interface TicketCardProps {
  ticket: Ticket
  onStatusChange?: (ticketId: number, status: TicketStatus) => void
  showActions?: boolean
}

export function TicketCard({ ticket, onStatusChange, showActions = true }: TicketCardProps) {
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{ticket.title}</CardTitle>
          <Badge variant={getStatusVariant(ticket.status)}>
            {ticket.status}
          </Badge>
        </div>
        <CardDescription>
          Created by {ticket.createdBy.username} on {formatDate(ticket.createdAt)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          {truncateText(ticket.description, 150)}
        </p>
        {showActions && (
          <TicketActions ticket={ticket} onStatusChange={onStatusChange} />
        )}
      </CardContent>
    </Card>
  )
}
```

**3. Page Components (Organisms)**
```typescript
// app/tickets/page.tsx
export default function TicketsPage() {
  const { user } = useAuth()
  const [filters, setFilters] = useState<TicketFilters>({})
  
  const {
    data: ticketsData,
    isLoading,
    error
  } = useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => api.tickets.getAll(filters),
  })

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">My Tickets</h1>
          <CreateTicketDialog />
        </div>
        
        <TicketFilters filters={filters} onFiltersChange={setFilters} />
        
        <div className="grid gap-4">
          {isLoading && <TicketSkeleton />}
          {error && <ErrorMessage error={error} />}
          {ticketsData?.tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
```

### State Management Strategy

#### 1. Server State (TanStack Query)
```typescript
// hooks/use-tickets.ts
export function useTickets(filters?: TicketFilters) {
  return useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => api.tickets.getAll(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useCreateTicket() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: api.tickets.create,
    onSuccess: () => {
      queryClient.invalidateQueries(['tickets'])
      toast.success('Ticket created successfully')
    },
    onError: (error) => {
      toast.error('Failed to create ticket')
    }
  })
}
```

#### 2. Global Client State (Zustand)
```typescript
// stores/ui-store.ts
interface UIState {
  sidebarOpen: boolean
  theme: 'light' | 'dark' | 'system'
  notifications: Notification[]
  toggleSidebar: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  addNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  theme: 'system',
  notifications: [],
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setTheme: (theme) => set({ theme }),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [...state.notifications, { ...notification, id: nanoid() }]
    })),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id)
    })),
}))
```

#### 3. Form State (React Hook Form)
```typescript
// components/forms/create-ticket-form.tsx
const createTicketSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
})

type CreateTicketForm = z.infer<typeof createTicketSchema>

export function CreateTicketForm({ onSubmit }: { onSubmit: (data: CreateTicketForm) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateTicketForm>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      priority: 'MEDIUM',
    },
  })

  const handleFormSubmit = (data: CreateTicketForm) => {
    onSubmit(data)
    reset()
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          {...register('title')}
          placeholder="Brief description of the issue"
        />
        {errors.title && (
          <p className="text-sm text-destructive mt-1">{errors.title.message}</p>
        )}
      </div>
      
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          {...register('description')}
          placeholder="Detailed description of the issue"
          rows={4}
        />
        {errors.description && (
          <p className="text-sm text-destructive mt-1">{errors.description.message}</p>
        )}
      </div>
      
      <div>
        <Label htmlFor="priority">Priority</Label>
        <Select onValueChange={(value) => register('priority').onChange({ target: { value } })}>
          <SelectTrigger>
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Create Ticket
      </Button>
    </form>
  )
}
```

## Routing and Navigation

### App Router Structure
```typescript
// app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <div className="min-h-screen bg-background font-sans antialiased">
            <Toaster />
            <main>{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  )
}

// app/(dashboard)/layout.tsx
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
```

### Protected Routes
```typescript
// components/auth/protected-route.tsx
interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: UserRole
  fallback?: React.ReactNode
}

export function ProtectedRoute({ 
  children, 
  requiredRole, 
  fallback = <UnauthorizedPage /> 
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  
  if (isLoading) {
    return <LoadingSpinner />
  }
  
  if (!user) {
    redirect('/login')
  }
  
  if (requiredRole && !hasRole(user.role, requiredRole)) {
    return fallback
  }
  
  return <>{children}</>
}
```

## API Integration

### API Client Setup
```typescript
// lib/api.ts
class APIClient {
  private baseURL: string
  private token: string | null = null

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  setToken(token: string) {
    this.token = token
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    const url = `${this.baseURL}${endpoint}`
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      if (!response.ok) {
        throw new APIError(response.status, await response.text())
      }

      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(500, 'Network error')
    }
  }

  // Tickets API
  tickets = {
    getAll: (filters?: TicketFilters) =>
      this.request<PaginatedResponse<Ticket>>('/tickets', {
        method: 'GET',
        // Add query parameters
      }),
    
    getById: (id: number) =>
      this.request<Ticket>(`/tickets/${id}`),
    
    create: (data: CreateTicketRequest) =>
      this.request<Ticket>('/tickets', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    
    update: (id: number, data: UpdateTicketRequest) =>
      this.request<Ticket>(`/tickets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  }

  // Auth API
  auth = {
    login: (credentials: LoginCredentials) =>
      this.request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    
    logout: () =>
      this.request<void>('/auth/logout', {
        method: 'POST',
      }),
  }
}

export const api = new APIClient(process.env.NEXT_PUBLIC_API_BASE_URL!)
```

## Performance Optimizations

### Code Splitting
```typescript
// Lazy load heavy components
const AdminPanel = lazy(() => import('../components/admin/admin-panel'))
const TicketChart = lazy(() => import('../components/charts/ticket-chart'))

// Route-based code splitting with loading states
export default function AdminPage() {
  return (
    <Suspense fallback={<AdminPanelSkeleton />}>
      <AdminPanel />
    </Suspense>
  )
}
```

### Image Optimization
```typescript
// Using Next.js Image component
import Image from 'next/image'

export function UserAvatar({ user }: { user: User }) {
  return (
    <div className="relative w-10 h-10">
      <Image
        src={user.avatar || '/default-avatar.png'}
        alt={`${user.firstName} ${user.lastName}`}
        fill
        className="rounded-full object-cover"
        sizes="40px"
        priority={false}
      />
    </div>
  )
}
```

### Caching Strategy
```typescript
// API response caching with SWR
export function useTicket(id: number) {
  return useSWR(
    ['ticket', id],
    () => api.tickets.getById(id),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000, // 1 minute
    }
  )
}
```

## Accessibility

### ARIA Labels and Roles
```typescript
export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <Badge
      variant={getStatusVariant(status)}
      role="status"
      aria-label={`Ticket status: ${status.toLowerCase()}`}
    >
      {status}
    </Badge>
  )
}
```

### Keyboard Navigation
```typescript
export function TicketList({ tickets }: { tickets: Ticket[] }) {
  const [focusedIndex, setFocusedIndex] = useState(0)

  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setFocusedIndex(prev => Math.min(prev + 1, tickets.length - 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setFocusedIndex(prev => Math.max(prev - 1, 0))
        break
      case 'Enter':
        event.preventDefault()
        // Navigate to ticket details
        break
    }
  }

  return (
    <div
      role="listbox"
      aria-label="Tickets"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {tickets.map((ticket, index) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          tabIndex={index === focusedIndex ? 0 : -1}
          aria-selected={index === focusedIndex}
        />
      ))}
    </div>
  )
}
```

## Testing Strategy

### Component Testing
```typescript
// __tests__/components/ticket-card.test.tsx
import { render, screen } from '@testing-library/react'
import { TicketCard } from '../components/features/ticket-card'
import { mockTicket } from '../__mocks__/tickets'

describe('TicketCard', () => {
  it('displays ticket information correctly', () => {
    render(<TicketCard ticket={mockTicket} />)
    
    expect(screen.getByText(mockTicket.title)).toBeInTheDocument()
    expect(screen.getByText(mockTicket.status)).toBeInTheDocument()
    expect(screen.getByText(`Created by ${mockTicket.createdBy.username}`)).toBeInTheDocument()
  })

  it('calls onStatusChange when status is updated', async () => {
    const onStatusChange = jest.fn()
    render(<TicketCard ticket={mockTicket} onStatusChange={onStatusChange} />)
    
    // Simulate status change
    const statusButton = screen.getByRole('button', { name: /change status/i })
    await userEvent.click(statusButton)
    
    expect(onStatusChange).toHaveBeenCalledWith(mockTicket.id, 'IN_PROGRESS')
  })
})
```

## Security Considerations

### XSS Prevention
```typescript
// Sanitize user input
import DOMPurify from 'dompurify'

export function SafeHTML({ content }: { content: string }) {
  const sanitizedContent = DOMPurify.sanitize(content)
  
  return (
    <div dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
  )
}
```

### CSRF Protection
```typescript
// Include CSRF token in forms
export function CreateTicketForm() {
  const csrfToken = useCSRFToken()
  
  return (
    <form>
      <input type="hidden" name="_csrf" value={csrfToken} />
      {/* Form fields */}
    </form>
  )
}
```

## Deployment and Build

### Environment Configuration
```typescript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    domains: ['api.ticketing.com'],
    formats: ['image/webp', 'image/avif'],
  },
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  },
}

module.exports = nextConfig
```

### Build Optimization
```json
{
  "scripts": {
    "build": "next build",
    "build:analyze": "ANALYZE=true next build",
    "start": "next start",
    "lint": "next lint --fix",
    "type-check": "tsc --noEmit"
  }
}
```