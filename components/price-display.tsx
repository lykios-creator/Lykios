"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { fetchCurrentPrice } from "@/lib/api"
import { getWebSocketClient } from "@/lib/websocket-client"
import type { PriceData } from "@/lib/api"
import type { RealtimeQuote, RealtimeBar } from "@/lib/websocket-client"
import { TrendingUp, TrendingDown, Loader2 } from "lucide-react"

export function PriceDisplay() {
  const [priceData, setPriceData] = useState<PriceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [dataSource, setDataSource] = useState<"websocket" | "api" | "none">("none")

  useEffect(() => {
    const wsClient = getWebSocketClient()

    const unsubData = wsClient.onData((data) => {
      if ("last" in data) {
        const quote = data as RealtimeQuote
        console.log("[v0] Updating price display with quote:", quote.last)
        setPriceData({
          price: quote.last,
          change: quote.change || 0,
          changePercent: quote.change_percent || 0,
          high: quote.high || 0,
          low: quote.low || 0,
          volume: quote.volume || 0,
          timestamp: quote.timestamp,
        })
        setDataSource("websocket")
        setLoading(false)
      } else if ("close" in data) {
        const bar = data as RealtimeBar
        console.log("[v0] Updating price display with bar:", bar.close)
        setPriceData((prev) => ({
          price: bar.close,
          change: prev?.change || 0,
          changePercent: prev?.changePercent || 0,
          high: bar.high,
          low: bar.low,
          volume: bar.volume,
          timestamp: bar.time * 1000,
        }))
        setDataSource("websocket")
        setLoading(false)
      }
    })

    const unsubStatus = wsClient.onStatus((connected) => {
      setIsConnected(connected)
    })

    const pollInterval = setInterval(async () => {
      if (!wsClient.isConnected()) {
        const data = await fetchCurrentPrice()
        if (data) {
          setPriceData(data)
          setDataSource("api")
          setLoading(false)
        }
      }
    }, 10000)

    // Initial load
    fetchCurrentPrice().then((data) => {
      if (data) {
        setPriceData(data)
        setDataSource("api")
      }
      setLoading(false)
    })

    wsClient.connect().catch((error) => {
      console.error("[v0] Failed to connect WebSocket:", error)
    })

    return () => {
      unsubData()
      unsubStatus()
      clearInterval(pollInterval)
    }
  }, [])

  if (loading || !priceData) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center space-y-4 py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Waiting for market data...</p>
          <p className="text-xs text-muted-foreground">Subscribed to CME_MINI:NQ1!</p>
        </div>
      </Card>
    )
  }

  const isPositive = priceData.change >= 0

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground">NQ Futures (CME_MINI:NQ1!)</p>
              <span className="flex h-2 w-2">
                {dataSource === "websocket" ? (
                  <>
                    <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500"></span>
                  </>
                ) : dataSource === "api" ? (
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500"></span>
                ) : (
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gray-500"></span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">
                {dataSource === "websocket" ? "Live Stream" : dataSource === "api" ? "API Polling" : "No Data"}
              </span>
            </div>
            <div className="flex items-baseline gap-3">
              <h2 className="font-mono text-4xl font-bold">${priceData.price.toFixed(2)}</h2>
              <div
                className={`flex items-center gap-1 text-lg font-semibold ${
                  isPositive ? "text-success" : "text-destructive"
                }`}
              >
                {isPositive ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                <span>
                  {isPositive ? "+" : ""}
                  {priceData.change.toFixed(2)} ({priceData.changePercent.toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted-foreground">High</p>
            <p className="font-mono text-lg font-semibold">${priceData.high.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Low</p>
            <p className="font-mono text-lg font-semibold">${priceData.low.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Volume</p>
            <p className="font-mono text-lg font-semibold">{(priceData.volume / 1000).toFixed(0)}K</p>
          </div>
        </div>
      </div>
    </Card>
  )
}
