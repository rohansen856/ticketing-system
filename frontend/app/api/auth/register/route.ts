

import { type NextRequest, NextResponse } from "next/server"
import axios from "axios"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Forward the registration request to the Spring Boot backend
    const response = await axios.post(`${BACKEND_URL}/api/v1/auth/register`, body, {
      headers: {
        'Content-Type': 'application/json'
      }
    })

    return NextResponse.json(response.data.data)
  } catch (error: any) {
    if (error.response) {
      // Backend returned an error response
      return NextResponse.json(
        error.response.data, 
        { status: error.response.status }
      )
    } else {
      // Network or other error
      return NextResponse.json(
        { error: "Failed to connect to registration service" }, 
        { status: 500 }
      )
    }
  }
}
