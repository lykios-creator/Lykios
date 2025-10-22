// API utilities for fetching NQ futures data via RapidAPI

const RAPIDAPI_KEY = "6fb0729471mshaf452828ba50eccp16d4e0jsnaf045dddec82"
const RAPIDAPI_HOST = "insightsentry.p.rapidapi.com"
const BASE_URL = `https://${RAPIDAPI_HOST}`

// NQ Futures symbol
const NQ_SYMBOL = "CME_MINI:NQ1!" // NASDAQ-100 E-mini Futures

export interface PriceData {
  price: number
  change: number
  changePercent: number
  high: number
  low: number
  volume: number
  timestamp: number
}

export interface ChartDataPoint {
  time: string
  price: number
  volume: number
}

export interface MarketMetrics {
  volatility: number
  momentum: number
  trend: "bullish" | "bearish" | "neutral"
  support: number
  resistance: number
}

let priceCache: { data: PriceData; timestamp: number } | null = null
const PRICE_CACHE_DURATION = 5000 // 5 seconds

export async function fetchCurrentPrice(): Promise<PriceData | null> {
  if (priceCache && Date.now() - priceCache.timestamp < PRICE_CACHE_DURATION) {
    return priceCache.data
  }

  try {
    console.log("[v0] Fetching price from InsightSentry API...")
    const response = await fetch(`${BASE_URL}/symbols/quotes?symbols=${encodeURIComponent(NQ_SYMBOL)}`, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": RAPIDAPI_KEY,
        "X-RapidAPI-Host": RAPIDAPI_HOST,
      },
    })

    if (!response.ok) {
      console.log(`[v0] API Error: ${response.status}`)
      return null
    }

    const data = await response.json()
    console.log("[v0] API Response:", data)

    if (data && data.length > 0) {
      const quote = data[0]
      const priceData = {
        price: quote.last || quote.price || 0,
        change: quote.change || 0,
        changePercent: quote.change_percent || 0,
        high: quote.high || 0,
        low: quote.low || 0,
        volume: quote.volume || 0,
        timestamp: Date.now(),
      }

      priceCache = { data: priceData, timestamp: Date.now() }
      return priceData
    }

    return null
  } catch (error) {
    console.log("[v0] API fetch error:", error)
    return null
  }
}

const chartCache: Map<string, { data: ChartDataPoint[]; timestamp: number }> = new Map()
const CHART_CACHE_DURATION = 30000 // 30 seconds

export async function fetchChartData(interval: "1m" | "5m" | "15m" | "1h" = "5m"): Promise<ChartDataPoint[]> {
  const cached = chartCache.get(interval)
  if (cached && Date.now() - cached.timestamp < CHART_CACHE_DURATION) {
    return cached.data
  }

  try {
    const intervalMap = {
      "1m": { bar_type: "minute", bar_interval: 1, points: 60 },
      "5m": { bar_type: "minute", bar_interval: 5, points: 50 },
      "15m": { bar_type: "minute", bar_interval: 15, points: 40 },
      "1h": { bar_type: "hour", bar_interval: 1, points: 24 },
    }

    const config = intervalMap[interval]
    const endTime = Math.floor(Date.now() / 1000)
    const startTime = endTime - config.points * config.bar_interval * 60

    console.log(`[v0] Fetching ${interval} chart data from InsightSentry API...`)
    const response = await fetch(
      `${BASE_URL}/symbols/${encodeURIComponent(NQ_SYMBOL)}/series?bar_type=${config.bar_type}&bar_interval=${config.bar_interval}&start=${startTime}&end=${endTime}`,
      {
        method: "GET",
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": RAPIDAPI_HOST,
        },
      },
    )

    if (!response.ok) {
      console.log(`[v0] Chart API Error: ${response.status}`)
      return []
    }

    const data = await response.json()
    console.log("[v0] Chart data received:", data)

    if (data && Array.isArray(data) && data.length > 0) {
      const chartData = data.map((bar: any) => ({
        time: new Date(bar.time || bar.timestamp).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        price: bar.close || bar.price || 0,
        volume: bar.volume || 0,
      }))

      chartCache.set(interval, { data: chartData, timestamp: Date.now() })
      return chartData
    }

    return []
  } catch (error) {
    console.log("[v0] Chart fetch error:", error)
    return []
  }
}

export function getAPIStatus(): boolean {
  return priceCache !== null && Date.now() - priceCache.timestamp < 60000
}
