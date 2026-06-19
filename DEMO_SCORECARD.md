# Employer Demo and Quality Scorecard

## Two-minute walkthrough

### 0:00–0:20 — Frame the business problem

“An electricity retailer must predict demand and spot-price exposure before the operating day. The value is not simply lower model error; it is better pricing, procurement, portfolio decisions, and earlier communication of P&L risk.”

Show the live URL, source cutoff, and tomorrow's forecast.

### 0:20–0:50 — Demand forecast

Show the 48-interval demand curve, uncertainty bands, peak interval, and weather/calendar drivers. Compare with the seasonal baseline and state the rolling out-of-sample improvement.

### 0:50–1:20 — Price and spike risk

Show the price forecast without hiding volatility. Highlight spike probability, interval uncertainty, and the difference between point accuracy and tail-risk usefulness.

### 1:20–1:45 — Commercial translation

Adjust a hypothetical portfolio size and imbalance-cost assumption. Show how forecast improvements change the estimated exposure, with assumptions and uncertainty clearly visible.

### 1:45–2:00 — Operating maturity

Show the latest run status, data lineage, rolling backtest, fallback model, GitHub Actions history, tests, and architecture. Close with what would change when using a retailer's customer-level and portfolio data.

## Questions the demo must answer

- What was known when the forecast was made?
- What baseline did the model beat?
- How stable is the improvement across time and regimes?
- Are prediction intervals calibrated?
- What happens when data is late or missing?
- How does an error affect a commercial decision?
- What is public evidence and what would require proprietary portfolio data?

## Portfolio quality scorecard

| Area | Pass condition |
|---|---|
| Market understanding | Correct half-hourly Singapore market framing and USEP terminology |
| Temporal integrity | Fixed issuance cutoff and no future-data leakage |
| Baseline honesty | Seasonal baseline is prominent and reproducible |
| Model quality | Rolling improvement with uncertainty and slice analysis |
| Price-tail treatment | Spikes retained, measured, and communicated |
| Commercial relevance | Transparent parameterised error-cost/P&L simulation |
| Engineering | Modular Python, SQL layer, tests, typed schemas, CI |
| Reliability | Immutable artifacts, stale state, fallback, rollback |
| Firebase | Preview deployment, fast Hosting, explicit plan limits |
| UX | Responsive, accessible, decision-first, no chart clutter |
| Communication | Two-minute story, model card, limitations, source provenance |
| Integrity | No Flo affiliation, proprietary-data claim, or trading-advice claim |

Release only when every row passes.

## Likely interview discussion

Be ready to explain:

- why gradient boosting was chosen over an LSTM;
- how rolling-origin validation changes feature engineering;
- why weather forecasts, not realised weather, belong in historical backtests;
- how demand forecast error translates into settlement or hedge exposure;
- how price spikes affect loss functions and model selection;
- which parts would change with customer-level meter and contract data;
- why Firestore is metadata storage rather than the analytical warehouse;
- how the system fails safely.

## Final public assets

- Live Firebase URL.
- Public GitHub repository.
- Two-minute demo video.
- Architecture diagram.
- One-page executive model/performance report.
- Reproducible latest release.
- Model cards and data-source register.
- A pinned GitHub issue titled “What I would build next with portfolio data.”
