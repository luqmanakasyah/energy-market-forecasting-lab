import type { ForecastArtifact } from '../types'

const intervals = Array.from({ length: 48 }, (_, index) => {
  const period = index + 1
  const hour = index / 2
  const demand = 5350 + 1550 * Math.sin(((hour - 7) / 24) * Math.PI * 2) + 780 * Math.exp(-((hour - 15.5) ** 2) / 14)
  const eveningSpike = Math.exp(-((hour - 19) ** 2) / 2.8)
  const price = 103 + 0.018 * Math.max(demand - 4800, 0) + 96 * eveningSpike
  const time = `${String(Math.floor(hour)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`
  return {
    period,
    time,
    demandP10: Math.round(demand - 180), demandP50: Math.round(demand), demandP90: Math.round(demand + 190),
    priceP10: Math.round(Math.max(0, price - 24)), priceP50: Math.round(price), priceP90: Math.round(price + 34 + 25 * eveningSpike),
    spikeProbability: Math.min(0.82, 0.04 + 0.68 * eveningSpike),
  }
})

export const fallbackArtifact: ForecastArtifact = {
  schemaVersion: '1.0', runId: 'demo-fallback', generatedAt: '2026-06-18T10:00:00Z', dataCutoff: '2026-06-18T10:00:00Z',
  forecastDate: '2026-06-19', market: 'Singapore NEMS', freshness: 'degraded', dataMode: 'demo-fallback',
  modelVersions: { demand: 'hgb-quantile-v1', price: 'hgb-quantile-v1', spike: 'hgb-classifier-v1' }, featuresVersion: 'calendar-lags-v1', intervals,
  metrics: [
    { label: 'Demand WAPE', unit: '%', model: 2.8, baseline: 4.1, improvementPct: 31.7 },
    { label: 'Price MAE', unit: 'S$/MWh', model: 31, baseline: 44, improvementPct: 29.5 },
  ],
  backtest: Array.from({ length: 30 }, (_, i) => ({ date: `2026-05-${String(i + 1).padStart(2, '0')}`, demandModel: 2.5 + (i % 7) * .12, demandBaseline: 3.7 + (i % 6) * .18, priceModel: 25 + (i % 8) * 2, priceBaseline: 37 + (i % 7) * 3 })),
  notes: [
    { title: 'Peak demand in the afternoon', detail: 'Model expects the daily peak near 15:30, above the same-period seasonal reference.', tone: 'demand' },
    { title: 'Evening price-risk window', detail: 'Spike probability rises between 18:30 and 20:00 as demand ramps against lower solar output.', tone: 'price' },
    { title: 'Overnight demand trough', detail: 'The lowest system demand is expected between 03:00 and 04:30.', tone: 'neutral' },
  ],
  sources: [
    { label: 'EMC NEMS market data', url: 'https://www.nems.emcsg.com/nems-prices' },
    { label: 'EMA electricity market overview', url: 'https://www.ema.gov.sg/our-energy-story/energy-market-landscape/electricity' },
  ],
  limitations: ['Fallback values are deterministic demo data used only when the generated official-data artifact is unavailable.', 'Public system demand is not customer-portfolio demand.', 'This project is research software, not trading advice.'],
}
