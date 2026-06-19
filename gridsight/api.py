from __future__ import annotations

import json
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from google.api_core.exceptions import NotFound
from google.cloud import storage

app = FastAPI(title="GridSight API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["https://energy-market-forecasting-lab.web.app", "http://127.0.0.1:5173"], allow_methods=["GET"], allow_headers=["*"])


def _load() -> dict:
    bucket_name = os.getenv("ARTIFACT_BUCKET", "")
    if bucket_name:
        blob = storage.Client().bucket(bucket_name).blob("latest/forecast.json")
        try:
            return json.loads(blob.download_as_text())
        except NotFound:
            pass
    candidates = [Path("/app/artifacts/forecast-latest.json"), Path("artifacts/forecast-latest.json"), Path("public/artifacts/forecast-latest.json")]
    for path in candidates:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    raise HTTPException(status_code=503, detail="No published forecast is available")


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "gridsight-api"}


@app.get("/api/forecast")
def forecast(response: Response) -> dict:
    response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=3600"
    return _load()


@app.get("/api/performance")
def performance(response: Response) -> dict:
    response.headers["Cache-Control"] = "public, max-age=300"
    artifact = _load()
    return {"runId": artifact["runId"], "metrics": artifact["metrics"], "backtest": artifact["backtest"]}
