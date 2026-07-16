import numpy as np
import pandas as pd

from gridsight.features import FEATURE_COLUMNS, append_future_day, build_feature_frame


def test_lag_features_never_use_current_target() -> None:
    size = 400
    data = pd.DataFrame({
        "interval_start_local": pd.date_range("2025-01-01", periods=size, freq="30min"),
        "trading_period": (np.arange(size) % 48) + 1,
        "demand_mw": np.arange(size, dtype=float),
        "usep_sgd_mwh": np.arange(size, dtype=float) * 2,
        "solar_mw": np.zeros(size),
    })
    features = build_feature_frame(data)
    assert features.loc[336, "demand_lag_336"] == 0
    assert features.loc[336, "price_lag_336"] == 0
    assert features.loc[336, "demand_lag_96"] == 240


def test_next_day_features_ignore_observations_after_1815_issuance() -> None:
    size = 48 * 10
    timestamps = pd.date_range("2025-01-01", periods=size, freq="30min")
    data = pd.DataFrame({
        "interval_start_local": timestamps,
        "trading_period": (np.arange(size) % 48) + 1,
        "demand_mw": np.arange(size, dtype=float),
        "usep_sgd_mwh": np.arange(size, dtype=float) * 2,
        "solar_mw": np.arange(size, dtype=float) * 0.5,
        "tcl_mw": np.zeros(size),
    })
    forecast_date = timestamps.max().normalize() + pd.Timedelta(days=1)
    issuance_cutoff = forecast_date - pd.Timedelta(days=1) + pd.Timedelta(hours=18, minutes=15)

    changed = data.copy()
    unavailable = changed["interval_start_local"] > issuance_cutoff
    changed.loc[unavailable, ["demand_mw", "usep_sgd_mwh", "solar_mw"]] += 1_000_000

    original_features = build_feature_frame(append_future_day(data)).tail(48)[FEATURE_COLUMNS]
    changed_features = build_feature_frame(append_future_day(changed)).tail(48)[FEATURE_COLUMNS]
    pd.testing.assert_frame_equal(
        original_features.reset_index(drop=True),
        changed_features.reset_index(drop=True),
    )
