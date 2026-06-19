from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import pandas as pd

from gridsight.ingestion import parse_archive


def test_parse_archive_builds_half_hour_intervals(tmp_path: Path) -> None:
    rows = []
    for period in range(1, 49):
        rows.append({"INFORMATION TYPE": "USEP", "DATE": "01-Jan-2025", "PERIOD": period, "USEP ($/MWh)": 100 + period, "LCP ($/MWh)": 0, "DEMAND (MW)": 5000 + period, "SOLAR(MW)": 0, "TCL(MW)": 0})
    csv = pd.DataFrame(rows).to_csv(index=False).encode()
    archive = tmp_path / "sample.zip"
    with ZipFile(archive, "w") as handle:
        handle.writestr("sample.csv", BytesIO(csv).getvalue())
    result = parse_archive(archive)
    assert len(result) == 48
    assert result.iloc[0]["trading_period"] == 1
    assert result.iloc[-1]["interval_start_local"].strftime("%H:%M") == "23:30"
