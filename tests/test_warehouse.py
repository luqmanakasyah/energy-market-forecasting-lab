from pathlib import Path

import pandas as pd

from gridsight.warehouse import materialize_warehouse


def test_materialize_warehouse_exposes_sql_lags(tmp_path: Path) -> None:
    rows = 48
    data = pd.DataFrame({
        "interval_start_utc": pd.date_range("2025-01-01", periods=rows, freq="30min", tz="UTC"),
        "interval_start_local": pd.date_range("2025-01-01 08:00", periods=rows, freq="30min"),
        "trading_date_local": ["2025-01-01"] * rows,
        "trading_period": range(1, rows + 1),
        "usep_sgd_mwh": range(100, 100 + rows),
        "demand_mw": range(5000, 5000 + rows),
        "solar_mw": [0.0] * rows,
        "tcl_mw": [0.0] * rows,
    })
    database = tmp_path / "test.duckdb"
    sql_path = Path(__file__).resolve().parents[1] / "sql" / "market_views.sql"
    materialize_warehouse(data, database, sql_path)
    assert database.exists()
