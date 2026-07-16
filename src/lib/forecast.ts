import type { ForecastArtifact, ForecastInterval } from '../types'

const SGT_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Singapore',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function singaporeDate(now = new Date()): string {
  return SGT_DATE.format(now)
}

export function effectiveFreshness(
  artifact: ForecastArtifact,
  now = new Date(),
): ForecastArtifact['freshness'] {
  if (artifact.dataMode === 'demo-fallback') return 'degraded'
  if (artifact.forecastDate < singaporeDate(now)) return 'stale'
  return artifact.freshness
}

function addCalendarDays(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function outlookHeading(artifact: ForecastArtifact, now = new Date()): string {
  const freshness = effectiveFreshness(artifact, now)
  if (freshness === 'degraded') return 'Illustrative market outlook'
  if (freshness === 'stale') return 'Latest reproducible market outlook'
  const today = singaporeDate(now)
  if (artifact.forecastDate === today) return "Today's market outlook"
  if (artifact.forecastDate === addCalendarDays(today, 1)) return "Tomorrow's market outlook"
  return 'Forward market outlook'
}

export function newestArtifact(first: ForecastArtifact, second: ForecastArtifact): ForecastArtifact {
  return Date.parse(second.generatedAt) > Date.parse(first.generatedAt) ? second : first
}

export function riskWindow(intervals: ForecastInterval[]): string {
  const elevated = intervals.filter((row) => row.spikeProbability >= 0.45)
  if (elevated.length === 0) return 'No elevated window'
  if (elevated.length === 1) return `${elevated[0].time} SGT`
  const contiguous = elevated.every((row, index) => index === 0 || row.period === elevated[index - 1].period + 1)
  if (!contiguous) {
    return `${elevated.length} elevated intervals between ${elevated[0].time} and ${elevated[elevated.length - 1].time} SGT`
  }
  return `${elevated[0].time}–${elevated[elevated.length - 1].time} SGT`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function isIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value)
  return match !== null && isCalendarDate(match[1]) && !Number.isNaN(Date.parse(value))
}

function isInterval(value: unknown): value is ForecastInterval {
  if (!isRecord(value)) return false
  const values = [
    value.demandP10,
    value.demandP50,
    value.demandP90,
    value.priceP10,
    value.priceP50,
    value.priceP90,
    value.spikeProbability,
  ]
  return Number.isInteger(value.period)
    && typeof value.time === 'string'
    && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)
    && values.every(isFiniteNumber)
    && (value.period as number) >= 1
    && (value.period as number) <= 48
    && (value.demandP10 as number) <= (value.demandP50 as number)
    && (value.demandP50 as number) <= (value.demandP90 as number)
    && (value.priceP10 as number) <= (value.priceP50 as number)
    && (value.priceP50 as number) <= (value.priceP90 as number)
    && (value.spikeProbability as number) >= 0
    && (value.spikeProbability as number) <= 1
}

function isMetric(value: unknown): boolean {
  return isRecord(value)
    && typeof value.label === 'string'
    && typeof value.unit === 'string'
    && isFiniteNumber(value.model)
    && isFiniteNumber(value.baseline)
    && isFiniteNumber(value.improvementPct)
}

function isBacktestPoint(value: unknown): boolean {
  return isRecord(value)
    && isCalendarDate(value.date)
    && ['demandModel', 'demandBaseline', 'priceModel', 'priceBaseline']
      .every((key) => isFiniteNumber(value[key]))
}

function isNote(value: unknown): boolean {
  return isRecord(value)
    && typeof value.title === 'string'
    && typeof value.detail === 'string'
    && ['demand', 'price', 'neutral'].includes(String(value.tone))
}

function isSource(value: unknown): boolean {
  if (!isRecord(value) || typeof value.label !== 'string' || typeof value.url !== 'string') {
    return false
  }
  try {
    return ['http:', 'https:'].includes(new URL(value.url).protocol)
  } catch {
    return false
  }
}

export function parseForecastArtifact(value: unknown): ForecastArtifact {
  const intervals = isRecord(value) && Array.isArray(value.intervals) ? value.intervals : []
  const metrics = isRecord(value) && Array.isArray(value.metrics) ? value.metrics : []
  const periods = new Set(intervals.map((row) => isRecord(row) ? row.period : undefined))
  const times = new Set(intervals.map((row) => isRecord(row) ? row.time : undefined))

  if (!isRecord(value)
    || value.schemaVersion !== '1.0'
    || typeof value.runId !== 'string'
    || !isIsoTimestamp(value.generatedAt)
    || !isIsoTimestamp(value.dataCutoff)
    || !isCalendarDate(value.forecastDate)
    || value.market !== 'Singapore NEMS'
    || !['fresh', 'stale', 'degraded'].includes(String(value.freshness))
    || !['official-public-data', 'demo-fallback'].includes(String(value.dataMode))
    || intervals.length !== 48 || periods.size !== 48 || times.size !== 48
    || !intervals.every(isInterval)
    || metrics.length !== 2 || !metrics.every(isMetric)
    || !isRecord(metrics[0]) || metrics[0].label !== 'Demand WAPE' || metrics[0].unit !== '%'
    || !isRecord(metrics[1]) || metrics[1].label !== 'Price MAE' || metrics[1].unit !== 'S$/MWh'
    || !Array.isArray(value.backtest) || value.backtest.length === 0
    || !value.backtest.every(isBacktestPoint)
    || !Array.isArray(value.notes) || value.notes.length === 0 || !value.notes.every(isNote)
    || !Array.isArray(value.sources) || value.sources.length === 0 || !value.sources.every(isSource)
    || !Array.isArray(value.limitations)
    || !value.limitations.every((item) => typeof item === 'string')
    || !isRecord(value.modelVersions)
    || typeof value.modelVersions.demand !== 'string'
    || typeof value.modelVersions.price !== 'string'
    || typeof value.modelVersions.spike !== 'string'
    || typeof value.featuresVersion !== 'string') {
    throw new Error('Forecast artifact failed runtime validation')
  }
  return value as ForecastArtifact
}
