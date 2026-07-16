import { ArrowDownRight, CheckCircle2 } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer } from 'recharts'
import type { ForecastArtifact } from '../types'
import { formatNumber } from '../lib/format'

export function PerformancePanel({ artifact }: { artifact: ForecastArtifact }) {
  return <section className="performance-panel" aria-labelledby="performance-title">
    <div className="section-heading"><div><h2 id="performance-title">Baseline vs model performance</h2><p>Out-of-sample rolling backtest · last 30 operating days</p></div><span className="verified"><CheckCircle2 size={15} /> Temporal split</span></div>
    <div className="metric-table" role="table" aria-label="Model versus seasonal baseline metrics">
      <div className="metric-row header" role="row"><span role="columnheader">Metric</span><span role="columnheader">Model</span><span role="columnheader">Seasonal baseline</span><span role="columnheader">Improvement</span></div>
      {artifact.metrics.map((metric, index) => {
        const key = index === 0 ? 'demandModel' : 'priceModel'
        const baselineKey = index === 0 ? 'demandBaseline' : 'priceBaseline'
        return <div className="metric-row" role="row" key={metric.label}>
          <strong role="rowheader">{metric.label}</strong>
          <div role="cell"><b className={index === 0 ? 'cyan' : 'orange'}>{metric.unit === '%' ? '' : metric.unit === 'S$/MWh' ? 'S$' : ''}{formatNumber(metric.model, 1)}{metric.unit === '%' ? '%' : '/MWh'}</b><Sparkline data={artifact.backtest} dataKey={key} color={index === 0 ? '#007fa3' : '#b84a00'} /></div>
          <div role="cell"><b>{metric.unit === '%' ? '' : 'S$'}{formatNumber(metric.baseline, 1)}{metric.unit === '%' ? '%' : '/MWh'}</b><Sparkline data={artifact.backtest} dataKey={baselineKey} color="#74818c" /></div>
          <span role="cell" className="improvement"><ArrowDownRight size={16} />{formatNumber(metric.improvementPct, 1)}% lower error</span>
        </div>
      })}
    </div>
  </section>
}

function Sparkline({ data, dataKey, color }: { data: ForecastArtifact['backtest']; dataKey: string; color: string }) {
  return <span className="sparkline"><ResponsiveContainer width="100%" height={34}><LineChart data={data}><Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></span>
}
