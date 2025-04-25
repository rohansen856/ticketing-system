import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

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

    // Mock analytics data
    const analytics = {
      overview: {
        totalTickets: 156,
        openTickets: 23,
        resolvedTickets: 133,
        avgResolutionTime: 4.2,
        customerSatisfaction: 4.6,
        activeUsers: 89,
        activeAgents: 12,
      },
      trends: {
        ticketsByDay: [
          { date: "Jan 10", tickets: 12, resolved: 8 },
          { date: "Jan 11", tickets: 15, resolved: 12 },
          { date: "Jan 12", tickets: 8, resolved: 10 },
          { date: "Jan 13", tickets: 18, resolved: 15 },
          { date: "Jan 14", tickets: 22, resolved: 18 },
          { date: "Jan 15", tickets: 16, resolved: 20 },
          { date: "Jan 16", tickets: 14, resolved: 16 },
        ],
        ticketsByCategory: [
          { category: "Technical", count: 45, color: "#0088FE" },
          { category: "Billing", count: 32, color: "#00C49F" },
          { category: "Feature Request", count: 28, color: "#FFBB28" },
          { category: "Bug Report", count: 35, color: "#FF8042" },
          { category: "General", count: 16, color: "#8884D8" },
        ],
        resolutionTimes: [
          { agent: "Agent 1", avgTime: 3.2, tickets: 24 },
          { agent: "Agent 2", avgTime: 4.1, tickets: 18 },
          { agent: "Agent 3", avgTime: 2.8, tickets: 32 },
        ],
        satisfactionScores: [
          { month: "Oct", score: 4.2 },
          { month: "Nov", score: 4.4 },
          { month: "Dec", score: 4.5 },
          { month: "Jan", score: 4.6 },
        ],
      },
      performance: {
        topAgents: [
          { name: "Alice Johnson", resolved: 32, satisfaction: 4.8, avgTime: 2.8 },
          { name: "Bob Smith", resolved: 24, satisfaction: 4.6, avgTime: 3.2 },
          { name: "Carol Davis", resolved: 18, satisfaction: 4.4, avgTime: 4.1 },
        ],
        categoryPerformance: [
          { category: "technical", avgTime: 3.5, satisfaction: 4.2 },
          { category: "billing", avgTime: 2.1, satisfaction: 4.8 },
          { category: "feature-request", avgTime: 6.2, satisfaction: 4.0 },
          { category: "bug-report", avgTime: 4.8, satisfaction: 4.3 },
          { category: "general", avgTime: 1.8, satisfaction: 4.9 },
        ],
      },
    }

    return NextResponse.json({
      success: true,
      data: { analytics },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
