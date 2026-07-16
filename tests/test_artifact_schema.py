import json
from pathlib import Path

import pandas as pd
from jsonschema import Draft202012Validator, FormatChecker

from gridsight.artifacts import build_artifact


def test_published_artifacts_match_versioned_schema() -> None:
    root = Path(__file__).resolve().parents[1]
    schema = json.loads((root / "schemas" / "forecast-v1.schema.json").read_text())
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    for relative in ("artifacts/forecast-latest.json", "public/artifacts/forecast-latest.json"):
        artifact = json.loads((root / relative).read_text())
        errors = sorted(validator.iter_errors(artifact), key=lambda error: list(error.path))
        assert not errors, f"{relative}: {errors}"


def test_readme_claims_and_public_fallback_match_latest_artifact() -> None:
    root = Path(__file__).resolve().parents[1]
    artifact = json.loads((root / "artifacts/forecast-latest.json").read_text())
    public = json.loads((root / "public/artifacts/forecast-latest.json").read_text())
    readme = (root / "README.md").read_text()
    demand, price = artifact["metrics"]

    assert public == artifact
    assert (
        f"| Demand WAPE | {demand['model']:.1f}% | {demand['baseline']:.1f}% | "
        f"{demand['improvementPct']:.1f}% |"
    ) in readme
    assert (
        f"| USEP MAE | S${price['model']:.1f}/MWh | S${price['baseline']:.1f}/MWh | "
        f"{price['improvementPct']:.1f}% |"
    ) in readme


def test_risk_note_handles_single_and_empty_windows() -> None:
    times = pd.date_range("2026-07-17", periods=48, freq="30min")
    forecast = pd.DataFrame(
        {
            "interval_start_local": times,
            "trading_date_local": "2026-07-17",
            "trading_period": range(1, 49),
            "demand_p10": 6_000.0,
            "demand_p50": 6_100.0,
            "demand_p90": 6_200.0,
            "price_p10": 90.0,
            "price_p50": 100.0,
            "price_p90": 120.0,
            "spike_probability": [0.5, *([0.1] * 47)],
        }
    )
    data = pd.DataFrame(
        {"interval_start_utc": [pd.Timestamp("2026-07-16T15:30:00Z")]}
    )
    metrics = {
        "demand_model_wape": 2.0,
        "demand_baseline_wape": 3.0,
        "price_model_mae": 30.0,
        "price_baseline_mae": 40.0,
        "demand_improvement_pct": 33.3,
        "price_improvement_pct": 25.0,
    }
    daily = pd.DataFrame(
        [{"date": "2026-07-16", "demandModel": 2.0, "demandBaseline": 3.0,
          "priceModel": 30.0, "priceBaseline": 40.0}]
    )

    single = build_artifact(
        data, forecast, metrics, daily, generated_at=pd.Timestamp("2026-07-16T06:00:00Z")
    )
    assert single["freshness"] == "fresh"
    assert "00:00 SGT" in single["notes"][1]["detail"]
    assert "00:00–00:00" not in single["notes"][1]["detail"]

    forecast["spike_probability"] = 0.1
    forecast.loc[[0, 2], "spike_probability"] = 0.5
    scattered = build_artifact(
        data, forecast, metrics, daily, generated_at=pd.Timestamp("2026-07-16T06:00:00Z")
    )
    assert "2 elevated intervals between 00:00 and 01:00 SGT" in scattered["notes"][1]["detail"]

    forecast["spike_probability"] = 0.1
    none = build_artifact(
        data, forecast, metrics, daily, generated_at=pd.Timestamp("2026-07-18T06:00:00Z")
    )
    assert none["freshness"] == "stale"
    assert none["notes"][1]["detail"].startswith("No interval exceeds")
