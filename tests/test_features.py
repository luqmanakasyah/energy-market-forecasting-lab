import numpy as np
import pandas as pd

from gridsight.features import build_feature_frame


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
    assert features.loc[336, "demand_lag_48"] == 288
