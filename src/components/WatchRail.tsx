import { Droplets, TrendingUp, TriangleAlert } from 'lucide-react'
import type { ForecastArtifact } from '../types'

const icons = { demand: TrendingUp, price: TriangleAlert, neutral: Droplets }

export function WatchRail({ notes }: { notes: ForecastArtifact['notes'] }) {
  return <section className="watch-rail" aria-labelledby="watch-title">
    <h2 id="watch-title">What we're watching</h2>
    <div className="watch-items">
      {notes.map((note) => { const Icon = icons[note.tone]; return <article key={note.title} className={`watch-item ${note.tone}`}><span className="watch-icon"><Icon size={20} /></span><div><h3>{note.title}</h3><p>{note.detail}</p></div></article> })}
    </div>
  </section>
}
