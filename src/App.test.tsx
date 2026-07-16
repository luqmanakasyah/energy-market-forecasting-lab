import { fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { vi } from 'vitest'
import App from './App'

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
Object.defineProperty(window.HTMLElement.prototype, 'scrollIntoView', { value: vi.fn(), writable: true })

describe('GridSight dashboard', () => {
  it('renders forecast decisions and model evidence', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /illustrative market outlook/i })).toBeInTheDocument()
    expect(await screen.findByText(/baseline vs model performance/i)).toBeInTheDocument()
    expect(await screen.findByText(/demo fallback active/i)).toBeInTheDocument()
  })

  it('updates commercial exposure when the portfolio changes', async () => {
    render(<App />)
    await screen.findByText(/demo fallback active/i)
    const slider = screen.getByRole('slider', { name: /hypothetical portfolio/i })
    fireEvent.change(slider, { target: { value: '120' } })
    expect(screen.getByText(/120 MW/i)).toBeInTheDocument()
  })

  it('has no automated accessibility violations', async () => {
    render(<App />)
    await screen.findByText(/demo fallback active/i)
    // JSDOM has no canvas implementation; WCAG contrast is enforced in the Chromium e2e suite.
    const results = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
    expect(results.violations).toEqual([])
  })
})
