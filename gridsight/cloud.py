from __future__ import annotations

import json
from pathlib import Path

from google.cloud import firestore, storage


def publish(path: Path, project: str, bucket_name: str, artifact: dict, data_dir: Path) -> None:
    if not bucket_name:
        raise ValueError("ARTIFACT_BUCKET is required for cloud publication")
    storage_client = storage.Client(project=project)
    bucket = storage_client.bucket(bucket_name)
    immutable = f"runs/{artifact['runId']}/forecast.json"
    bucket.blob(immutable).upload_from_filename(path, content_type="application/json")
    bucket.blob("latest/forecast.json").upload_from_string(json.dumps(artifact), content_type="application/json")
    for filename, content_type in (
        ("nems_half_hourly.parquet", "application/vnd.apache.parquet"),
        ("gridsight.duckdb", "application/octet-stream"),
    ):
        local = data_dir / "curated" / filename
        if local.exists():
            bucket.blob(f"curated/latest/{filename}").upload_from_filename(local, content_type=content_type)
    db = firestore.Client(project=project)
    db.collection("forecast_runs").document(artifact["runId"]).set({
        "generatedAt": artifact["generatedAt"], "dataCutoff": artifact["dataCutoff"],
        "forecastDate": artifact["forecastDate"], "freshness": artifact["freshness"],
        "artifactPath": immutable, "metrics": artifact["metrics"],
    })
    db.collection("system").document("latest_forecast").set({
        "runId": artifact["runId"], "artifactPath": immutable,
        "generatedAt": artifact["generatedAt"], "forecastDate": artifact["forecastDate"],
    })
