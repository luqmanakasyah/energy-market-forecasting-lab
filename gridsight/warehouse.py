from __future__ import annotations

from pathlib import Path

import duckdb
import pandas as pd


def materialize_warehouse(data: pd.DataFrame, database_path: Path, sql_path: Path) -> None:
    """Materialize inspectable canonical, summary, and lag views in DuckDB."""
    database_path.parent.mkdir(parents=True, exist_ok=True)
    with duckdb.connect(str(database_path)) as connection:
        connection.register("market_data_df", data)
        connection.execute(sql_path.read_text(encoding="utf-8"))
        interval_count = connection.execute("SELECT COUNT(*) FROM market_intervals").fetchone()[0]
        incomplete_days = connection.execute(
            "SELECT COUNT(*) FROM daily_market_summary WHERE interval_count <> 48"
        ).fetchone()[0]
        if interval_count != len(data):
            raise ValueError("DuckDB materialization lost market intervals")
        if incomplete_days > 2:
            raise ValueError(f"DuckDB validation found {incomplete_days} incomplete days")
