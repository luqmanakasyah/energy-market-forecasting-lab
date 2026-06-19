# Product Brief

## Product thesis

Energy Market Forecasting Lab is a public decision-support demonstration for Singapore's wholesale electricity market. It produces day-ahead half-hourly system-demand and USEP forecasts, prediction intervals, price-spike risk, rolling backtest evidence, and a transparent commercial-impact simulation.

The product should feel like an analyst's operating console, not a data-science school project.

## Primary audience

- Flo Energy forecasting, pricing, portfolio, trading, product, and engineering leaders.
- Energy-market employers assessing quantitative ownership and commercial communication.
- Technical reviewers inspecting Python, SQL, testing, version control, and deployment quality.

## Core reviewer questions

1. Does Luqman understand the market and forecast horizons?
2. Can he distinguish a useful model from a superficially impressive one?
3. Can he prevent leakage and evaluate models through time?
4. Can he put forecasts into a reliable operating workflow?
5. Can he explain uncertainty and commercial consequences to non-modellers?

## User experience

### Page 1 — Operations overview

- “As of” timestamp and data freshness.
- Tomorrow's 48 half-hour demand predictions with 50% and 90% intervals.
- Tomorrow's USEP predictions with 50% and 90% intervals.
- Spike-probability markers and top three watch periods.
- Plain-English operating note: what changed, likely drivers, and uncertainty.
- Prominent disclaimer that the output is a public-data demonstration, not trading advice.

### Page 2 — Model performance

- Seasonal-naive versus selected-model comparison.
- Rolling MAE, RMSE, WAPE, bias, pinball loss, and interval coverage.
- Error by horizon, hour of day, weekday/weekend, and price regime.
- Worst forecast days with a short post-mortem.
- Model version, training window, features, and last successful run.

### Page 3 — Commercial impact

- Adjustable hypothetical portfolio load.
- Adjustable imbalance-cost and gross-margin assumptions.
- Estimated error cost for baseline and candidate demand forecasts.
- Price-risk sensitivity and P&L-at-risk scenario, explicitly labelled illustrative.
- Translation from model improvement into operational value without fake precision.

### Page 4 — Methodology and reliability

- Market primer: Singapore's half-hourly wholesale market and USEP.
- Architecture and data lineage.
- Leakage controls, fallback behaviour, monitoring, and known limitations.
- Links to source data, repository, model card, and latest run report.

## Scope

### MVP

- Singapore only.
- Historical half-hourly system demand and USEP.
- Weather and calendar features.
- One honest baseline and one strong tabular ML candidate for each target.
- Rolling backtest and immutable forecast artifacts.
- Firebase Hosting deployment with preview channels.
- Reproducible Python pipeline and SQL feature layer.

### Expansion after MVP

- Probabilistic forecasts and explicit spike classifier.
- Forecast reconciliation or customer-portfolio simulation.
- Australian NEM case study using one region, preferably New South Wales.
- Customer-portfolio forecast hierarchy using synthetic or user-supplied data.
- Firestore-backed reviewer annotations if a private review workflow becomes valuable.

### Deliberate non-goals

- Claiming a tradable alpha strategy.
- Scraping data in breach of source terms.
- Storing raw high-frequency history in Firestore.
- Training large deep-learning models merely for spectacle.
- Presenting synthetic portfolio economics as Flo Energy economics.
- Adding generative AI unless it materially improves explanation and remains grounded in measured outputs.

## Public positioning

Suggested tagline:

> Day-ahead electricity demand and spot-price forecasting, evaluated through time and translated into commercial risk.

Suggested repository note:

> Built independently from public market and weather data. This project is not affiliated with Flo Energy and contains no proprietary employer, customer, portfolio, trading, or P&L information.
