import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

// Mock real-time events
const mockEvents = [
  {
    id: "1",
    type: "ticket_created",
    data: {
      id: "4",
      title: "Payment processing issue",
      user: { name: "Alice Johnson", avatar: "" },
      userId: "6",
    },
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
    userId: "6",
  },
  {
    id: "2",
    type: "comment_added",
    data: {
      ticketId: "2",
      user: { name: "Support Agent", avatar: "" },
      userId: "2",
    },
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
    userId: "2",
  },
  {
    id: "3",
    type: "status_changed",
    data: {
      ticketId: "1",
      status: "resolved",
      previousStatus: "in-progress",
      user: { name: "Support Agent", avatar: "" },
      userId: "2",
    },
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 minutes ago
    userId: "2",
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

    // Filter events based on user role and permissions
    let filteredEvents = mockEvents
    if (payload.role === "user") {
      // Users only see events related to their tickets
      filteredEvents = mockEvents.filter(
        (event) => event.userId === payload.userId || (event.data.user && event.data.user.id === payload.userId),
      )
    }

    return NextResponse.json({
      success: true,
      data: { events: filteredEvents },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
