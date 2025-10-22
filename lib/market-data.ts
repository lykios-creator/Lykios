// Market data fetching utilities
// This is a mock implementation - replace with your actual API integration

export async function fetchNQPrice() {
  // Check for API key
  const apiKey = typeof window !== "undefined" ? localStorage.getItem("nq_api_key") : null

  if (!apiKey) {
    // Return mock data if no API key
    return {
      price: 20150.25 + Math.random() * 100 - 50,
      change: Math.random() * 50 - 25,
      changePercent: Math.random() * 2 - 1,
    }
  }

  // TODO: Replace with actual API call
  // Example for Polygon.io:
  // const response = await fetch(
  //   `https://api.polygon.io/v2/aggs/ticker/NQ/prev?apiKey=${apiKey}`
  // )
  // const data = await response.json()

  // Mock data for demonstration
  return {
    price: 20150.25 + Math.random() * 100 - 50,
    change: Math.random() * 50 - 25,
    changePercent: Math.random() * 2 - 1,
  }
}

export async function fetchNQHistory() {
  const apiKey = typeof window !== "undefined" ? localStorage.getItem("nq_api_key") : null

  // Generate mock historical data
  const now = Date.now()
  const data = []

  for (let i = 60; i >= 0; i--) {
    const time = new Date(now - i * 60000)
    data.push({
      time: time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      price: 20150 + Math.sin(i / 10) * 50 + Math.random() * 20,
    })
  }

  return data
}

export async function fetchMarketStats() {
  const apiKey = typeof window !== "undefined" ? localStorage.getItem("nq_api_key") : null

  // Mock data for demonstration
  return {
    volume: "1.2M",
    high: 20250.75,
    low: 20050.25,
    open: 20100.5,
  }
}
