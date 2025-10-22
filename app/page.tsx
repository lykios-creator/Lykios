import { PriceDisplay } from "@/components/price-display"
import { PriceChart } from "@/components/price-chart"
import { AIAnalysis } from "@/components/ai-analysis"
import { MarketStats } from "@/components/market-stats"
import { ApiKeyInput } from "@/components/api-key-input"
import { ConnectionStatus } from "@/components/connection-status"

export default function Home() {
  return (
    <main className="min-h-screen bg-background p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="font-mono text-2xl font-bold text-foreground">Lykios</h1>
            <p className="text-sm text-muted-foreground">NQ Futures Real-Time Analysis</p>
          </div>
          <ApiKeyInput />
        </header>

        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm text-foreground">
            <span className="font-semibold">Real-time data powered by InsightSentry.</span> WebSocket connection active
            with live NQ futures data streaming from CME_MINI:NQ1!
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Price & Chart */}
          <div className="space-y-6 lg:col-span-2">
            <PriceDisplay />
            <PriceChart />
          </div>

          {/* Right Column - Stats & AI */}
          <div className="space-y-6">
            <ConnectionStatus />
            <MarketStats />
            <AIAnalysis />
          </div>
        </div>
      </div>
    </main>
  )
}
