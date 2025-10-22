"use client"

import { useEffect, useState, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  createChart,
  CandlestickSeries,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
} from "lightweight-charts"
import { getWebSocketClient, type RealtimeBar } from "@/lib/websocket-client"

type Interval = "1m" | "5m" | "15m" | "1h"

export function PriceChart() {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
  const [interval, setInterval] = useState<Interval>("1m")
  const [hasData, setHasData] = useState(false)
  const lastTimeRef = useRef<number>(0)

  useEffect(() => {
    if (!chartContainerRef.current) return

    const isDark = document.documentElement.classList.contains("dark")

    const containerWidth = chartContainerRef.current.clientWidth || 800
    const containerHeight = 300

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: "transparent" },
        textColor: isDark ? "#e5e7eb" : "#1f2937",
      },
      grid: {
        vertLines: { color: isDark ? "#374151" : "#e5e7eb" },
        horzLines: { color: isDark ? "#374151" : "#e5e7eb" },
      },
      width: containerWidth,
      height: containerHeight,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    })

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    })

    chartRef.current = chart
    seriesRef.current = candlestickSeries

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        })
      }
    }

    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      chart.remove()
    }
  }, [])

  useEffect(() => {
    const wsClient = getWebSocketClient()
    const barsMap = new Map<number, CandlestickData>()

    const unsubscribe = wsClient.onData((data) => {
      if ("close" in data && "open" in data) {
        const bar = data as RealtimeBar

        if (
          !bar.time ||
          !bar.open ||
          !bar.high ||
          !bar.low ||
          !bar.close ||
          isNaN(bar.open) ||
          isNaN(bar.high) ||
          isNaN(bar.low) ||
          isNaN(bar.close)
        ) {
          return
        }

        const timeInSeconds = bar.time as Time

        if (bar.time < lastTimeRef.current) {
          return
        }

        const candleData: CandlestickData = {
          time: timeInSeconds,
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
        }

        barsMap.set(bar.time, candleData)

        if (seriesRef.current) {
          try {
            if (!hasData && barsMap.size > 1) {
              const sortedBars = Array.from(barsMap.values()).sort((a, b) => (a.time as number) - (b.time as number))
              seriesRef.current.setData(sortedBars)
              console.log("[v0] Loaded", sortedBars.length, "historical bars")
              setHasData(true)
            } else {
              seriesRef.current.update(candleData)
              if (!hasData) setHasData(true)
            }
            lastTimeRef.current = bar.time
          } catch (error) {
            console.error("[v0] Error updating chart:", error)
          }
        }
      }
    })

    return () => {
      unsubscribe()
    }
  }, [hasData])

  return (
    <Card className="overflow-hidden p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Price Chart</h3>
          <div className="flex gap-2">
            {(["1m", "5m", "15m", "1h"] as Interval[]).map((int) => (
              <Button
                key={int}
                variant={interval === int ? "default" : "outline"}
                size="sm"
                onClick={() => setInterval(int)}
                disabled={int !== "1m"}
              >
                {int}
              </Button>
            ))}
          </div>
        </div>

        <div className="relative h-[300px] w-full">
          <div ref={chartContainerRef} className="h-full w-full" />
          {!hasData && (
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2 bg-background/80 backdrop-blur-sm">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground border-t-transparent" />
              <p className="text-sm text-muted-foreground">Waiting for chart data...</p>
              <p className="text-xs text-muted-foreground">Loading historical bars from CME_MINI:NQ1!</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
