"use client"

import { Badge } from "@/components/ui/badge"
import { useRealtime } from "@/hooks/use-realtime"
import { Wifi, WifiOff } from "lucide-react"

export function ConnectionStatus() {
  const { isConnected } = useRealtime()

  return (
    <Badge variant={isConnected ? "default" : "destructive"} className="flex items-center space-x-1">
      {isConnected ? (
        <>
          <Wifi className="h-3 w-3" />
          <span>Connected</span>
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          <span>Disconnected</span>
        </>
      )}
    </Badge>
  )
}
