"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useNotifications } from "@/hooks/use-notifications"
import { useRealtime } from "@/hooks/use-realtime"
import { formatDistanceToNow } from "date-fns"
import { Bell, Check, X, ExternalLink } from "lucide-react"
import Link from "next/link"

export function NotificationCenter() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } = useNotifications()
  const { subscribe } = useRealtime()
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    // Subscribe to real-time events and convert them to notifications
    const unsubscribers = [
      subscribe("ticket_created", (event) => {
        if (event.userId !== event.data.userId) {
          // Don't notify the creator
          useNotifications.getState?.().addNotification({
            title: "New Ticket Created",
            message: `${event.data.user.name} created: ${event.data.title}`,
            type: "info",
            actionUrl: `/tickets/${event.data.id}`,
          })
        }
      }),
      subscribe("ticket_updated", (event) => {
        useNotifications.getState?.().addNotification({
          title: "Ticket Updated",
          message: `Ticket #${event.data.id} status changed to ${event.data.status}`,
          type: "info",
          actionUrl: `/tickets/${event.data.id}`,
        })
      }),
      subscribe("comment_added", (event) => {
        if (event.userId !== event.data.userId) {
          // Don't notify the commenter
          useNotifications.getState?.().addNotification({
            title: "New Comment",
            message: `${event.data.user.name} commented on ticket #${event.data.ticketId}`,
            type: "info",
            actionUrl: `/tickets/${event.data.ticketId}`,
          })
        }
      }),
      subscribe("assignment_changed", (event) => {
        useNotifications.getState?.().addNotification({
          title: "Ticket Assigned",
          message: `Ticket #${event.data.ticketId} assigned to ${event.data.assignee.name}`,
          type: "success",
          actionUrl: `/tickets/${event.data.ticketId}`,
        })
      }),
    ]

    return () => {
      unsubscribers.forEach((unsub) => unsub())
    }
  }, [subscribe])

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "success":
        return "✅"
      case "warning":
        return "⚠️"
      case "error":
        return "❌"
      default:
        return "ℹ️"
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Notifications</CardTitle>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                  <Check className="h-4 w-4 mr-2" />
                  Mark all read
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-3 border-b hover:bg-muted/50 transition-colors ${
                        !notification.read ? "bg-muted/30" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="text-sm">{getNotificationIcon(notification.type)}</span>
                            <p className="font-medium text-sm truncate">{notification.title}</p>
                            {!notification.read && <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                            </span>
                            <div className="flex items-center space-x-1">
                              {notification.actionUrl && (
                                <Button variant="ghost" size="sm" asChild>
                                  <Link href={notification.actionUrl} onClick={() => setIsOpen(false)}>
                                    <ExternalLink className="h-3 w-3" />
                                  </Link>
                                </Button>
                              )}
                              {!notification.read && (
                                <Button variant="ghost" size="sm" onClick={() => markAsRead(notification.id)}>
                                  <Check className="h-3 w-3" />
                                </Button>
                              )}
                              <Button variant="ghost" size="sm" onClick={() => removeNotification(notification.id)}>
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  )
}
