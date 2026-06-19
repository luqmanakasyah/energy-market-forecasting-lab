from __future__ import annotations

import json
import logging

from .artifacts import build_artifact, write_artifact
from .cloud import publish
from .config import settings
from .ingestion import ingest_years
from .modeling import evaluate, forecast_next_day


def run() -> dict:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    data = ingest_years(settings.start_year, settings.end_year, settings.data_dir)
    metrics, daily, bundle = evaluate(data, settings.max_training_days)
    forecast = forecast_next_day(data, bundle)
    artifact = build_artifact(data, forecast, metrics, daily)
    path = write_artifact(artifact, settings.artifact_dir, settings.public_artifact_dir)
    if settings.publish_cloud:
        publish(path, settings.firebase_project, settings.artifact_bucket, artifact, settings.data_dir)
    logging.info("Published %s for %s", artifact["runId"], artifact["forecastDate"])
    return artifact


def main() -> None:
    print(json.dumps(run(), indent=2))


if __name__ == "__main__":
    main()
