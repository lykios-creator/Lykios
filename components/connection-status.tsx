"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getWebSocketClient } from "@/lib/websocket-client"
import { Activity, Key, Radio, Clock, Database, AlertCircle, RefreshCw, Save, Zap } from "lucide-react"

const PROVIDED_WS_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1dWlkIjoiZHJldy0xN205eW1WYkQiLCJtYXhfc3Vic2NyaXB0aW9ucyI6MiwibWF4X2Nvbm5lY3Rpb25zIjoxLCJwbGFuX2VuZCI6IjIwMjUtMTEtMDFUMDM6MTM6NDMuMDE1MTQ2IiwibmV3c2ZlZWQiOnRydWUsImlhdCI6MTc2MTEwMjgyMywiZXhwIjoxNzYxOTY2ODIzfQ.RhBhaWvLKJqwduIMMaiKJrk1In7hp7La0qHM8oV0JIU"
const PROVIDED_WS_KEY_EXPIRY = 1761966823

interface ConnectionInfo {
  wsConnected: boolean
  wsApiKey: string | null
  lastDataReceived: Date | null
  lastError: string | null
}

export function ConnectionStatus() {
  const [info, setInfo] = useState<ConnectionInfo>({
    wsConnected: false,
    wsApiKey: null,
    lastDataReceived: null,
    lastError: null,
  })

  const [manualKey, setManualKey] = useState("")
  const [showKeyInput, setShowKeyInput] = useState(false)

  useEffect(() => {
    const wsClient = getWebSocketClient()

    const unsubStatus = wsClient.onStatus((connected) => {
      setInfo((prev) => ({ ...prev, wsConnected: connected }))
    })

    const unsubData = wsClient.onData(() => {
      setInfo((prev) => ({ ...prev, lastDataReceived: new Date() }))
    })

    const updateInfo = () => {
      setInfo((prev) => ({
        ...prev,
        wsConnected: wsClient.isConnected(),
        wsApiKey: wsClient.getApiKey(),
        lastError: wsClient.getLastError(),
      }))
    }

    updateInfo()
    const interval = setInterval(updateInfo, 1000)

    wsClient.connect().catch((error) => {
      console.error("[v0] Failed to connect WebSocket:", error)
    })

    return () => {
      unsubStatus()
      unsubData()
      clearInterval(interval)
    }
  }, [])

  const getTimeSinceLastData = () => {
    if (!info.lastDataReceived) return "Waiting..."
    const seconds = Math.floor((Date.now() - info.lastDataReceived.getTime()) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    return `${minutes}m ago`
  }

  const handleClearCache = () => {
    const wsClient = getWebSocketClient()
    wsClient.clearCachedKey()
    wsClient.disconnect()
    setTimeout(() => {
      wsClient.connect()
    }, 1000)
  }

  const handleSaveManualKey = () => {
    if (manualKey.trim()) {
      const wsClient = getWebSocketClient()
      wsClient.setManualKey(manualKey.trim())
      setManualKey("")
      setShowKeyInput(false)
      wsClient.disconnect()
      setTimeout(() => {
        wsClient.connect()
      }, 1000)
    }
  }

  const handleStoreProvidedKey = () => {
    const wsClient = getWebSocketClient()
    const expiryDate = new Date(PROVIDED_WS_KEY_EXPIRY * 1000)

    console.log("[v0] Storing provided WebSocket key...")
    console.log("[v0] Key expires:", expiryDate.toISOString())

    // Store in localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("insightsentry_ws_key", PROVIDED_WS_KEY)
      localStorage.setItem("insightsentry_ws_key_expiry", expiryDate.toISOString())
      console.log("[v0] WebSocket key stored successfully!")
    }

    wsClient.setManualKey(PROVIDED_WS_KEY)
    wsClient.disconnect()
    setTimeout(() => {
      wsClient.connect()
    }, 1000)
  }

  return (
    <Card className="p-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Data Stream Status</h3>
          <Badge variant={info.wsConnected ? "default" : "secondary"} className="gap-1">
            <Activity className="h-3 w-3" />
            {info.wsConnected ? "Connected" : "Disconnected"}
          </Badge>
        </div>

        <div className="space-y-2 text-xs">
          {/* WebSocket Status */}
          <div className="flex items-center justify-between rounded-md bg-muted/50 p-2">
            <div className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">WebSocket</span>
            </div>
            <span className={info.wsConnected ? "text-success" : "text-muted-foreground"}>
              {info.wsConnected ? "Live" : "Offline"}
            </span>
          </div>

          {/* API Key Status */}
          <div className="flex items-center justify-between rounded-md bg-muted/50 p-2">
            <div className="flex items-center gap-2">
              <Key className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">WS API Key</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={info.wsApiKey ? "text-success" : "text-muted-foreground"}>
                {info.wsApiKey ? "Cached" : "Pending"}
              </span>
              {info.wsApiKey && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1"
                  onClick={handleClearCache}
                  title="Clear cached key and reconnect"
                >
                  <RefreshCw className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          {/* Active Subscriptions */}
          <div className="rounded-md border border-primary/20 bg-primary/5 p-2">
            <div className="mb-1 flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-primary" />
              <span className="font-semibold text-primary">Active Subscriptions</span>
            </div>
            <div className="ml-5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-foreground">CME_MINI:NQ1!</span>
                <Badge variant="outline" className="h-5 text-[10px]">
                  Quote
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-foreground">CME_MINI:NQ1!</span>
                <Badge variant="outline" className="h-5 text-[10px]">
                  1m Bars
                </Badge>
              </div>
            </div>
          </div>

          {/* Last Data Received */}
          <div className="flex items-center justify-between rounded-md bg-muted/50 p-2">
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">Last Update</span>
            </div>
            <span className={info.lastDataReceived ? "text-success" : "text-muted-foreground"}>
              {getTimeSinceLastData()}
            </span>
          </div>
        </div>

        {info.lastError && info.lastError.includes("Rate limit") && (
          <div className="space-y-2">
            <div className="rounded-md border border-red-500/20 bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold">Daily WebSocket Key Quota Exceeded</div>
                  <div className="mt-1">
                    You can only request 10 WebSocket keys per day. The cached key will be used if available. Quota
                    resets daily.
                  </div>
                </div>
              </div>
            </div>

            <Button variant="default" size="sm" className="w-full text-xs" onClick={handleStoreProvidedKey}>
              <Zap className="mr-2 h-3 w-3" />
              Use Provided WebSocket Key
            </Button>

            {!showKeyInput ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs bg-transparent"
                onClick={() => setShowKeyInput(true)}
              >
                <Key className="mr-2 h-3 w-3" />
                Enter Different Key Manually
              </Button>
            ) : (
              <div className="space-y-2 rounded-md border border-primary/20 bg-primary/5 p-2">
                <div className="text-xs font-semibold text-primary">Enter WebSocket API Key</div>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Paste your WebSocket key here..."
                    value={manualKey}
                    onChange={(e) => setManualKey(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button size="sm" className="h-8 px-2" onClick={handleSaveManualKey}>
                    <Save className="h-3 w-3" />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-full text-xs"
                  onClick={() => {
                    setShowKeyInput(false)
                    setManualKey("")
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}

        {!info.wsConnected && !info.lastError?.includes("Rate limit") && (
          <div className="rounded-md border border-yellow-500/20 bg-yellow-500/10 p-2 text-xs text-yellow-600 dark:text-yellow-400">
            WebSocket disconnected. Attempting to reconnect...
          </div>
        )}

        {info.wsConnected && !info.lastDataReceived && (
          <div className="rounded-md border border-blue-500/20 bg-blue-500/10 p-2 text-xs text-blue-600 dark:text-blue-400">
            Connected and waiting for market data from CME_MINI:NQ1!...
          </div>
        )}
      </div>
    </Card>
  )
}
