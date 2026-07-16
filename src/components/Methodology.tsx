import { ArrowRight, Braces, Database, Gauge, ShieldCheck } from 'lucide-react'
import type { ForecastArtifact } from '../types'

const steps = [
  { icon: Database, title: 'Official market data', body: 'Half-hourly USEP, demand, solar and constraint signals are ingested from EMC’s public NEMS downloads.' },
  { icon: Braces, title: 'Leakage-safe features', body: 'Calendar plus two-day and seven-day lags, rolling statistics and lagged solar use only information available by the 18:15 SGT issuance cutoff.' },
  { icon: Gauge, title: 'Quantile models', body: 'Histogram gradient boosting estimates P10, P50 and P90 for demand and USEP, with a seasonal-naive fallback.' },
  { icon: ShieldCheck, title: 'Rolling validation', body: 'Models are evaluated through time, against the same forecast horizon shown in the product—not a random holdout.' },
]

export function Methodology({ artifact }: { artifact: ForecastArtifact }) {
  return <section className="methodology" aria-labelledby="method-title">
    <div className="method-intro"><h2 id="method-title">Built for decisions, evaluated through time</h2><p>The pipeline favours temporal integrity, observable failure modes and honest baselines over model theatre.</p></div>
    <div className="method-flow">{steps.map(({ icon: Icon, title, body }, index) => <article key={title}><Icon /><h3>{title}</h3><p>{body}</p>{index < steps.length - 1 && <ArrowRight className="flow-arrow" aria-hidden="true" />}</article>)}</div>
    <div className="method-bottom"><div><h3>Known limitations</h3><ul>{artifact.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div><div><h3>Sources</h3>{artifact.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} <ArrowRight size={14} /></a>)}</div></div>
  </section>
}
