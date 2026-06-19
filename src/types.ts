export type ForecastInterval = {
  period: number
  time: string
  demandP10: number
  demandP50: number
  demandP90: number
  priceP10: number
  priceP50: number
  priceP90: number
  spikeProbability: number
}

export type MetricSummary = {
  label: string
  unit: string
  model: number
  baseline: number
  improvementPct: number
}

export type ForecastArtifact = {
  schemaVersion: string
  runId: string
  generatedAt: string
  dataCutoff: string
  forecastDate: string
  market: string
  freshness: 'fresh' | 'stale' | 'degraded'
  dataMode: 'official-public-data' | 'demo-fallback'
  modelVersions: { demand: string; price: string; spike: string }
  featuresVersion: string
  intervals: ForecastInterval[]
  metrics: MetricSummary[]
  backtest: Array<{ date: string; demandModel: number; demandBaseline: number; priceModel: number; priceBaseline: number }>
  notes: Array<{ title: string; detail: string; tone: 'demand' | 'price' | 'neutral' }>
  sources: Array<{ label: string; url: string }>
  limitations: string[]
}
