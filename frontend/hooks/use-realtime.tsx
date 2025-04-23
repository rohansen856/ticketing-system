"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useAuth } from "./use-auth"
import { apiClient, handleApiResponse } from "@/lib/api"

interface RealtimeEvent {
  id: string
  type: "ticket_created" | "ticket_updated" | "comment_added" | "status_changed" | "assignment_changed"
  data: any
  timestamp: string
  userId: string
}

interface RealtimeContextType {
  isConnected: boolean
  events: RealtimeEvent[]
  subscribe: (eventType: string, callback: (event: RealtimeEvent) => void) => () => void
  emit: (eventType: string, data: any) => void
  clearEvents: () => void
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined)

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [isConnected, setIsConnected] = useState(false)
  const [events, setEvents] = useState<RealtimeEvent[]>([])
  const [subscribers, setSubscribers] = useState<Map<string, ((event: RealtimeEvent) => void)[]>>(new Map())

  useEffect(() => {
    if (user) {
      // Simulate WebSocket connection
      setIsConnected(true)

      // Poll for real-time events every 5 seconds
      const interval = setInterval(async () => {
        try {
          const response = await handleApiResponse(apiClient.get<{ events: RealtimeEvent[] }>("/realtime/events"))

          // Process new events
          response.events.forEach((event) => {
            if (!events.find((e) => e.id === event.id)) {
              setEvents((prev) => [event, ...prev.slice(0, 49)]) // Keep last 50 events

              // Notify subscribers
              const eventSubscribers = subscribers.get(event.type) || []
              eventSubscribers.forEach((callback) => callback(event))
            }
          })
        } catch (error) {
          console.error("Failed to fetch realtime events:", error)
        }
      }, 5000)

      return () => {
        clearInterval(interval)
        setIsConnected(false)
      }
    }
  }, [user, events, subscribers])

  const subscribe = (eventType: string, callback: (event: RealtimeEvent) => void) => {
    setSubscribers((prev) => {
      const newMap = new Map(prev)
      const existing = newMap.get(eventType) || []
      newMap.set(eventType, [...existing, callback])
      return newMap
    })

    // Return unsubscribe function
    return () => {
      setSubscribers((prev) => {
        const newMap = new Map(prev)
        const existing = newMap.get(eventType) || []
        newMap.set(
          eventType,
          existing.filter((cb) => cb !== callback),
        )
        return newMap
      })
    }
  }

  const emit = (eventType: string, data: any) => {
    const event: RealtimeEvent = {
      id: Date.now().toString(),
      type: eventType as any,
      data,
      timestamp: new Date().toISOString(),
      userId: user?.id || "",
    }

    setEvents((prev) => [event, ...prev.slice(0, 49)])

    // Notify subscribers
    const eventSubscribers = subscribers.get(eventType) || []
    eventSubscribers.forEach((callback) => callback(event))
  }

  const clearEvents = () => {
    setEvents([])
  }

  return (
    <RealtimeContext.Provider
      value={{
        isConnected,
        events,
        subscribe,
        emit,
        clearEvents,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  )
}

export function useRealtime() {
  const context = useContext(RealtimeContext)
  if (context === undefined) {
    throw new Error("useRealtime must be used within a RealtimeProvider")
  }
  return context
}
