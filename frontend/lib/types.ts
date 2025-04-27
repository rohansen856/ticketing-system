export interface User {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  role: 'USER' | 'SUPPORT_AGENT' | 'ADMIN'
  isActive: boolean
  createdAt: string
  lastLoginAt?: string
  avatar?: string
}

export interface Ticket {
  id: number
  title: string
  description: string
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED"
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  closedAt?: string
  createdBy: User
  assignedTo?: User
  comments?: Comment[]
  attachments?: Attachment[]
  rating?: TicketRating
}

export interface TicketRating {
  id: number
  rating: number
  feedback?: string
  createdAt: string
}

export interface Comment {
  id: number
  content: string
  isInternal: boolean
  createdAt: string
  updatedAt?: string
  author: User
  ticketId: number
}

export interface Attachment {
  id: number
  fileName: string
  originalFileName: string
  fileSize: number
  mimeType: string
  uploadedAt: string
  uploadedBy: User
  ticketId: number
}

export interface TicketFilters {
  status?: string
  priority?: string
  assignedToId?: number
  createdById?: number
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface PageRequest {
  page?: number
  size?: number
  sort?: string[]
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  numberOfElements: number
  first: boolean
  last: boolean
  empty: boolean
}

export interface LoginRequest {
  usernameOrEmail: string
  password: string
}

export interface AuthResponse {
  token: string
  refreshToken: string
  user: User
  expiresIn: number
}

export interface TicketCreateRequest {
  title: string
  description: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
}

export interface TicketUpdateRequest {
  title?: string
  description?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  assignedToId?: number
}

export interface CommentCreateRequest {
  content: string
  isInternal?: boolean
}
