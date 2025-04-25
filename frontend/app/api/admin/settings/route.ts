import { type NextRequest, NextResponse } from "next/server"
import { getTokenFromRequest, verifyToken } from "@/lib/auth"

// Mock settings data
const mockSettings = {
  general: {
    siteName: "TicketFlow",
    siteDescription: "Professional support ticketing system",
    supportEmail: "support@ticketflow.com",
    timezone: "UTC",
    language: "en",
  },
  notifications: {
    emailNotifications: true,
    pushNotifications: true,
    slackIntegration: false,
    webhookUrl: "",
  },
  security: {
    twoFactorAuth: false,
    sessionTimeout: 60,
    passwordPolicy: {
      minLength: 8,
      requireSpecialChars: true,
      requireNumbers: true,
    },
  },
  ticketing: {
    autoAssignment: true,
    defaultPriority: "medium",
    escalationTime: 24,
    allowFileUploads: true,
    maxFileSize: 10,
  },
  appearance: {
    primaryColor: "#164e63",
    logoUrl: "",
    customCss: "",
  },
}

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
      data: { settings: mockSettings },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request)

    if (!token) {
      return NextResponse.json({ success: false, error: "No token provided" }, { status: 401 })
    }

    const payload = await verifyToken(token)

    if (!payload || payload.role !== "admin") {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 })
    }

    const { settings } = await request.json()

    // In a real app, save settings to database
    Object.assign(mockSettings, settings)

    return NextResponse.json({
      success: true,
      data: { settings: mockSettings },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
