import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

// Mock users database
const mockUsers = [
  {
    id: "1",
    name: "Admin User",
    email: "admin@ticketflow.com",
    role: "admin",
    avatar: "",
    createdAt: "2024-01-01T00:00:00Z",
    lastActive: "2024-01-15T10:30:00Z",
    status: "active",
    ticketCount: 0,
  },
  {
    id: "2",
    name: "Support Agent",
    email: "agent@ticketflow.com",
    role: "agent",
    avatar: "",
    createdAt: "2024-01-01T00:00:00Z",
    lastActive: "2024-01-15T09:15:00Z",
    status: "active",
    ticketCount: 24,
  },
  {
    id: "3",
    name: "John Doe",
    email: "john@example.com",
    role: "user",
    avatar: "",
    createdAt: "2024-01-10T00:00:00Z",
    lastActive: "2024-01-15T11:00:00Z",
    status: "active",
    ticketCount: 3,
  },
  {
    id: "4",
    name: "Jane Smith",
    email: "jane@example.com",
    role: "user",
    avatar: "",
    createdAt: "2024-01-12T00:00:00Z",
    lastActive: "2024-01-14T16:20:00Z",
    status: "active",
    ticketCount: 1,
  },
  {
    id: "5",
    name: "Bob Wilson",
    email: "bob@example.com",
    role: "user",
    avatar: "",
    createdAt: "2024-01-08T00:00:00Z",
    lastActive: "2024-01-13T14:45:00Z",
    status: "inactive",
    ticketCount: 2,
  },
]

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request)

    if (!token) {
      return NextResponse.json({ success: false, error: "No token provided" }, { status: 401 })
    }

    const payload = await verifyToken(token)

    if (!payload || payload.role !== "admin") {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    return NextResponse.json({
      success: true,
      data: { users: mockUsers },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
