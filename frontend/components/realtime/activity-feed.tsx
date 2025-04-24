"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useRealtime } from "@/hooks/use-realtime"
import { formatDistanceToNow } from "date-fns"
import { Activity, MessageSquare, Ticket, User, Settings } from "lucide-react"

interface ActivityItem {
  id: string
  type: "ticket_created" | "ticket_updated" | "comment_added" | "status_changed" | "assignment_changed"
  user: {
    name: string
    avatar?: string
  }
  description: string
  timestamp: string
  metadata?: any
}

export function ActivityFeed() {
  const { events, subscribe } = useRealtime()
  const [activities, setActivities] = useState<ActivityItem[]>([])

  useEffect(() => {
    // Convert realtime events to activity items
    const newActivities = events.map((event) => ({
      id: event.id,
      type: event.type,
      user: event.data.user || { name: "System" },
      description: getActivityDescription(event),
      timestamp: event.timestamp,
      metadata: event.data,
    }))

    setActivities(newActivities)
  }, [events])

  useEffect(() => {
    // Subscribe to new events
    const unsubscribers = [
      subscribe("ticket_created", () => {}), // Events are already handled by useRealtime
      subscribe("ticket_updated", () => {}),
      subscribe("comment_added", () => {}),
      subscribe("status_changed", () => {}),
      subscribe("assignment_changed", () => {}),
    ]

    return () => {
      unsubscribers.forEach((unsub) => unsub())
    }
  }, [subscribe])

  const getActivityDescription = (event: any) => {
    switch (event.type) {
      case "ticket_created":
        return `created ticket "${event.data.title}"`
      case "ticket_updated":
        return `updated ticket #${event.data.id}`
      case "comment_added":
        return `commented on ticket #${event.data.ticketId}`
      case "status_changed":
        return `changed ticket #${event.data.ticketId} status to ${event.data.status}`
      case "assignment_changed":
        return `assigned ticket #${event.data.ticketId} to ${event.data.assignee.name}`
      default:
        return "performed an action"
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "ticket_created":
        return <Ticket className="h-4 w-4" />
      case "ticket_updated":
        return <Settings className="h-4 w-4" />
      case "comment_added":
        return <MessageSquare className="h-4 w-4" />
      case "status_changed":
        return <Activity className="h-4 w-4" />
      case "assignment_changed":
        return <User className="h-4 w-4" />
      default:
        return <Activity className="h-4 w-4" />
    }
  }

  const getActivityColor = (type: string) => {
    switch (type) {
      case "ticket_created":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
      case "ticket_updated":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
      case "comment_added":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      case "status_changed":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300"
      case "assignment_changed":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Activity className="h-5 w-5" />
          <span>Recent Activity</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-96">
          {activities.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="space-y-1">
              {activities.map((activity) => (
                <div key={activity.id} className="p-3 border-b hover:bg-muted/50 transition-colors">
                  <div className="flex items-start space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={activity.user.avatar || "/placeholder.svg"} alt={activity.user.name} />
                      <AvatarFallback>{activity.user.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <Badge className={getActivityColor(activity.type)} variant="secondary">
                          {getActivityIcon(activity.type)}
                        </Badge>
                        <span className="font-medium text-sm">{activity.user.name}</span>
                        <span className="text-sm text-muted-foreground">{activity.description}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
