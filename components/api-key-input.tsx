"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Settings, CheckCircle2, AlertCircle } from "lucide-react"
import { getAPIStatus } from "@/lib/api"

export function ApiKeyInput() {
  const [open, setOpen] = useState(false)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const checkStatus = () => {
      setIsConnected(getAPIStatus())
    }

    checkStatus()
    const interval = setInterval(checkStatus, 5000)

    return () => clearInterval(interval)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 bg-transparent">
          <Settings className="h-4 w-4" />
          {isConnected ? (
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          ) : (
            <AlertCircle className="h-4 w-4 text-yellow-500" />
          )}
          <span className="hidden sm:inline">{isConnected ? "API Connected" : "Simulated Data"}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>InsightSentry via RapidAPI</DialogTitle>
          <DialogDescription>
            Your application uses InsightSentry through RapidAPI for NQ futures data.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div
            className={`flex items-center gap-2 rounded-md p-3 text-sm ${
              isConnected ? "bg-green-500/10 text-green-600" : "bg-yellow-500/10 text-yellow-600"
            }`}
          >
            {isConnected ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Connected - receiving live data from InsightSentry</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4" />
                <span>Using simulated data (API may be rate limited)</span>
              </>
            )}
          </div>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>API Host: insightsentry.p.rapidapi.com</p>
            <p>Symbol: NQ1! (NASDAQ-100 E-mini Futures)</p>
            <p>Update Interval: 10 seconds (with 5s cache)</p>
            <p className="text-xs">Note: Data is cached to prevent rate limiting</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
