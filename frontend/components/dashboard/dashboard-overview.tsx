"use client"

import { useAuth } from "@/hooks/use-auth"
import { StatsCard } from "./stats-card"
import { RecentTickets } from "./recent-tickets"
import { LiveMetrics } from "@/components/realtime/live-metrics"
import { ActivityFeed } from "@/components/realtime/activity-feed"
import { Ticket, Users, Clock, CheckCircle, AlertTriangle, TrendingUp } from "lucide-react"

export function DashboardOverview() {
  const { user } = useAuth()

  if (!user) return null

  // Mock data - in real app, fetch from API
  const userStats = {
    totalTickets: 12,
    openTickets: 3,
    resolvedTickets: 9,
    avgResponseTime: "2.4h",
  }

  const agentStats = {
    assignedTickets: 24,
    resolvedToday: 8,
    avgResolutionTime: "4.2h",
    customerSatisfaction: 4.8,
  }

  const adminStats = {
    totalTickets: 156,
    totalUsers: 89,
    activeAgents: 12,
    systemUptime: "99.9%",
  }

  const renderUserDashboard = () => (
    <div className="space-y-6">
      <LiveMetrics />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Total Tickets" value={userStats.totalTickets} description="All your tickets" icon={Ticket} />
        <StatsCard
          title="Open Tickets"
          value={userStats.openTickets}
          description="Awaiting response"
          icon={AlertTriangle}
        />
        <StatsCard
          title="Resolved"
          value={userStats.resolvedTickets}
          description="Successfully resolved"
          icon={CheckCircle}
        />
        <StatsCard
          title="Avg Response"
          value={userStats.avgResponseTime}
          description="Average response time"
          icon={Clock}
        />
      </div>
      <RecentTickets />
      <ActivityFeed />
    </div>
  )

  const renderAgentDashboard = () => (
    <div className="space-y-6">
      <LiveMetrics />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Assigned Tickets"
          value={agentStats.assignedTickets}
          description="Currently assigned to you"
          icon={Ticket}
        />
        <StatsCard
          title="Resolved Today"
          value={agentStats.resolvedToday}
          description="Tickets resolved today"
          icon={CheckCircle}
          trend={{ value: 12, isPositive: true }}
        />
        <StatsCard
          title="Avg Resolution"
          value={agentStats.avgResolutionTime}
          description="Average resolution time"
          icon={Clock}
        />
        <StatsCard
          title="Satisfaction"
          value={`${agentStats.customerSatisfaction}/5`}
          description="Customer satisfaction"
          icon={TrendingUp}
        />
      </div>
      <RecentTickets />
      <ActivityFeed />
    </div>
  )

  const renderAdminDashboard = () => (
    <div className="space-y-6">
      <LiveMetrics />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Tickets"
          value={adminStats.totalTickets}
          description="All tickets in system"
          icon={Ticket}
          trend={{ value: 8, isPositive: true }}
        />
        <StatsCard title="Total Users" value={adminStats.totalUsers} description="Registered users" icon={Users} />
        <StatsCard
          title="Active Agents"
          value={adminStats.activeAgents}
          description="Support agents online"
          icon={Users}
        />
        <StatsCard title="System Uptime" value={adminStats.systemUptime} description="Last 30 days" icon={TrendingUp} />
      </div>
      <RecentTickets />
      <ActivityFeed />
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-bold">Welcome back, {user.name}</h1>
        <p className="text-muted-foreground">
          {user.role === "user" && "Here's an overview of your support tickets"}
          {user.role === "agent" && "Here's your support dashboard overview"}
          {user.role === "admin" && "Here's your system overview"}
        </p>
      </div>

      {user.role === "user" && renderUserDashboard()}
      {user.role === "agent" && renderAgentDashboard()}
      {user.role === "admin" && renderAdminDashboard()}
    </div>
  )
}
