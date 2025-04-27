"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import type { User, AuthResponse } from "@/lib/types"
import { apiClient, handleApiResponse } from "@/lib/api"

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (usernameOrEmail: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string, firstName: string, lastName: string) => Promise<void>
  logout: () => void
  updateUser: (userData: Partial<User>) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("auth_token")
    if (token) {
      fetchUser()
    } else {
      setLoading(false)
    }
  }, [])

  const fetchUser = async () => {
    try {
      const userData = await handleApiResponse(apiClient.get<User>("/auth/me"))
      setUser(userData)
    } catch (error) {
      localStorage.removeItem("auth_token")
    } finally {
      setLoading(false)
    }
  }

  const login = async (usernameOrEmail: string, password: string) => {
    const response = await handleApiResponse(
      apiClient.post<AuthResponse>("/auth/login", {
        usernameOrEmail,
        password,
      }),
    )

    localStorage.setItem("auth_token", response.token)
    setUser(response.user)
  }

  const register = async (username: string, email: string, password: string, firstName: string, lastName: string) => {
    const response = await handleApiResponse(
      apiClient.post<AuthResponse>("/auth/register", {
        username,
        email,
        password,
        firstName,
        lastName,
      }),
    )

    localStorage.setItem("auth_token", response.token)
    setUser(response.user)
  }

  const logout = () => {
    localStorage.removeItem("auth_token")
    setUser(null)
  }

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...userData })
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
