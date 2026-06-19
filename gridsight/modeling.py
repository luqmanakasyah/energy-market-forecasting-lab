from __future__ import annotations

import logging
from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

from .features import FEATURE_COLUMNS, append_future_day, build_feature_frame

LOGGER = logging.getLogger(__name__)


@dataclass
class ModelBundle:
    demand: dict[float, HistGradientBoostingRegressor]
    price: dict[float, HistGradientBoostingRegressor]
    spike: HistGradientBoostingClassifier
    spike_threshold: float


def _regressor(quantile: float) -> HistGradientBoostingRegressor:
    return HistGradientBoostingRegressor(
        loss="quantile", quantile=quantile, learning_rate=0.07, max_iter=160,
        max_leaf_nodes=24, min_samples_leaf=30, l2_regularization=0.2, random_state=42,
    )


def train_models(features: pd.DataFrame) -> ModelBundle:
    train = features.dropna(subset=FEATURE_COLUMNS + ["demand_mw", "usep_sgd_mwh"])
    x = train[FEATURE_COLUMNS]
    demand = {q: _regressor(q).fit(x, train["demand_mw"]) for q in (0.1, 0.5, 0.9)}
    price = {q: _regressor(q).fit(x, train["usep_sgd_mwh"]) for q in (0.1, 0.5, 0.9)}
    threshold = float(train["usep_sgd_mwh"].quantile(0.95))
    spike_target = (train["usep_sgd_mwh"] >= threshold).astype(int)
    spike = HistGradientBoostingClassifier(
        learning_rate=0.07, max_iter=130, max_leaf_nodes=20, min_samples_leaf=30,
        l2_regularization=0.2, random_state=42,
    ).fit(x, spike_target)
    return ModelBundle(demand=demand, price=price, spike=spike, spike_threshold=threshold)


def predict_frame(bundle: ModelBundle, frame: pd.DataFrame) -> pd.DataFrame:
    result = frame.copy()
    x = result[FEATURE_COLUMNS]
    for q, model in bundle.demand.items():
        result[f"demand_p{int(q * 100)}"] = model.predict(x)
    for q, model in bundle.price.items():
        result[f"price_p{int(q * 100)}"] = model.predict(x)
    result["spike_probability"] = bundle.spike.predict_proba(x)[:, 1]
    for prefix in ("demand", "price"):
        ordered = np.sort(result[[f"{prefix}_p10", f"{prefix}_p50", f"{prefix}_p90"]].to_numpy(), axis=1)
        result[[f"{prefix}_p10", f"{prefix}_p50", f"{prefix}_p90"]] = ordered
    return result


def evaluate(data: pd.DataFrame, max_training_days: int) -> tuple[dict, pd.DataFrame, ModelBundle]:
    features = build_feature_frame(data)
    end = pd.to_datetime(features["interval_start_local"].max()) + pd.Timedelta(minutes=30)
    first_origin = end.normalize() - pd.Timedelta(days=30)
    fold_predictions: list[pd.DataFrame] = []
    for fold in range(3):
        origin = first_origin + pd.Timedelta(days=fold * 10)
        fold_end = min(origin + pd.Timedelta(days=10), end)
        lower = origin - pd.Timedelta(days=max_training_days)
        training = features[
            (features["interval_start_local"] < origin)
            & (features["interval_start_local"] >= lower)
        ]
        test = features[
            (features["interval_start_local"] >= origin)
            & (features["interval_start_local"] < fold_end)
        ].dropna(subset=FEATURE_COLUMNS)
        if test.empty:
            continue
        LOGGER.info("Backtest origin %s with %s test intervals", origin.date(), len(test))
        fold_predictions.append(predict_frame(train_models(training), test))
    if not fold_predictions:
        raise ValueError("No rolling-origin backtest folds were produced")
    predicted = pd.concat(fold_predictions, ignore_index=True)
    demand_model_wape = float((predicted["demand_mw"] - predicted["demand_p50"]).abs().sum() / predicted["demand_mw"].abs().sum() * 100)
    demand_baseline_wape = float((predicted["demand_mw"] - predicted["demand_lag_336"]).abs().sum() / predicted["demand_mw"].abs().sum() * 100)
    price_model_mae = float(mean_absolute_error(predicted["usep_sgd_mwh"], predicted["price_p50"]))
    price_baseline_mae = float(mean_absolute_error(predicted["usep_sgd_mwh"], predicted["price_lag_336"]))
    metrics = {
        "demand_model_wape": demand_model_wape, "demand_baseline_wape": demand_baseline_wape,
        "price_model_mae": price_model_mae, "price_baseline_mae": price_baseline_mae,
        "demand_improvement_pct": (1 - demand_model_wape / demand_baseline_wape) * 100,
        "price_improvement_pct": (1 - price_model_mae / price_baseline_mae) * 100,
    }
    predicted["date"] = pd.to_datetime(predicted["interval_start_local"]).dt.date.astype(str)
    daily = predicted.groupby("date").apply(
        lambda group: pd.Series({
            "demandModel": (group["demand_mw"] - group["demand_p50"]).abs().sum() / group["demand_mw"].abs().sum() * 100,
            "demandBaseline": (group["demand_mw"] - group["demand_lag_336"]).abs().sum() / group["demand_mw"].abs().sum() * 100,
            "priceModel": mean_absolute_error(group["usep_sgd_mwh"], group["price_p50"]),
            "priceBaseline": mean_absolute_error(group["usep_sgd_mwh"], group["price_lag_336"]),
        }), include_groups=False,
    ).reset_index()
    final_features = features[
        features["interval_start_local"]
        >= pd.to_datetime(features["interval_start_local"].max()) - pd.Timedelta(days=max_training_days)
    ]
    final_bundle = train_models(final_features)
    return metrics, daily, final_bundle


def forecast_next_day(data: pd.DataFrame, bundle: ModelBundle) -> pd.DataFrame:
    extended = append_future_day(data)
    features = build_feature_frame(extended)
    future = features[features["demand_mw"].isna()].copy()
    if future[FEATURE_COLUMNS].isna().any().any():
        missing = future[FEATURE_COLUMNS].columns[future[FEATURE_COLUMNS].isna().any()].tolist()
        raise ValueError(f"Future feature generation produced missing values: {missing}")
    return predict_frame(bundle, future)
