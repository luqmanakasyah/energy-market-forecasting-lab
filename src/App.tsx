import { CalendarDays, ChevronLeft, ChevronRight, Circle, Info } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { CommercialPanel } from './components/CommercialPanel'
import { Header } from './components/Header'
import { Methodology } from './components/Methodology'
import { PerformancePanel } from './components/PerformancePanel'
import { ProvenanceTable } from './components/ProvenanceTable'
import { WatchRail } from './components/WatchRail'
import { useForecast } from './hooks/useForecast'
import { formatDate, formatNumber, formatTimestamp } from './lib/format'

const ForecastChart = lazy(() => import('./components/ForecastChart').then((module) => ({ default: module.ForecastChart })))

function App() {
  const { artifact, loading } = useForecast()
  const [active, setActive] = useState('overview')
  const peak = useMemo(() => artifact.intervals.reduce((max, row) => row.demandP50 > max.demandP50 ? row : max, artifact.intervals[0]), [artifact])
  const expectedPrice = useMemo(() => artifact.intervals.reduce((sum, row) => sum + row.priceP50, 0) / artifact.intervals.length, [artifact])
  const risk = useMemo(() => artifact.intervals.filter((row) => row.spikeProbability >= .45), [artifact])
  const riskWindow = risk.length ? `${risk[0].time}–${risk[risk.length - 1].time}` : 'No elevated window'

  const navigate = (id: string) => {
    setActive(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return <>
    <Header active={active} onNavigate={navigate} />
    <main>
      <section className="control-strip" aria-label="Forecast controls">
        <label><span>Market</span><select aria-label="Market"><option>🇸🇬 Singapore NEMS</option></select></label>
        <label><span>Forecast date</span><div className="date-control"><button aria-label="Previous date" disabled><ChevronLeft /></button><output><CalendarDays />{formatDate(artifact.forecastDate)}</output><button aria-label="Next date" disabled><ChevronRight /></button></div></label>
        <div className="source-cutoff"><span>Source cutoff <Info size={13} /></span><strong>{formatTimestamp(artifact.dataCutoff)}</strong></div>
        <div className="status"><span>Status</span><strong className={artifact.freshness}><Circle size={11} fill="currentColor" />{artifact.freshness}</strong><small>{loading ? 'Loading published run…' : artifact.dataMode === 'official-public-data' ? 'Official public data' : 'Demo fallback active'}</small></div>
      </section>

      <section className="overview" id="overview">
        <div className="hero-heading"><h1>Tomorrow's market outlook</h1><p>Demand peak <b className="cyan">{formatNumber(peak.demandP50)} MW at {peak.time}</b><i /> Expected USEP <b className="orange">S${formatNumber(expectedPrice)}/MWh</b><i /> Elevated risk <b className="orange">{riskWindow}</b></p></div>
        <Suspense fallback={<div className="chart-loading" aria-label="Loading forecast chart" />}><ForecastChart intervals={artifact.intervals} /></Suspense>
        <WatchRail notes={artifact.notes} />
      </section>

      <section className="analysis-grid" id="performance">
        <PerformancePanel artifact={artifact} />
        <div id="commercial"><CommercialPanel artifact={artifact} /></div>
      </section>
      <ProvenanceTable artifact={artifact} />
      <div id="methodology"><Methodology artifact={artifact} /></div>
    </main>
    <footer><span>GridSight · built independently from public market data</span><span>All times in Singapore Time (SGT) · research software, not trading advice</span></footer>
  </>
}

export default App
