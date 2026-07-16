import { CircleCheck, Database, GitCommitHorizontal } from 'lucide-react'
import type { ForecastArtifact } from '../types'
import { formatTimestamp } from '../lib/format'

export function ProvenanceTable({ artifact, freshness }: { artifact: ForecastArtifact; freshness: ForecastArtifact['freshness'] }) {
  return <section className="provenance" aria-labelledby="provenance-title">
    <div className="section-heading"><div><h2 id="provenance-title">Model run provenance</h2><p>Every published forecast carries its source cutoff, model version, and quality state.</p></div></div>
    <div className="provenance-grid">
      <div><GitCommitHorizontal /><span>Run ID</span><strong>{artifact.runId}</strong></div>
      <div><Database /><span>Source cutoff</span><strong>{formatTimestamp(artifact.dataCutoff)}</strong></div>
      <div><CircleCheck /><span>Publication state</span><strong className={freshness}>{freshness}</strong></div>
      <div><span>Models</span><strong>{artifact.modelVersions.demand}<br />{artifact.modelVersions.price}</strong></div>
    </div>
  </section>
}
