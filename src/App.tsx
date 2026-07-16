import { CalendarDays, ChevronLeft, ChevronRight, Circle, Info } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { CommercialPanel } from './components/CommercialPanel'
import { Header } from './components/Header'
import { Methodology } from './components/Methodology'
import { PerformancePanel } from './components/PerformancePanel'
import { ProvenanceTable } from './components/ProvenanceTable'
import { WatchRail } from './components/WatchRail'
import { useForecast } from './hooks/useForecast'
import { effectiveFreshness, outlookHeading, riskWindow } from './lib/forecast'
import { formatDate, formatNumber, formatTimestamp } from './lib/format'

const ForecastChart = lazy(() => import('./components/ForecastChart').then((module) => ({ default: module.ForecastChart })))

function App() {
  const { artifact, loading } = useForecast()
  const [active, setActive] = useState('overview')
  const peak = useMemo(() => artifact.intervals.reduce((max, row) => row.demandP50 > max.demandP50 ? row : max, artifact.intervals[0]), [artifact])
  const expectedPrice = useMemo(() => artifact.intervals.reduce((sum, row) => sum + row.priceP50, 0) / artifact.intervals.length, [artifact])
  const freshness = effectiveFreshness(artifact)
  const riskLabel = useMemo(() => riskWindow(artifact.intervals), [artifact.intervals])
  const watchNotes = useMemo(() => artifact.notes.map((note) => {
    if (note.title !== 'Elevated price-risk window') return note
    const detail = riskLabel === 'No elevated window'
      ? 'No interval exceeds the elevated-risk threshold; uncertainty bands still matter more than a point estimate.'
      : `The model flags ${riskLabel}; uncertainty bands matter more than the point estimate in this regime.`
    return { ...note, detail }
  }), [artifact.notes, riskLabel])
  const outlookTitle = outlookHeading(artifact)
  const statusDetail = loading
    ? 'Loading published run…'
    : freshness === 'stale'
      ? 'Published run is out of date'
      : artifact.dataMode === 'official-public-data'
        ? 'Official public data'
        : 'Demo fallback active'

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
        <div className="status"><span>Status</span><strong className={freshness}><Circle size={11} fill="currentColor" />{freshness}</strong><small>{statusDetail}</small></div>
      </section>

      <section className="overview" id="overview">
        <div className="hero-heading"><h1>{outlookTitle}</h1><p>Demand peak <b className="cyan">{formatNumber(peak.demandP50)} MW at {peak.time}</b><i /> Expected USEP <b className="orange">S${formatNumber(expectedPrice)}/MWh</b><i /> Elevated risk <b className="orange">{riskLabel}</b></p></div>
        <Suspense fallback={<div className="chart-loading" aria-label="Loading forecast chart" />}><ForecastChart intervals={artifact.intervals} /></Suspense>
        <WatchRail notes={watchNotes} />
      </section>

      <section className="analysis-grid" id="performance">
        <PerformancePanel artifact={artifact} />
        <div id="commercial"><CommercialPanel artifact={artifact} /></div>
      </section>
      <ProvenanceTable artifact={artifact} freshness={freshness} />
      <div id="methodology"><Methodology artifact={artifact} /></div>
    </main>
    <footer><span>GridSight · built independently from public market data</span><span>All times in Singapore Time (SGT) · research software, not trading advice</span></footer>
  </>
}

export default App
