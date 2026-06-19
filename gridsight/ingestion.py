from __future__ import annotations

import logging
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import pandas as pd
import requests

from .warehouse import materialize_warehouse

LOGGER = logging.getLogger(__name__)
BASE_URL = "https://www.nems.emcsg.com/api/sitecore/DataSync/DataDownloadByYear"
EXPECTED_COLUMNS = {
    "DATE", "PERIOD", "USEP ($/MWh)", "DEMAND (MW)"
}


def download_year(year: int, raw_dir: Path, session: requests.Session | None = None) -> Path:
    raw_dir.mkdir(parents=True, exist_ok=True)
    destination = raw_dir / f"emc-usep-demand-{year}.zip"
    if destination.exists() and destination.stat().st_size > 10_000:
        return destination
    client = session or requests.Session()
    response = client.get(
        BASE_URL,
        params={"value": 1, "year": year, "tpcValue": 1},
        headers={"User-Agent": "GridSight/1.0 research project"},
        timeout=90,
    )
    response.raise_for_status()
    if not response.content.startswith(b"PK"):
        raise ValueError(f"EMC response for {year} is not a ZIP archive")
    destination.write_bytes(response.content)
    return destination


def parse_archive(path: Path) -> pd.DataFrame:
    frames: list[pd.DataFrame] = []
    with ZipFile(path) as archive:
        for name in sorted(archive.namelist()):
            if not name.lower().endswith(".csv"):
                continue
            frame = pd.read_csv(BytesIO(archive.read(name)))
            missing = EXPECTED_COLUMNS - set(frame.columns)
            if missing:
                raise ValueError(f"{name} missing required columns: {sorted(missing)}")
            for optional in ("SOLAR(MW)", "TCL(MW)"):
                if optional not in frame:
                    frame[optional] = 0.0
            frames.append(frame)
    if not frames:
        raise ValueError(f"No CSV files found in {path}")
    data = pd.concat(frames, ignore_index=True)
    data = data.rename(columns={
        "USEP ($/MWh)": "usep_sgd_mwh", "DEMAND (MW)": "demand_mw",
        "SOLAR(MW)": "solar_mw", "TCL(MW)": "tcl_mw",
    })
    local_date = pd.to_datetime(data["DATE"], dayfirst=True, errors="raise")
    period = pd.to_numeric(data["PERIOD"], errors="raise").astype(int)
    data["interval_start_local"] = local_date + pd.to_timedelta((period - 1) * 30, unit="m")
    data["interval_start_utc"] = data["interval_start_local"].dt.tz_localize("Asia/Singapore").dt.tz_convert("UTC")
    data["trading_date_local"] = local_date.dt.date.astype(str)
    data["trading_period"] = period
    for column in ["usep_sgd_mwh", "demand_mw", "solar_mw", "tcl_mw"]:
        data[column] = pd.to_numeric(data[column], errors="coerce")
    data = data[[
        "interval_start_utc", "interval_start_local", "trading_date_local", "trading_period",
        "usep_sgd_mwh", "demand_mw", "solar_mw", "tcl_mw",
    ]].sort_values("interval_start_local").drop_duplicates("interval_start_local", keep="last")
    validate_market_data(data)
    return data.reset_index(drop=True)


def validate_market_data(data: pd.DataFrame) -> None:
    if data.empty:
        raise ValueError("Market dataset is empty")
    if data["interval_start_local"].duplicated().any():
        raise ValueError("Duplicate market intervals detected")
    if not data["trading_period"].between(1, 48).all():
        raise ValueError("Trading periods must be between 1 and 48")
    if data[["usep_sgd_mwh", "demand_mw"]].isna().any().any():
        raise ValueError("Targets contain missing values")
    counts = data.groupby("trading_date_local")["trading_period"].nunique()
    incomplete = counts[counts != 48]
    if len(incomplete) > 2:
        raise ValueError(f"Too many incomplete trading days: {len(incomplete)}")


def ingest_years(start_year: int, end_year: int, data_dir: Path) -> pd.DataFrame:
    raw_dir = data_dir / "raw"
    archives: list[Path] = []
    for year in range(start_year, end_year + 1):
        try:
            archives.append(download_year(year, raw_dir))
        except (requests.RequestException, ValueError) as exc:
            LOGGER.warning("Skipping year %s: %s", year, exc)
    if not archives:
        raise RuntimeError("No EMC archives could be downloaded")
    frames = [parse_archive(path) for path in archives]
    combined = pd.concat(frames, ignore_index=True).sort_values("interval_start_local")
    combined = combined.drop_duplicates("interval_start_local", keep="last").reset_index(drop=True)
    validate_market_data(combined)
    curated = data_dir / "curated"
    curated.mkdir(parents=True, exist_ok=True)
    combined.to_parquet(curated / "nems_half_hourly.parquet", index=False)
    sql_path = Path(__file__).resolve().parents[1] / "sql" / "market_views.sql"
    materialize_warehouse(combined, curated / "gridsight.duckdb", sql_path)
    return combined
