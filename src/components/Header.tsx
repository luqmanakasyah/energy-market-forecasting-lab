import { Code2, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Brand } from './Brand'

const links = [
  ['overview', 'Overview'], ['performance', 'Performance'], ['commercial', 'Commercial impact'], ['methodology', 'Methodology'],
]

export function Header({ active, onNavigate }: { active: string; onNavigate: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const go = (id: string) => { onNavigate(id); setOpen(false) }
  return <header className="site-header">
    <div className="header-inner">
      <Brand />
      <button className="menu-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      <nav className={open ? 'open' : ''} aria-label="Primary navigation">
        {links.map(([id, label]) => <button key={id} className={active === id ? 'active' : ''} onClick={() => go(id)}>{label}</button>)}
        <a href="https://github.com/luqmanakasyah/energy-market-forecasting-lab" target="_blank" rel="noreferrer"><Code2 size={17} /> GitHub</a>
      </nav>
    </div>
  </header>
}
