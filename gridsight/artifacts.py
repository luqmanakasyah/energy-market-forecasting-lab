from __future__ import annotations

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd


def _round(value: float, digits: int = 1) -> float:
    return round(float(value), digits)


def build_artifact(data: pd.DataFrame, forecast: pd.DataFrame, metrics: dict, daily: pd.DataFrame) -> dict:
    generated = datetime.now(timezone.utc)
    run_id = generated.strftime("R%Y%m%d-%H%M%S")
    peak = forecast.loc[forecast["demand_p50"].idxmax()]
    risk = forecast[forecast["spike_probability"] >= 0.45]
    risk_window = "No elevated spike window"
    if not risk.empty:
        risk_window = f"{risk.iloc[0]['interval_start_local']:%H:%M}–{risk.iloc[-1]['interval_start_local']:%H:%M}"
    intervals = []
    for _, row in forecast.iterrows():
        intervals.append({
            "period": int(row["trading_period"]), "time": row["interval_start_local"].strftime("%H:%M"),
            "demandP10": _round(row["demand_p10"]), "demandP50": _round(row["demand_p50"]), "demandP90": _round(row["demand_p90"]),
            "priceP10": max(0, _round(row["price_p10"])), "priceP50": max(0, _round(row["price_p50"])), "priceP90": max(0, _round(row["price_p90"])),
            "spikeProbability": _round(row["spike_probability"], 3),
        })
    return {
        "schemaVersion": "1.0", "runId": run_id, "generatedAt": generated.isoformat(),
        "dataCutoff": pd.to_datetime(data["interval_start_utc"].max()).isoformat(),
        "forecastDate": str(forecast.iloc[0]["trading_date_local"]), "market": "Singapore NEMS",
        "freshness": "fresh", "dataMode": "official-public-data",
        "modelVersions": {"demand": "hgb-quantile-v1", "price": "hgb-quantile-v1", "spike": "hgb-classifier-v1"},
        "featuresVersion": "calendar-lags-v1", "intervals": intervals,
        "metrics": [
            {"label": "Demand WAPE", "unit": "%", "model": _round(metrics["demand_model_wape"]), "baseline": _round(metrics["demand_baseline_wape"]), "improvementPct": _round(metrics["demand_improvement_pct"])},
            {"label": "Price MAE", "unit": "S$/MWh", "model": _round(metrics["price_model_mae"]), "baseline": _round(metrics["price_baseline_mae"]), "improvementPct": _round(metrics["price_improvement_pct"])},
        ],
        "backtest": [{"date": row["date"], "demandModel": _round(row["demandModel"]), "demandBaseline": _round(row["demandBaseline"]), "priceModel": _round(row["priceModel"]), "priceBaseline": _round(row["priceBaseline"])} for _, row in daily.iterrows()],
        "notes": [
            {"title": "Daily demand peak", "detail": f"P50 demand reaches {_round(peak['demand_p50'], 0):,.0f} MW at {peak['interval_start_local']:%H:%M} SGT.", "tone": "demand"},
            {"title": "Elevated price-risk window", "detail": f"The model flags {risk_window}; uncertainty bands matter more than the point estimate in this regime.", "tone": "price"},
            {"title": "Public-system view", "detail": "System-level demand is useful for market context but does not substitute for customer-portfolio metering data.", "tone": "neutral"},
        ],
        "sources": [
            {"label": "EMC NEMS market data", "url": "https://www.nems.emcsg.com/nems-prices"},
            {"label": "EMA electricity market overview", "url": "https://www.ema.gov.sg/our-energy-story/energy-market-landscape/electricity"},
        ],
        "limitations": [
            "The public EMC demand series is a system-level market signal, not a retailer customer portfolio.",
            "Weather forecasts and confidential outage, hedge and customer-contract information are not included in v1.",
            "Public price spikes are difficult to forecast; use the probability and interval, not only P50.",
            "This independent research project is not affiliated with Flo Energy and is not trading advice.",
        ],
    }


def write_artifact(artifact: dict, artifact_dir: Path, public_dir: Path) -> Path:
    run_dir = artifact_dir / "runs" / artifact["runId"]
    run_dir.mkdir(parents=True, exist_ok=True)
    path = run_dir / "forecast.json"
    path.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
    artifact_dir.mkdir(parents=True, exist_ok=True)
    latest = artifact_dir / "forecast-latest.json"
    shutil.copy2(path, latest)
    public_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, public_dir / "forecast-latest.json")
    return path
