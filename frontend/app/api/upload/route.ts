import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("token")?.value
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    await verifyToken(token)

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ message: "No file provided" }, { status: 400 })
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ message: "File size exceeds 10MB limit", code: "FILE_TOO_LARGE" }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ message: "File type not supported", code: "INVALID_FILE_TYPE" }, { status: 400 })
    }

    // In a real application, you would upload to a cloud storage service
    // For this demo, we'll simulate the upload
    const filename = `${Date.now()}-${file.name}`
    const url = `/uploads/${filename}`

    // Simulate upload delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    return NextResponse.json({
      url,
      filename: file.name,
      size: file.size,
      type: file.type,
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ message: "Upload failed", code: "UPLOAD_ERROR" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("token")?.value
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    await verifyToken(token)

    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ message: "No URL provided" }, { status: 400 })
    }

    // In a real application, you would delete from cloud storage
    // For this demo, we'll just simulate the deletion
    await new Promise((resolve) => setTimeout(resolve, 500))

    return NextResponse.json({ message: "File deleted successfully" })
  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json({ message: "Delete failed", code: "DELETE_ERROR" }, { status: 500 })
  }
}
