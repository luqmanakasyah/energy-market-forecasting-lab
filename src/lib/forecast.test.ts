import { describe, expect, it } from 'vitest'
import { fallbackArtifact } from '../data/fallback'
import {
  effectiveFreshness,
  newestArtifact,
  outlookHeading,
  parseForecastArtifact,
  riskWindow,
  singaporeDate,
} from './forecast'

describe('forecast presentation safeguards', () => {
  it('derives Singapore dates and refuses to present an expired official forecast as fresh', () => {
    const now = new Date('2026-07-16T00:30:00Z')
    expect(singaporeDate(now)).toBe('2026-07-16')

    const official = {
      ...fallbackArtifact,
      dataMode: 'official-public-data' as const,
      freshness: 'fresh' as const,
      forecastDate: '2026-07-15',
    }
    expect(effectiveFreshness(official, now)).toBe('stale')
    expect(effectiveFreshness({ ...official, forecastDate: '2026-07-17' }, now)).toBe('fresh')
    expect(effectiveFreshness(fallbackArtifact, now)).toBe('degraded')
  })

  it('uses date-correct headings and keeps the newest validated source', () => {
    const now = new Date('2026-07-16T00:30:00Z')
    const official = {
      ...fallbackArtifact,
      dataMode: 'official-public-data' as const,
      freshness: 'fresh' as const,
      forecastDate: '2026-07-16',
      generatedAt: '2026-07-15T10:00:00Z',
    }

    expect(outlookHeading(official, now)).toBe("Today's market outlook")
    expect(outlookHeading({ ...official, forecastDate: '2026-07-17' }, now)).toBe("Tomorrow's market outlook")
    expect(outlookHeading({ ...official, forecastDate: '2026-07-18' }, now)).toBe('Forward market outlook')
    expect(outlookHeading({ ...official, forecastDate: '2026-07-15' }, now)).toBe('Latest reproducible market outlook')
    expect(outlookHeading(fallbackArtifact, now)).toBe('Illustrative market outlook')

    const newer = { ...official, generatedAt: '2026-07-16T02:00:00Z' }
    const older = { ...official, generatedAt: '2026-07-16T01:00:00Z' }
    expect(newestArtifact(newer, older)).toBe(newer)
    expect(newestArtifact(older, newer)).toBe(newer)
  })

  it('formats zero, single and multi-interval risk windows without duplicate times', () => {
    const none = fallbackArtifact.intervals.map((row) => ({ ...row, spikeProbability: 0.1 }))
    const single = none.map((row, index) => ({
      ...row,
      spikeProbability: index === 10 ? 0.5 : 0.1,
    }))
    const multiple = none.map((row, index) => ({
      ...row,
      spikeProbability: index >= 10 && index <= 12 ? 0.5 : 0.1,
    }))
    const scattered = none.map((row, index) => ({
      ...row,
      spikeProbability: index === 10 || index === 12 ? 0.5 : 0.1,
    }))

    expect(riskWindow(none)).toBe('No elevated window')
    expect(riskWindow(single)).toBe(`${single[10].time} SGT`)
    expect(riskWindow(multiple)).toBe(`${multiple[10].time}–${multiple[12].time} SGT`)
    expect(riskWindow(scattered)).toBe(
      `2 elevated intervals between ${scattered[10].time} and ${scattered[12].time} SGT`,
    )
  })

  it('rejects malformed remote artifacts before they can reach dashboard calculations', () => {
    expect(parseForecastArtifact(fallbackArtifact)).toEqual(fallbackArtifact)
    expect(() => parseForecastArtifact({ ...fallbackArtifact, intervals: [] })).toThrow(
      /failed runtime validation/i,
    )
    const crossed = structuredClone(fallbackArtifact)
    crossed.intervals[0].demandP10 = crossed.intervals[0].demandP90 + 1
    expect(() => parseForecastArtifact(crossed)).toThrow(/failed runtime validation/i)

    const duplicatePeriod = structuredClone(fallbackArtifact)
    duplicatePeriod.intervals[1].period = duplicatePeriod.intervals[0].period
    expect(() => parseForecastArtifact(duplicatePeriod)).toThrow(/failed runtime validation/i)

    const missingMetric = structuredClone(fallbackArtifact)
    missingMetric.metrics = missingMetric.metrics.slice(0, 1)
    expect(() => parseForecastArtifact(missingMetric)).toThrow(/failed runtime validation/i)

    expect(() => parseForecastArtifact({ ...fallbackArtifact, forecastDate: '2026-02-30' })).toThrow(
      /failed runtime validation/i,
    )
    expect(() => parseForecastArtifact({
      ...fallbackArtifact,
      generatedAt: '2026-02-30T10:00:00Z',
    })).toThrow(/failed runtime validation/i)
    expect(() => parseForecastArtifact({
      ...fallbackArtifact,
      generatedAt: '2026-02-28T24:00:00Z',
    })).toThrow(/failed runtime validation/i)
    expect(() => parseForecastArtifact({
      ...fallbackArtifact,
      dataCutoff: '2026-02-28T10:00:00+25:00',
    })).toThrow(/failed runtime validation/i)
  })
})
