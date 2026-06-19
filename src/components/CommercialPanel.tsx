import { useMemo, useState } from 'react'
import type { ForecastArtifact } from '../types'
import { formatNumber } from '../lib/format'

export function CommercialPanel({ artifact }: { artifact: ForecastArtifact }) {
  const [portfolio, setPortfolio] = useState(100)
  const [imbalance, setImbalance] = useState(150)
  const estimate = useMemo(() => {
    const avgWidth = artifact.intervals.reduce((sum, row) => sum + (row.demandP90 - row.demandP10), 0) / artifact.intervals.length
    return avgWidth * .5 * 48 * (portfolio / 7000) * imbalance * .045
  }, [artifact, portfolio, imbalance])
  return <section className="commercial-panel" aria-labelledby="commercial-title">
    <div className="section-heading"><div><h2 id="commercial-title">Commercial exposure</h2><p>Illustrative what-if · not a Flo Energy portfolio</p></div></div>
    <label>Hypothetical portfolio size <output>{formatNumber(portfolio)} MW</output><input aria-label="Hypothetical portfolio size in MW" type="range" min="10" max="1000" step="10" value={portfolio} onChange={(e) => setPortfolio(Number(e.target.value))} /></label>
    <label>Imbalance cost assumption <output>S${formatNumber(imbalance)}/MWh</output><input aria-label="Imbalance cost in Singapore dollars per megawatt-hour" type="range" min="50" max="500" step="10" value={imbalance} onChange={(e) => setImbalance(Number(e.target.value))} /></label>
    <div className="exposure-output"><span>Estimated day-ahead imbalance exposure</span><strong>S${formatNumber(estimate)}</strong><small>Illustrative P50 estimate · sensitivity ±35%</small></div>
  </section>
}
