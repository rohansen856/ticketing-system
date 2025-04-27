import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { verifyToken } from "./lib/auth"

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("token")?.value

  // Protected routes
  const protectedPaths = ["/dashboard", "/tickets", "/admin"]
  const isProtectedPath = protectedPaths.some((path) => request.nextUrl.pathname.startsWith(path))

  // Admin-only routes
  const adminPaths = ["/admin"]
  const isAdminPath = adminPaths.some((path) => request.nextUrl.pathname.startsWith(path))

  if (isProtectedPath) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url))
    }

    try {
      const payload = await verifyToken(token)

      // Check admin access
      if (isAdminPath && payload.role !== "admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }

      // Add user info to headers for server components
      const response = NextResponse.next()
      response.headers.set("x-user-id", payload.userId)
      response.headers.set("x-user-role", payload.role)
      return response
    } catch (error) {
      // Invalid token, redirect to login
      const response = NextResponse.redirect(new URL("/login", request.url))
      response.cookies.delete("token")
      return response
    }
  }

  // Redirect authenticated users away from auth pages
  if (token && (request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/register")) {
    try {
      await verifyToken(token)
      return NextResponse.redirect(new URL("/dashboard", request.url))
    } catch (error) {
      // Invalid token, allow access to auth pages
      const response = NextResponse.next()
      response.cookies.delete("token")
      return response
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
