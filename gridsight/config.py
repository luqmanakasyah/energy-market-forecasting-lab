import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    root: Path = Path(__file__).resolve().parents[1]
    data_dir: Path = Path(os.getenv("DATA_DIR", str(root / "data")))
    artifact_dir: Path = Path(os.getenv("LOCAL_ARTIFACT_DIR", str(root / "artifacts")))
    public_artifact_dir: Path = Path(os.getenv("PUBLIC_ARTIFACT_DIR", str(root / "public" / "artifacts")))
    start_year: int = int(os.getenv("START_YEAR", "2021"))
    end_year: int = int(os.getenv("END_YEAR", "2026"))
    max_training_days: int = int(os.getenv("MAX_TRAINING_DAYS", "730"))
    firebase_project: str = os.getenv("GOOGLE_CLOUD_PROJECT", "energy-market-forecasting-lab")
    artifact_bucket: str = os.getenv("ARTIFACT_BUCKET", "")
    publish_cloud: bool = os.getenv("PUBLISH_CLOUD", "false").lower() == "true"


settings = Settings()
