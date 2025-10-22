import { generateText } from "ai"

export async function POST(req: Request) {
  try {
    const { symbol, timeframe } = await req.json()

    // Generate AI analysis using Vercel AI SDK
    const { text } = await generateText({
      model: "openai/gpt-4o-mini",
      prompt: `You are a professional futures market analyst. Analyze the current NQ (NASDAQ-100) futures market conditions and provide a concise technical analysis in 2-3 sentences. Focus on:
      - Current price action and trend
      - Key support/resistance levels
      - Volume and momentum indicators
      - Short-term outlook
      
      Keep the analysis professional, actionable, and under 100 words.`,
    })

    return Response.json({ analysis: text })
  } catch (error) {
    console.error("[v0] API error:", error)
    return Response.json({ error: "Failed to generate analysis" }, { status: 500 })
  }
}
