# Model card

## Intended use

GridSight produces a public-data demonstration of next-day half-hourly Singapore system demand and USEP forecasts. It is intended for portfolio review, technical discussion, and learning—not automated trading, retail pricing, or operational dispatch.

## Targets and horizon

- Demand: EMC public `DEMAND (MW)` series.
- Price: Uniform Singapore Energy Price in SGD/MWh.
- Horizon: the next complete Singapore trading day, 48 half-hour intervals.
- Outputs: P10, P50, P90 and an elevated-price probability.

## Models

Histogram gradient boosting with quantile loss is used for P10/P50/P90. A histogram gradient-boosting classifier estimates whether an interval exceeds the training sample's 95th-percentile price threshold.

Inputs include trading-period and calendar cycles, one-day/two-day/seven-day demand lags, one-day/seven-day price lags, lagged solar, and rolling statistics shifted to respect issuance time.

## Evaluation

The published dashboard evaluates the final 30 operating days across three rolling origins. At each ten-day origin, models are retrained using up to the preceding 730 days; no later fold is visible to an earlier model. The seasonal baseline uses the same half-hour interval seven days earlier. Demand is reported with WAPE; price with MAE. Daily slices are published so aggregate gains cannot hide unstable days.

## Safety and failure behaviour

- Target and feature joins are ordered by explicit interval timestamps.
- Current and future targets are excluded from features.
- P10/P50/P90 crossings are monotonically repaired.
- A forecast publishes only after schema and interval checks succeed.
- The dashboard falls back to the last validated static artifact.
- Missing future features stop the run rather than silently imputing unknown inputs.

## Limitations

- Public system demand does not reproduce customer-level portfolio demand.
- Weather forecasts, confidential outages, contracts, hedges, bids, and customer churn are absent.
- Extreme prices are rare and regime-dependent; probability calibration should be monitored.
- The latest public market data is published with a delay.
- Model metrics will vary across published runs and are not guaranteed to beat the baseline in every regime.

## Ethical and commercial boundaries

This independent project is not affiliated with Flo Energy. It contains no proprietary employer, customer, trading, or P&L information. Commercial exposure is a user-controlled illustration and not a representation of an actual portfolio.
