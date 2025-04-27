import { type NextRequest, NextResponse } from "next/server"
import axios from "axios"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ error: "No authorization header" }, { status: 401 })
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const queryString = searchParams.toString()
    
    // Forward the request to Spring Boot backend
    const response = await axios.get(`${BACKEND_URL}/api/v1/tickets?${queryString}`, {
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json'
      }
    })

    return NextResponse.json(response.data)
  } catch (error: any) {
    if (error.response) {
      return NextResponse.json(
        error.response.data, 
        { status: error.response.status }
      )
    } else {
      return NextResponse.json(
        { error: "Failed to connect to backend service" }, 
        { status: 500 }
      )
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ error: "No authorization header" }, { status: 401 })
    }

    const body = await request.json()
    
    // Forward the request to Spring Boot backend
    const response = await axios.post(`${BACKEND_URL}/api/v1/tickets`, body, {
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json'
      }
    })

    return NextResponse.json(response.data)
  } catch (error: any) {
    if (error.response) {
      return NextResponse.json(
        error.response.data, 
        { status: error.response.status }
      )
    } else {
      return NextResponse.json(
        { error: "Failed to connect to backend service" }, 
        { status: 500 }
      )
    }
  }
}
