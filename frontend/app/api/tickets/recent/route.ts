import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

// Mock tickets data
const mockTickets = [
  {
    id: "1",
    title: "Login issues with mobile app",
    description: "Unable to login using mobile app, getting authentication error",
    status: "open",
    priority: "high",
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-15T10:30:00Z",
    user: {
      id: "3",
      name: "John Doe",
      email: "john@example.com",
      avatar: "",
    },
    assignedTo: {
      id: "2",
      name: "Support Agent",
      email: "agent@ticketflow.com",
      avatar: "",
    },
  },
  {
    id: "2",
    title: "Feature request: Dark mode",
    description: "Would love to have a dark mode option in the application",
    status: "in-progress",
    priority: "medium",
    createdAt: "2024-01-14T14:20:00Z",
    updatedAt: "2024-01-15T09:15:00Z",
    user: {
      id: "4",
      name: "Jane Smith",
      email: "jane@example.com",
      avatar: "",
    },
    assignedTo: {
      id: "2",
      name: "Support Agent",
      email: "agent@ticketflow.com",
      avatar: "",
    },
  },
  {
    id: "3",
    title: "Billing inquiry",
    description: "Question about my recent invoice and payment methods",
    status: "resolved",
    priority: "low",
    createdAt: "2024-01-13T16:45:00Z",
    updatedAt: "2024-01-14T11:30:00Z",
    user: {
      id: "5",
      name: "Bob Wilson",
      email: "bob@example.com",
      avatar: "",
    },
    assignedTo: {
      id: "2",
      name: "Support Agent",
      email: "agent@ticketflow.com",
      avatar: "",
    },
  },
]

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request)

    if (!token) {
      return NextResponse.json({ success: false, error: "No token provided" }, { status: 401 })
    }

    const payload = await verifyToken(token)

    if (!payload) {
      return NextResponse.json({ success: false, error: "Invalid token" }, { status: 401 })
    }

    // Filter tickets based on user role
    let filteredTickets = mockTickets
    if (payload.role === "user") {
      // Users only see their own tickets
      filteredTickets = mockTickets.filter((ticket) => ticket.user.id === payload.userId)
    }

    // Return recent tickets (limit to 5)
    const recentTickets = filteredTickets.slice(0, 5)

    return NextResponse.json({
      success: true,
      data: { tickets: recentTickets },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
