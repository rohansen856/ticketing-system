"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useRealtime } from "@/hooks/use-realtime"
import { apiClient, handleApiResponse } from "@/lib/api"
import { TrendingUp, TrendingDown, Ticket, Clock, Users, AlertTriangle } from "lucide-react"

interface LiveMetrics {
  openTickets: number
  avgResponseTime: number
  activeUsers: number
  ticketsToday: number
  trend: {
    openTickets: number
    avgResponseTime: number
    activeUsers: number
    ticketsToday: number
  }
}

export function LiveMetrics() {
  const { subscribe } = useRealtime()
  const [metrics, setMetrics] = useState<LiveMetrics>({
    openTickets: 23,
    avgResponseTime: 4.2,
    activeUsers: 89,
    ticketsToday: 12,
    trend: {
      openTickets: -2,
      avgResponseTime: -0.3,
      activeUsers: 5,
      ticketsToday: 3,
    },
  })

  useEffect(() => {
    // Fetch initial metrics
    fetchMetrics()

    // Update metrics every 30 seconds
    const interval = setInterval(fetchMetrics, 30000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    // Subscribe to real-time events that affect metrics
    const unsubscribers = [
      subscribe("ticket_created", () => {
        setMetrics((prev) => ({
          ...prev,
          openTickets: prev.openTickets + 1,
          ticketsToday: prev.ticketsToday + 1,
        }))
      }),
      subscribe("status_changed", (event) => {
        if (event.data.status === "closed" || event.data.status === "resolved") {
          setMetrics((prev) => ({
            ...prev,
            openTickets: Math.max(0, prev.openTickets - 1),
          }))
        } else if (event.data.previousStatus === "closed" || event.data.previousStatus === "resolved") {
          setMetrics((prev) => ({
            ...prev,
            openTickets: prev.openTickets + 1,
          }))
        }
      }),
    ]

    return () => {
      unsubscribers.forEach((unsub) => unsub())
    }
  }, [subscribe])

  const fetchMetrics = async () => {
    try {
      const data = await handleApiResponse(apiClient.get<{ metrics: LiveMetrics }>("/realtime/metrics"))
      setMetrics(data.metrics)
    } catch (error) {
      console.error("Failed to fetch live metrics:", error)
    }
  }

  const formatTrend = (value: number) => {
    const isPositive = value > 0
    const icon = isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />
    const color = isPositive ? "text-green-600" : "text-red-600"

    return (
      <div className={`flex items-center text-xs ${color}`}>
        {icon}
        <span className="ml-1">
          {isPositive ? "+" : ""}
          {value}
        </span>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
          <AlertTriangle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.openTickets}</div>
          {formatTrend(metrics.trend.openTickets)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.avgResponseTime}h</div>
          {formatTrend(metrics.trend.avgResponseTime)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Users</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.activeUsers}</div>
          {formatTrend(metrics.trend.activeUsers)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Tickets Today</CardTitle>
          <Ticket className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.ticketsToday}</div>
          {formatTrend(metrics.trend.ticketsToday)}
        </CardContent>
      </Card>
    </div>
  )
}
