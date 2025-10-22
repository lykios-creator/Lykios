"use client"

import { useEffect, useState, useCallback } from "react"
import { Card } from "@/components/ui/card"
import { fetchCurrentPrice } from "@/lib/api"
import { Activity, TrendingUp, Shield, Loader2 } from "lucide-react"

interface MarketMetrics {
  volatility: number
  momentum: number
  trend: "bullish" | "bearish" | "neutral"
  support: number
  resistance: number
}

export function MarketStats() {
  const [metrics, setMetrics] = useState<MarketMetrics | null>(null)
  const [loading, setLoading] = useState(true)

  const loadMetrics = useCallback(async () => {
    try {
      const priceData = await fetchCurrentPrice()

      if (!priceData) {
        console.log("[v0] No price data available for metrics calculation")
        setLoading(false)
        return
      }

      // Calculate simple metrics from current price data
      const volatility = Math.abs(priceData.changePercent) * 3
      const momentum = priceData.changePercent
      const trend = momentum > 0.5 ? "bullish" : momentum < -0.5 ? "bearish" : "neutral"

      setMetrics({
        volatility,
        momentum,
        trend,
        support: priceData.low,
        resistance: priceData.high,
      })
    } catch (error) {
      console.error("[v0] Error calculating metrics:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMetrics()
    const interval = setInterval(loadMetrics, 30000)

    return () => clearInterval(interval)
  }, [loadMetrics])

  if (loading) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center space-y-4 py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Calculating metrics...</p>
        </div>
      </Card>
    )
  }

  if (!metrics) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center space-y-4 py-8">
          <Activity className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Waiting for market data...</p>
        </div>
      </Card>
    )
  }

  const trendColor =
    metrics.trend === "bullish"
      ? "text-success"
      : metrics.trend === "bearish"
        ? "text-destructive"
        : "text-muted-foreground"

  return (
    <Card className="p-6">
      <h3 className="mb-4 text-lg font-semibold">Market Metrics</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-secondary p-4">
          <div className="flex items-center gap-3">
            <Activity className="h-5 w-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Volatility</p>
              <p className="font-mono text-lg font-semibold">{metrics.volatility.toFixed(1)}%</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-secondary p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Trend</p>
              <p className={`text-lg font-semibold capitalize ${trendColor}`}>{metrics.trend}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-secondary p-4">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-primary" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Support / Resistance</p>
              <p className="font-mono text-sm font-semibold">
                ${metrics.support.toFixed(2)} / ${metrics.resistance.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
