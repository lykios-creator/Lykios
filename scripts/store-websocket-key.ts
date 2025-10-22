// Script to store the WebSocket API key in localStorage

const WS_KEY_STORAGE = "insightsentry_ws_key"
const WS_KEY_EXPIRY_STORAGE = "insightsentry_ws_key_expiry"

// WebSocket key from InsightSentry
const apiKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1dWlkIjoiZHJldy0xN205eW1WYkQiLCJtYXhfc3Vic2NyaXB0aW9ucyI6MiwibWF4X2Nvbm5lY3Rpb25zIjoxLCJwbGFuX2VuZCI6IjIwMjUtMTEtMDFUMDM6MTM6NDMuMDE1MTQ2IiwibmV3c2ZlZWQiOnRydWUsImlhdCI6MTc2MTEwMjgyMywiZXhwIjoxNzYxOTY2ODIzfQ.RhBhaWvLKJqwduIMMaiKJrk1In7hp7La0qHM8oV0JIU"
const expiration = 1761966823 // Unix timestamp

// Convert Unix timestamp to ISO string
const expiryDate = new Date(expiration * 1000)

console.log("Storing WebSocket API key...")
console.log("Key:", apiKey.substring(0, 20) + "...")
console.log("Expires:", expiryDate.toISOString())

// Store in localStorage
if (typeof window !== "undefined") {
  localStorage.setItem(WS_KEY_STORAGE, apiKey)
  localStorage.setItem(WS_KEY_EXPIRY_STORAGE, expiryDate.toISOString())
  console.log("✓ WebSocket key stored successfully!")
  console.log("The key will be valid until:", expiryDate.toLocaleString())

  // Trigger a page reload to reconnect with the new key
  console.log("Reloading page to reconnect WebSocket...")
  setTimeout(() => {
    window.location.reload()
  }, 1000)
} else {
  console.error("localStorage not available")
}
