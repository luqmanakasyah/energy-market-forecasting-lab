# Design fidelity ledger

Reference: `docs/design/dashboard-concept.png`
Verified render: `/tmp/gridsight-desktop.png` during final QA (temporary, not committed)

| Comparison point | Reference evidence | Render evidence | Resolution |
|---|---|---|---|
| Information hierarchy | Quiet header and control strip lead into one dominant forecast canvas | Same header/control/chart sequence and first-viewport emphasis | Matched |
| Colour system | True white canvas, graphite text, cyan demand, amber price | Exact semantic palette preserved without dark mode, glow, or decorative gradients | Matched |
| Container model | Open rails, hairline rules, minimal cards | Watch rail, metric rows, provenance grid and methodology remain open; only exposure output is bordered | Matched |
| Typography | Editorial sans with monospaced metrics | System-native UI sans with system-native monospace metrics/identifiers; no third-party font request | Matched with more deterministic rendering |
| Chart treatment | Dual-axis lines, translucent uncertainty bands and risk cursor | Responsive dual-axis Recharts canvas with P10–P90 bands and elevated-risk reference lines | Matched with real model values |
| Evidence section | Model-versus-baseline rows and small trend lines | Rolling-origin metrics, daily sparklines and improvement percentages | Improved from concept through real evidence |
| Commercial controls | Portfolio and imbalance-cost controls with one outcome | Accessible range controls and deterministic scenario calculation | Matched |
| Provenance | Run table with source cutoff, versions and status | Compact provenance grid showing run ID, cutoff, model versions and freshness | Intentional simplification for one live run |
| Responsive continuation | Desktop density should collapse without losing the workflow | Mobile navigation, stacked controls, responsive chart, evidence rows and scenario controls verified at 390×844 | Matched after legend/tick-spacing correction |

The implementation intentionally uses live public-data outputs rather than the concept's sample numbers. No visual or content area was added merely as decoration.
