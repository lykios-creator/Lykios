// WebSocket client for InsightSentry real-time data

const RAPIDAPI_KEY = "6fb0729471mshaf452828ba50eccp16d4e0jsnaf045dddec82"
const RAPIDAPI_HOST = "insightsentry.p.rapidapi.com"
const WS_ENDPOINT = "wss://realtime.insightsentry.com/live"
const NQ_SYMBOL = "CME_MINI:NQ1!" // NASDAQ-100 E-mini Futures
const WS_KEY_STORAGE = "insightsentry_ws_key"
const WS_KEY_EXPIRY_STORAGE = "insightsentry_ws_key_expiry"

export interface RealtimeQuote {
  code: string
  last: number
  change: number
  change_percent: number
  high: number
  low: number
  volume: number
  timestamp: number
}

export interface RealtimeBar {
  code: string
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

type DataCallback = (data: RealtimeQuote | RealtimeBar) => void
type ErrorCallback = (error: Error) => void
type StatusCallback = (connected: boolean) => void

class WebSocketClient {
  private ws: WebSocket | null = null
  private wsApiKey: string | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 2000
  private reconnectTimer: NodeJS.Timeout | null = null
  private pingInterval: NodeJS.Timeout | null = null
  private lastError: string | null = null

  private dataCallbacks: Set<DataCallback> = new Set()
  private errorCallbacks: Set<ErrorCallback> = new Set()
  private statusCallbacks: Set<StatusCallback> = new Set()

  async connect() {
    try {
      console.log("[v0] Starting WebSocket connection...")

      if (!this.wsApiKey) {
        this.loadCachedKey()
      }

      if (!this.wsApiKey) {
        await this.fetchWebSocketKey()
      }

      if (this.wsApiKey) {
        console.log("[v0] WebSocket API key available:", this.wsApiKey.substring(0, 10) + "...")
      }

      if (!this.wsApiKey) {
        throw new Error("Failed to obtain WebSocket API key")
      }

      this.ws = new WebSocket(WS_ENDPOINT)

      this.ws.onopen = () => {
        console.log("[v0] WebSocket connected")
        this.reconnectAttempts = 0
        this.notifyStatus(true)

        this.subscribe()

        this.startPing()
      }

      this.ws.onmessage = (event) => {
        const message = event.data

        if (message === "pong") {
          console.log("[v0] Received pong from server")
          return
        }

        try {
          const data = JSON.parse(message)

          if (data.server_time) {
            const latency = Date.now() - data.server_time
            console.log("[v0] Server heartbeat received, latency:", latency, "ms")
            return
          }

          if (data.message) {
            console.log("[v0] Server message:", data.message)
            if (data.message.includes("error") || data.message.includes("Invalid")) {
              this.notifyError(new Error(data.message))
            }
            return
          }

          if (data.data && Array.isArray(data.data)) {
            const quoteData = data.data[0]
            if (quoteData && quoteData.code) {
              console.log("[v0] Received quote data:", quoteData.code, "price:", quoteData.last_price)
              const quote: RealtimeQuote = {
                code: quoteData.code,
                last: quoteData.last_price,
                change: quoteData.change,
                change_percent: quoteData.change_percent,
                high: quoteData.high_price,
                low: quoteData.low_price,
                volume: quoteData.volume,
                timestamp: data.last_update || Date.now(),
              }
              this.notifyData(quote)
            }
            return
          }

          if (data.series && Array.isArray(data.series) && data.series.length > 0) {
            console.log("[v0] Received series data:", data.code, "bars:", data.series.length)
            data.series.forEach((bar: any) => {
              const barData: RealtimeBar = {
                code: data.code,
                time: bar.time,
                open: bar.open,
                high: bar.high,
                low: bar.low,
                close: bar.close,
                volume: bar.volume,
              }
              this.notifyData(barData)
            })
            return
          }

          if (data.code && data.last_price !== undefined) {
            console.log("[v0] Received direct quote:", data.code, "price:", data.last_price)
            const quote: RealtimeQuote = {
              code: data.code,
              last: data.last_price,
              change: data.change || 0,
              change_percent: data.change_percent || 0,
              high: data.high || data.last_price,
              low: data.low || data.last_price,
              volume: data.volume || 0,
              timestamp: data.lp_time || Date.now(),
            }
            this.notifyData(quote)
            return
          }

          if (data.code && (data.bid !== undefined || data.ask !== undefined)) {
            console.log("[v0] Received bid/ask:", data.code, "bid:", data.bid, "ask:", data.ask)
            // Could add bid/ask handling here if needed
            return
          }

          if (data.code && data.volume !== undefined && Object.keys(data).length <= 2) {
            console.log("[v0] Received volume update:", data.code, "volume:", data.volume)
            return
          }

          console.log("[v0] Unhandled WebSocket message:", data)
        } catch (error) {
          console.error("[v0] Error parsing WebSocket message:", message.substring(0, 100))
        }
      }

      this.ws.onerror = (error) => {
        console.error("[v0] WebSocket error:", error)
        this.notifyError(new Error("WebSocket connection error"))
      }

      this.ws.onclose = () => {
        console.log("[v0] WebSocket disconnected")
        this.notifyStatus(false)
        this.stopPing()
        this.attemptReconnect()
      }
    } catch (error) {
      console.error("[v0] Failed to connect WebSocket:", error)
      this.lastError = error instanceof Error ? error.message : String(error)
      this.notifyError(error as Error)
      this.attemptReconnect()
    }
  }

  private loadCachedKey() {
    if (typeof window === "undefined") return

    try {
      const cachedKey = localStorage.getItem(WS_KEY_STORAGE)
      const expiry = localStorage.getItem(WS_KEY_EXPIRY_STORAGE)

      if (cachedKey && expiry) {
        const expiryDate = new Date(expiry)
        if (expiryDate > new Date()) {
          this.wsApiKey = cachedKey
          console.log("[v0] Using cached WebSocket API key (expires:", expiry, ")")
        } else {
          console.log("[v0] Cached WebSocket key expired")
          localStorage.removeItem(WS_KEY_STORAGE)
          localStorage.removeItem(WS_KEY_EXPIRY_STORAGE)
        }
      }
    } catch (error) {
      console.error("[v0] Error loading cached key:", error)
    }
  }

  private async fetchWebSocketKey() {
    try {
      console.log("[v0] Fetching WebSocket API key from RapidAPI...")
      const response = await fetch(`https://${RAPIDAPI_HOST}/v2/websocket-key`, {
        method: "GET",
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": RAPIDAPI_HOST,
        },
      })

      console.log("[v0] WebSocket key fetch response status:", response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] WebSocket key fetch failed:", errorText)

        if (response.status === 429) {
          this.lastError = "Daily WebSocket key quota exceeded. Using cached key if available."
          throw new Error("Rate limit exceeded for WebSocket key requests")
        }

        throw new Error(`Failed to fetch WebSocket key: ${response.status}`)
      }

      const data = await response.json()
      this.wsApiKey = data.api_key || data.websocket_key || data.key

      if (this.wsApiKey) {
        console.log("[v0] WebSocket API key obtained:", this.wsApiKey.substring(0, 10) + "...")

        if (typeof window !== "undefined") {
          const expiryDate = new Date()
          expiryDate.setDate(expiryDate.getDate() + 7)
          localStorage.setItem(WS_KEY_STORAGE, this.wsApiKey)
          localStorage.setItem(WS_KEY_EXPIRY_STORAGE, expiryDate.toISOString())
          console.log("[v0] WebSocket key cached until:", expiryDate.toISOString())
        }
      } else {
        console.error("[v0] No API key found in response:", data)
      }
    } catch (error) {
      console.error("[v0] Error fetching WebSocket key:", error)
      throw error
    }
  }

  private subscribe() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.wsApiKey) {
      return
    }

    const subscriptionMessage = {
      api_key: this.wsApiKey,
      subscriptions: [
        {
          code: NQ_SYMBOL,
          type: "quote",
        },
        {
          code: NQ_SYMBOL,
          type: "series",
          bar_type: "minute",
          bar_interval: 1,
          extended: "false",
          recent_bars: "true",
        },
      ],
    }

    this.ws.send(JSON.stringify(subscriptionMessage))
    console.log("[v0] Subscribed to", NQ_SYMBOL, "for quote and 1-minute bars")
  }

  private startPing() {
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send("ping")
      }
    }, 15000)
  }

  private stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[v0] Max reconnection attempts reached")
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)

    console.log(`[v0] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)

    this.reconnectTimer = setTimeout(() => {
      this.connect()
    }, delay)
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }

    this.stopPing()

    if (this.ws) {
      this.ws.close()
      this.ws = null
    }

    this.notifyStatus(false)
  }

  onData(callback: DataCallback) {
    this.dataCallbacks.add(callback)
    return () => this.dataCallbacks.delete(callback)
  }

  onError(callback: ErrorCallback) {
    this.errorCallbacks.add(callback)
    return () => this.errorCallbacks.delete(callback)
  }

  onStatus(callback: StatusCallback) {
    this.statusCallbacks.add(callback)
    return () => this.statusCallbacks.delete(callback)
  }

  private notifyData(data: RealtimeQuote | RealtimeBar) {
    this.dataCallbacks.forEach((callback) => callback(data))
  }

  private notifyError(error: Error) {
    this.errorCallbacks.forEach((callback) => callback(error))
  }

  private notifyStatus(connected: boolean) {
    this.statusCallbacks.forEach((callback) => callback(connected))
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN
  }

  getApiKey(): string | null {
    return this.wsApiKey
  }

  getLastError(): string | null {
    return this.lastError
  }

  clearCachedKey() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(WS_KEY_STORAGE)
      localStorage.removeItem(WS_KEY_EXPIRY_STORAGE)
      this.wsApiKey = null
      console.log("[v0] Cached WebSocket key cleared")
    }
  }

  setManualKey(key: string) {
    this.wsApiKey = key
    console.log("[v0] Manual WebSocket key set:", key.substring(0, 10) + "...")

    if (typeof window !== "undefined") {
      const expiryDate = new Date()
      expiryDate.setDate(expiryDate.getDate() + 7)
      localStorage.setItem(WS_KEY_STORAGE, key)
      localStorage.setItem(WS_KEY_EXPIRY_STORAGE, expiryDate.toISOString())
      console.log("[v0] Manual WebSocket key cached until:", expiryDate.toISOString())
    }
  }
}

let wsClient: WebSocketClient | null = null

export function getWebSocketClient(): WebSocketClient {
  if (!wsClient) {
    wsClient = new WebSocketClient()
  }
  return wsClient
}
