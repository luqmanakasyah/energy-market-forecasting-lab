# Data, Model, and Evaluation Specification

## Forecast products

| Product | Grain | Horizon | Output |
|---|---:|---:|---|
| System demand | 30 minutes | Next operating day, 48 intervals | P10/P50/P90 MW |
| USEP | 30 minutes | Next operating day, 48 intervals | P10/P50/P90 SGD/MWh |
| Price-spike risk | 30 minutes | Next operating day | Calibrated probability |

The first release should backtest the exact horizon shown in the UI. Do not train an easy one-step model and market it as day-ahead forecasting.

## Authoritative source candidates

- EMA half-hourly system-demand data: https://www.ema.gov.sg/resources/statistics/half-hourly-system-demand-data
- EMC NEMS prices and market-data downloads: https://www.nems.emcsg.com/nems-prices
- EMA market documentation and definitions: https://www.ema.gov.sg/our-energy-story/energy-market-landscape/electricity
- Singapore public weather observations and forecasts where licensing and stable access permit.
- Optional Australian extension: AEMO NEM price and demand datasets.

Before implementation, record source terms, publication delay, revision behaviour, units, time zone, interval convention, and automated-access constraints. If an official source does not permit reliable automation, package a documented reproducible snapshot and keep the demo honest about its cutoff.

## Canonical interval schema

```text
market                 string   # SG_NEMS
interval_start_utc     timestamp
interval_start_local   timestamp # Asia/Singapore
trading_date_local     date
trading_period         int      # 1..48
system_demand_mw       float
usep_sgd_per_mwh       float
source_published_at    timestamp|null
ingested_at            timestamp
source_revision        string|null
quality_flags          list<string>
```

Uniqueness key: `(market, interval_start_utc)`. Never join on formatted timestamps.

## Data validation

Hard failures:

- Duplicate interval key.
- Missing target column for the training window.
- Wrong interval count after calendar normalization.
- Non-numeric values after parsing.
- Timestamp ambiguity or unit mismatch.
- New source schema without an approved parser change.

Warnings:

- Missing weather observations.
- Large target jump versus robust historical bounds.
- Late or revised source file.
- Partial latest day.

Outliers are not automatically deleted. Electricity price spikes may be the economically important signal.

## Feature contract

Only information available by the forecast issuance cutoff may be used.

Demand candidates:

- Demand lags: 1 day, 2 days, 7 days, 14 days.
- Same-period rolling means and robust dispersion.
- Hour, trading period, weekday, month, public holiday, holiday-adjacent flags.
- Temperature, humidity, rainfall, cloud or solar proxy where available.
- Weather forecast values for future periods; never future observations.
- Long-run trend and recent portfolio/system level.

Price candidates:

- Lagged USEP and rolling robust statistics.
- Demand forecast, demand residual, and demand ramp.
- Calendar and weather forecasts.
- Public generation/facility availability, reserve, regulation, or fuel proxies where legally and reliably available.
- Regime features such as recent volatility and spike frequency.

## Model ladder

### Demand

1. Seasonal naive: same interval seven days earlier.
2. Regularised linear/calendar model.
3. LightGBM or XGBoost quantile model.

### Price

1. Seasonal median or same-period benchmark.
2. Robust transformed-target gradient boosting model.
3. Quantile model plus separate spike classifier.

Use deep learning only if rolling out-of-sample evidence justifies the extra complexity.

## Backtesting protocol

- Expanding or sliding training window with rolling origins.
- Forecast issuance is fixed at 18:15 SGT before each validation day; the latest admissible same-day interval begins at 18:00.
- Target-dependent features use at least a 96-half-hour lag, making all next-day periods invariant to later same-day observations.
- Feature generation is rerun independently for every fold.
- Final untouched test period reserved before model selection.
- Report aggregate metrics and distributions across days.
- Compare every model with its baseline and with the previous production candidate.

## Metrics

Demand:

- MAE in MW.
- RMSE in MW.
- WAPE.
- Mean bias error.
- Pinball loss and P10/P90 coverage.
- Peak-period error and ramp error.

Price:

- MAE and RMSE in SGD/MWh.
- Median absolute error.
- Pinball loss and interval coverage.
- Directional accuracy versus baseline where useful.
- Spike precision, recall, PR-AUC, Brier score, and calibration.
- Error contribution from the highest-price intervals.

Avoid MAPE as the sole price metric because values near zero and extreme spikes can make it misleading.

## Commercial-impact simulation

The simulation is illustrative and parameterised. It must never be labelled as Flo's portfolio or P&L.

```text
interval_energy_error_mwh = (forecast_mw - actual_mw) * 0.5
illustrative_imbalance_cost = abs(interval_energy_error_mwh) * imbalance_cost_sgd_per_mwh
price_exposure = portfolio_mwh * (actual_usep - forecast_usep)
```

Show:

- baseline versus candidate cumulative error cost;
- sensitivity across portfolio sizes and imbalance-cost assumptions;
- contribution from peak and spike intervals;
- uncertainty range rather than a single grand number.

## Artifact contracts

`forecast-latest.json`:

```json
{
  "schema_version": "1.0",
  "generated_at": "ISO-8601",
  "data_cutoff": "ISO-8601",
  "market": "SG_NEMS",
  "model_versions": {"demand": "string", "price": "string", "spike": "string"},
  "freshness": "fresh|stale|degraded",
  "intervals": []
}
```

`performance-summary.json` contains the evaluation window, baseline metrics, candidate metrics, confidence intervals, and slice metrics. JSON schemas must be versioned and validated in CI.
