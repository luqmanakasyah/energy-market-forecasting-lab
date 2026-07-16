# GridSight design system

Reference: `docs/design/dashboard-concept.png`

## Visual thesis

A calm energy-operations console: true white canvas, graphite editorial typography, cyan demand, amber price risk, hairline rules, open rails and disciplined numerical labels. Charts are working surfaces, not decoration.

## Tokens

- Canvas: `#ffffff`
- Ink: `#111c25`
- Muted text: `#647380`
- Rule: `#dbe3e8`
- Soft surface: `#f5f8fa`
- Demand: `#00a6d6`
- Demand dark: `#0087ad`
- Price: `#f36b16`
- Healthy: `#16833d`
- Radius: 5–8 px for controls only; content primarily uses open layout.
- Type: system-native UI sans for interface and narrative; system-native monospace for metrics and identifiers. This avoids a render-blocking third-party font request.

## Component families

- Quiet sticky top navigation with one active underline.
- Market/date/source/status control strip.
- Dual-axis forecast canvas with P10–P90 bands.
- Open watch rail with circular functional icons.
- Baseline-comparison rows with metric, sparkline and improvement.
- What-if sliders and a bordered exposure output.
- Open provenance grid and methodology flow.

## Responsive behaviour

At tablet width, analysis panels stack and watch items become rows. At mobile width, navigation collapses, controls become one column, metric rows become two-column evidence blocks, and methodology becomes a vertical sequence. No critical data depends on hover.
