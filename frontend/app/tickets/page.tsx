"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { TicketCard } from "@/components/tickets/ticket-card"
import { TicketFiltersComponent } from "@/components/tickets/ticket-filters"
import { TicketSearch } from "@/components/tickets/ticket-search"
import { useAuth } from "@/hooks/use-auth"
import { apiClient, handleApiResponse } from "@/lib/api"
import type { Ticket, TicketFilters } from "@/lib/types"
import { Plus, Filter } from "lucide-react"

export default function TicketsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [filteredTickets, setFilteredTickets] = useState<Ticket[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [filters, setFilters] = useState<TicketFilters>({})
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      fetchTickets()
    }
  }, [user])

  useEffect(() => {
    applyFilters()
  }, [tickets, filters])

  const fetchTickets = async () => {
    try {
      const data = await handleApiResponse(apiClient.get<{ tickets: Ticket[] }>("/tickets"))
      setTickets(data.tickets)
    } catch (error) {
      console.error("Failed to fetch tickets:", error)
    } finally {
      setTicketsLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...tickets]

    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(
        (ticket) =>
          ticket.title.toLowerCase().includes(searchLower) ||
          ticket.description.toLowerCase().includes(searchLower) ||
          ticket.user.name.toLowerCase().includes(searchLower),
      )
    }

    if (filters.status?.length) {
      filtered = filtered.filter((ticket) => filters.status!.includes(ticket.status))
    }

    if (filters.priority?.length) {
      filtered = filtered.filter((ticket) => filters.priority!.includes(ticket.priority))
    }

    if (filters.category) {
      filtered = filtered.filter((ticket) => ticket.category === filters.category)
    }

    setFilteredTickets(filtered)
  }

  const clearFilters = () => {
    setFilters({})
  }

  const handleSearch = (query: string, searchFilters: any) => {
    const combinedFilters: TicketFilters = {
      ...filters,
      search: query || undefined,
      status: searchFilters.status !== "any" ? [searchFilters.status] : undefined,
      priority: searchFilters.priority !== "any" ? [searchFilters.priority] : undefined,
    }
    setFilters(combinedFilters)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-heading font-bold">{user.role === "user" ? "My Tickets" : "All Tickets"}</h1>
            <p className="text-muted-foreground">
              {user.role === "user" ? "View and manage your support tickets" : "Manage all support tickets"}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            {user.role === "user" && (
              <Button asChild>
                <Link href="/tickets/new">
                  <Plus className="h-4 w-4 mr-2" />
                  New Ticket
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="mb-6">
          <TicketSearch onSearch={handleSearch} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {showFilters && (
            <div className="lg:col-span-1">
              <TicketFiltersComponent filters={filters} onFiltersChange={setFilters} onClearFilters={clearFilters} />
            </div>
          )}
          <div className={showFilters ? "lg:col-span-3" : "lg:col-span-4"}>
            {ticketsLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-32 bg-muted rounded-lg"></div>
                  </div>
                ))}
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium mb-2">No tickets found</h3>
                <p className="text-muted-foreground mb-4">
                  {tickets.length === 0
                    ? "You haven't created any tickets yet."
                    : "Try adjusting your filters to see more results."}
                </p>
                {user.role === "user" && tickets.length === 0 && (
                  <Button asChild>
                    <Link href="/tickets/new">Create Your First Ticket</Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTickets.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} showAssignee={user.role !== "user"} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
