"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/hooks/use-auth"
import { apiClient, handleApiResponse } from "@/lib/api"
import type { Ticket, Comment } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"
import { ArrowLeft, MessageSquare, Paperclip, Edit, Trash2, Send, EyeOff } from "lucide-react"
import { useRealtime } from "@/hooks/use-realtime"

interface TicketDetailProps {
  ticketId: string
}

const statusColors = {
  open: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  "in-progress": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  closed: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
}

const priorityColors = {
  low: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
  urgent: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
}

export function TicketDetail({ ticketId }: TicketDetailProps) {
  const { user } = useAuth()
  const router = useRouter()
  const { emit } = useRealtime()
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState("")
  const [isInternal, setIsInternal] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)

  useEffect(() => {
    fetchTicket()
  }, [ticketId])

  const fetchTicket = async () => {
    try {
      const data = await handleApiResponse(apiClient.get<{ ticket: Ticket }>(`/tickets/${ticketId}`))
      setTicket(data.ticket)
    } catch (error) {
      console.error("Failed to fetch ticket:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!ticket) return

    try {
      await handleApiResponse(
        apiClient.patch(`/tickets/${ticketId}`, {
          status: newStatus,
        }),
      )

      const previousStatus = ticket.status
      setTicket({ ...ticket, status: newStatus as any })

      emit("status_changed", {
        ticketId,
        status: newStatus,
        previousStatus,
        user: user,
      })
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim() || !ticket) return

    setSubmittingComment(true)
    try {
      const response = await handleApiResponse(
        apiClient.post<{ comment: Comment }>(`/tickets/${ticketId}/comments`, {
          content: newComment,
          isInternal,
        }),
      )

      setTicket({
        ...ticket,
        comments: [...ticket.comments, response.comment],
      })

      emit("comment_added", {
        ticketId,
        comment: response.comment,
        user: user,
      })

      setNewComment("")
      setIsInternal(false)
    } catch (error) {
      console.error("Failed to add comment:", error)
    } finally {
      setSubmittingComment(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Ticket not found</h1>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  const canEditTicket = user?.role === "admin" || user?.role === "agent" || user?.id === ticket.user.id
  const canAddInternalComment = user?.role === "admin" || user?.role === "agent"

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tickets
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-heading font-bold mb-2">{ticket.title}</h1>
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <span>#{ticket.id}</span>
              <span>Created {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</span>
              <span>by {ticket.user.name}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={priorityColors[ticket.priority]} variant="secondary">
              {ticket.priority}
            </Badge>
            {canEditTicket && (
              <Select value={ticket.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            )}
            {!canEditTicket && (
              <Badge className={statusColors[ticket.status]} variant="secondary">
                {ticket.status}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket Description */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={ticket.user.avatar || "/placeholder.svg"} alt={ticket.user.name} />
                  <AvatarFallback>{ticket.user.name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{ticket.user.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{ticket.description}</p>
              {ticket.attachments.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-medium mb-2 flex items-center">
                    <Paperclip className="h-4 w-4 mr-2" />
                    Attachments
                  </h4>
                  <div className="space-y-2">
                    {ticket.attachments.map((attachment) => (
                      <div key={attachment.id} className="flex items-center space-x-2 p-2 border rounded">
                        <Paperclip className="h-4 w-4" />
                        <span className="flex-1">{attachment.filename}</span>
                        <span className="text-sm text-muted-foreground">
                          {(attachment.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                        <Button variant="outline" size="sm">
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageSquare className="h-5 w-5" />
                <span>Comments ({ticket.comments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticket.comments.map((comment, index) => (
                <div key={comment.id}>
                  <div className="flex items-start space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={comment.user.avatar || "/placeholder.svg"} alt={comment.user.name} />
                      <AvatarFallback>{comment.user.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium">{comment.user.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {comment.user.role}
                        </Badge>
                        {comment.isInternal && (
                          <Badge variant="secondary" className="text-xs flex items-center">
                            <EyeOff className="h-3 w-3 mr-1" />
                            Internal
                          </Badge>
                        )}
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{comment.content}</p>
                    </div>
                  </div>
                  {index < ticket.comments.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}

              {/* Add Comment */}
              <div className="border-t pt-4">
                <div className="space-y-3">
                  <Textarea
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                  />
                  <div className="flex items-center justify-between">
                    {canAddInternalComment && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="internal"
                          checked={isInternal}
                          onChange={(e) => setIsInternal(e.target.checked)}
                          className="rounded"
                        />
                        <label htmlFor="internal" className="text-sm flex items-center">
                          <EyeOff className="h-4 w-4 mr-1" />
                          Internal comment
                        </label>
                      </div>
                    )}
                    <Button onClick={handleAddComment} disabled={!newComment.trim() || submittingComment}>
                      <Send className="h-4 w-4 mr-2" />
                      {submittingComment ? "Adding..." : "Add Comment"}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ticket Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <p className="mt-1">
                  <Badge className={statusColors[ticket.status]} variant="secondary">
                    {ticket.status}
                  </Badge>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Priority</label>
                <p className="mt-1">
                  <Badge className={priorityColors[ticket.priority]} variant="secondary">
                    {ticket.priority}
                  </Badge>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Category</label>
                <p className="mt-1 capitalize">{ticket.category}</p>
              </div>
              {ticket.assignedTo && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Assigned to</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={ticket.assignedTo.avatar || "/placeholder.svg"} alt={ticket.assignedTo.name} />
                      <AvatarFallback className="text-xs">
                        {ticket.assignedTo.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{ticket.assignedTo.name}</span>
                  </div>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-muted-foreground">Created</label>
                <p className="mt-1 text-sm">{formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Last Updated</label>
                <p className="mt-1 text-sm">{formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}</p>
              </div>
              {ticket.tags.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Tags</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {ticket.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {canEditTicket && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full bg-transparent">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Ticket
                </Button>
                {user?.role === "admin" && (
                  <Button variant="outline" className="w-full text-destructive bg-transparent">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Ticket
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
