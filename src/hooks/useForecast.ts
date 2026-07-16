import { useEffect, useState } from 'react'
import { fallbackArtifact } from '../data/fallback'
import { newestArtifact, parseForecastArtifact } from '../lib/forecast'
import type { ForecastArtifact } from '../types'

export function useForecast() {
  const [artifact, setArtifact] = useState<ForecastArtifact>(fallbackArtifact)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      let publishedArtifact: ForecastArtifact | null = null
      const cacheBuster = Date.now()
      try {
        const staticResponse = await fetch(`/artifacts/forecast-latest.json?run=${cacheBuster}`, { cache: 'no-store', signal: controller.signal })
        if (!staticResponse.ok) throw new Error('Static artifact unavailable')
        const staticArtifact: unknown = await staticResponse.json()
        publishedArtifact = parseForecastArtifact(staticArtifact)
        setArtifact(publishedArtifact)
        setLoading(false)
      } catch {
        // The API remains a second independent source of the latest validated run.
      }
      try {
        const apiResponse = await fetch(`/api/forecast?run=${cacheBuster}`, { cache: 'no-store', signal: controller.signal })
        if (!apiResponse.ok) throw new Error('API unavailable')
        const apiArtifact: unknown = await apiResponse.json()
        const validatedApi = parseForecastArtifact(apiArtifact)
        publishedArtifact = publishedArtifact
          ? newestArtifact(publishedArtifact, validatedApi)
          : validatedApi
        setArtifact(publishedArtifact)
      } catch {
        if (!publishedArtifact) setArtifact(fallbackArtifact)
      } finally {
        setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  return { artifact, loading }
}
