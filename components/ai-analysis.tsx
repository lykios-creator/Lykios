"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, RefreshCw } from "lucide-react"
import { generateText } from "ai"

export function AIAnalysis() {
  const [analysis, setAnalysis] = useState<string>("")
  const [loading, setLoading] = useState(false)

  const generateAnalysis = async () => {
    setLoading(true)
    try {
      const { text } = await generateText({
        model: "openai/gpt-4o-mini",
        prompt: `You are a professional NQ futures trading analyst. Provide a brief market analysis (2-3 sentences) based on current market conditions. Include insights about trend, momentum, and potential trading opportunities. Keep it concise and actionable.`,
      })
      setAnalysis(text)
    } catch (error) {
      console.error("[v0] Error generating analysis:", error)
      setAnalysis("Unable to generate analysis. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">AI Analysis</h3>
          </div>
          <Button variant="outline" size="sm" onClick={generateAnalysis} disabled={loading}>
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>

        {analysis ? (
          <div className="rounded-lg bg-secondary p-4">
            <p className="text-sm leading-relaxed text-foreground">{analysis}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 text-center">
            <Sparkles className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="mb-4 text-sm text-muted-foreground">Generate AI-powered market analysis</p>
            <Button onClick={generateAnalysis} disabled={loading}>
              {loading ? "Generating..." : "Generate Analysis"}
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
