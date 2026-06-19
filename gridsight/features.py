from __future__ import annotations

import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    "period_sin", "period_cos", "dow_sin", "dow_cos", "month_sin", "month_cos",
    "is_weekend", "demand_lag_48", "demand_lag_96", "demand_lag_336",
    "demand_roll_48", "demand_same_period_7d", "price_lag_48", "price_lag_336",
    "price_roll_48", "solar_lag_48", "solar_lag_336",
]


def build_feature_frame(data: pd.DataFrame) -> pd.DataFrame:
    frame = data.sort_values("interval_start_local").copy()
    dt = pd.to_datetime(frame["interval_start_local"])
    period = frame["trading_period"].astype(float)
    frame["period_sin"] = np.sin(2 * np.pi * period / 48)
    frame["period_cos"] = np.cos(2 * np.pi * period / 48)
    frame["dow_sin"] = np.sin(2 * np.pi * dt.dt.dayofweek / 7)
    frame["dow_cos"] = np.cos(2 * np.pi * dt.dt.dayofweek / 7)
    frame["month_sin"] = np.sin(2 * np.pi * dt.dt.month / 12)
    frame["month_cos"] = np.cos(2 * np.pi * dt.dt.month / 12)
    frame["is_weekend"] = (dt.dt.dayofweek >= 5).astype(int)
    for lag in (48, 96, 336):
        frame[f"demand_lag_{lag}"] = frame["demand_mw"].shift(lag)
    for lag in (48, 336):
        frame[f"price_lag_{lag}"] = frame["usep_sgd_mwh"].shift(lag)
        frame[f"solar_lag_{lag}"] = frame["solar_mw"].shift(lag)
    frame["demand_roll_48"] = frame["demand_mw"].shift(48).rolling(48, min_periods=24).mean()
    frame["demand_same_period_7d"] = frame["demand_mw"].shift(48).rolling(336, min_periods=96).mean()
    frame["price_roll_48"] = frame["usep_sgd_mwh"].shift(48).rolling(48, min_periods=24).median()
    return frame


def append_future_day(data: pd.DataFrame) -> pd.DataFrame:
    last = pd.to_datetime(data["interval_start_local"].max())
    forecast_date = (last.normalize() + pd.Timedelta(days=1))
    future = pd.DataFrame({
        "interval_start_local": pd.date_range(forecast_date, periods=48, freq="30min"),
        "trading_period": range(1, 49),
        "usep_sgd_mwh": np.nan,
        "demand_mw": np.nan,
        "solar_mw": np.nan,
        "tcl_mw": np.nan,
    })
    future["interval_start_utc"] = future["interval_start_local"].dt.tz_localize("Asia/Singapore").dt.tz_convert("UTC")
    future["trading_date_local"] = future["interval_start_local"].dt.date.astype(str)
    return pd.concat([data, future], ignore_index=True)
