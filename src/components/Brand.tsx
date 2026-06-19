export function Brand() {
  return <a className="brand" href="#overview" aria-label="GridSight overview">
    <svg className="brand-mark" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 2 31 9.5v17L18 34 5 26.5v-17L18 2Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M18 2v32M5 9.5l26 17M31 9.5 5 26.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="18" cy="18" r="2.4" fill="currentColor" />
    </svg>
    <span><strong>GridSight</strong><small>Energy Market Forecasting Lab</small></span>
  </a>
}
