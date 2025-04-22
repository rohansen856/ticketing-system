"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import type { TicketFilters } from "@/lib/types"
import { Search, Filter, X } from "lucide-react"

interface TicketFiltersProps {
  filters: TicketFilters
  onFiltersChange: (filters: TicketFilters) => void
  onClearFilters: () => void
}

const statusOptions = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
]

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
]

const categoryOptions = [
  { value: "technical", label: "Technical" },
  { value: "billing", label: "Billing" },
  { value: "feature-request", label: "Feature Request" },
  { value: "bug-report", label: "Bug Report" },
  { value: "general", label: "General" },
]

export function TicketFiltersComponent({ filters, onFiltersChange, onClearFilters }: TicketFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleStatusChange = (status: string, checked: boolean) => {
    const currentStatus = filters.status || []
    const newStatus = checked ? [...currentStatus, status] : currentStatus.filter((s) => s !== status)
    onFiltersChange({ ...filters, status: newStatus.length > 0 ? newStatus : undefined })
  }

  const handlePriorityChange = (priority: string, checked: boolean) => {
    const currentPriority = filters.priority || []
    const newPriority = checked ? [...currentPriority, priority] : currentPriority.filter((p) => p !== priority)
    onFiltersChange({ ...filters, priority: newPriority.length > 0 ? newPriority : undefined })
  }

  const hasActiveFilters = filters.status?.length || filters.priority?.length || filters.category || filters.search

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Filters</CardTitle>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={() => setShowAdvanced(!showAdvanced)}>
              <Filter className="h-4 w-4 mr-2" />
              {showAdvanced ? "Simple" : "Advanced"}
            </Button>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={onClearFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tickets..."
            value={filters.search || ""}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value || undefined })}
            className="pl-10"
          />
        </div>

        {/* Quick Status Filter */}
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((status) => (
            <Badge
              key={status.value}
              variant={filters.status?.includes(status.value) ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => handleStatusChange(status.value, !filters.status?.includes(status.value))}
            >
              {status.label}
            </Badge>
          ))}
        </div>

        {showAdvanced && (
          <>
            {/* Priority Filter */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Priority</Label>
              <div className="grid grid-cols-2 gap-2">
                {priorityOptions.map((priority) => (
                  <div key={priority.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`priority-${priority.value}`}
                      checked={filters.priority?.includes(priority.value) || false}
                      onCheckedChange={(checked) => handlePriorityChange(priority.value, checked as boolean)}
                    />
                    <Label htmlFor={`priority-${priority.value}`} className="text-sm">
                      {priority.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Category</Label>
              <Select
                value={filters.category || "all"}
                onValueChange={(value) => onFiltersChange({ ...filters, category: value || undefined })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoryOptions.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
