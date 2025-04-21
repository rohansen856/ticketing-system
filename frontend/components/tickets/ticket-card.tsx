import Link from "next/link"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Ticket } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"
import { MessageSquare, Paperclip, User, Clock } from "lucide-react"

interface TicketCardProps {
  ticket: Ticket
  showAssignee?: boolean
  onStatusChange?: (ticketId: string, status: string) => void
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

export function TicketCard({ ticket, showAssignee = true, onStatusChange }: TicketCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <Link href={`/tickets/${ticket.id}`} className="block">
              <h3 className="font-semibold text-lg hover:text-primary transition-colors truncate">{ticket.title}</h3>
            </Link>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{ticket.description}</p>
          </div>
          <div className="flex items-center space-x-2 ml-4">
            <Badge className={priorityColors[ticket.priority]} variant="secondary">
              {ticket.priority}
            </Badge>
            <Badge className={statusColors[ticket.status]} variant="secondary">
              {ticket.status}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <User className="h-4 w-4" />
              <span>{ticket.user.name}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="h-4 w-4" />
              <span>{formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</span>
            </div>
            {ticket.comments.length > 0 && (
              <div className="flex items-center space-x-1">
                <MessageSquare className="h-4 w-4" />
                <span>{ticket.comments.length}</span>
              </div>
            )}
            {ticket.attachments.length > 0 && (
              <div className="flex items-center space-x-1">
                <Paperclip className="h-4 w-4" />
                <span>{ticket.attachments.length}</span>
              </div>
            )}
          </div>
          {showAssignee && ticket.assignedTo && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">Assigned to:</span>
              <Avatar className="h-6 w-6">
                <AvatarImage src={ticket.assignedTo.avatar || "/placeholder.svg"} alt={ticket.assignedTo.name} />
                <AvatarFallback className="text-xs">{ticket.assignedTo.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{ticket.assignedTo.name}</span>
            </div>
          )}
        </div>
        {ticket.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {ticket.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
