import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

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

    // Mock live metrics with some randomization to simulate real-time changes
    const baseMetrics = {
      openTickets: 23,
      avgResponseTime: 4.2,
      activeUsers: 89,
      ticketsToday: 12,
    }

    const metrics = {
      openTickets: baseMetrics.openTickets + Math.floor(Math.random() * 5) - 2,
      avgResponseTime: Number((baseMetrics.avgResponseTime + (Math.random() - 0.5) * 0.5).toFixed(1)),
      activeUsers: baseMetrics.activeUsers + Math.floor(Math.random() * 10) - 5,
      ticketsToday: baseMetrics.ticketsToday + Math.floor(Math.random() * 3),
      trend: {
        openTickets: Math.floor(Math.random() * 6) - 3,
        avgResponseTime: Number(((Math.random() - 0.5) * 1.0).toFixed(1)),
        activeUsers: Math.floor(Math.random() * 10) - 5,
        ticketsToday: Math.floor(Math.random() * 5),
      },
    }

    return NextResponse.json({
      success: true,
      data: { metrics },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
