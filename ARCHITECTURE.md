# Architecture

## Decision summary

Use the Blaze-native production-style architecture from the first operational release. Keep the static-artifact path as a tested low-cost fallback, not the primary scheduler.

## Selected architecture

```mermaid
flowchart LR
    SCH["Cloud Scheduler"] --> JOB["Cloud Run Job: ingest / validate / train / forecast"]
    A["EMA / EMC public files"] --> JOB
    B["Public weather data"] --> JOB
    C["Calendar configuration"] --> JOB
    JOB --> CS["Cloud Storage: Parquet, models, reports, JSON"]
    JOB --> FS["Firestore: run registry and latest summary"]
    UI["React/Vite dashboard"] --> HOST["Firebase Hosting"]
    HOST --> API["Cloud Run read API"]
    API --> CS
    API --> FS
    CI["GitHub Actions: tests, builds, previews, releases"] --> HOST
    OBS["Cloud Logging, Error Reporting, alerts"] --> JOB
    OBS --> API
```

### Why this is the right architecture

- Billing is enabled, so scheduled and containerised workloads can be designed honestly.
- The full modelling workflow remains Python-native, containerised, reproducible, and testable.
- Cloud Run Jobs separate long-running forecasting work from synchronous dashboard requests.
- Firebase Hosting gives a fast public URL, CDN, TLS, preview channels, and rollback.
- GitHub Actions remains the visible CI/CD audit trail without becoming the production scheduler.
- Immutable Cloud Storage outputs make the demo resilient: the last valid forecast remains available if a source fails.
- The architecture avoids forcing raw time-series data into Firestore.

### Proposed repository layout

```text
energy-market-forecasting-lab/
├── README.md
├── LICENSE
├── pyproject.toml
├── Makefile
├── firebase.json
├── .firebaserc
├── app/                         # React/Vite dashboard
├── pipeline/
│   ├── ingestion/
│   ├── validation/
│   ├── features/
│   ├── models/
│   ├── evaluation/
│   └── commercial_impact/
├── sql/
├── notebooks/                   # exploration only; no production logic
├── configs/
├── tests/
├── artifacts/
│   ├── public/                  # JSON consumed by dashboard
│   └── reports/
├── docs/
└── .github/workflows/
```

### Firebase and Google Cloud responsibilities

| Component | Responsibility | Do not use it for |
|---|---|---|
| Firebase Hosting | Static UI, TLS/CDN, preview channels, route rewrites | Model training |
| Firebase web app | Browser configuration and optional telemetry | Secrets |
| Firestore | Small run registry, latest summary, annotations | Raw half-hourly historical warehouse |
| Cloud Storage | Parquet, fitted models, backtest outputs | Fine-grained interactive querying |
| Cloud Run | Python API and containerised forecasting jobs | Frontend asset hosting |
| Cloud Scheduler | Trigger ingestion/forecast jobs | Business logic |
| Secret Manager | External credentials if ever required | Public Firebase browser configuration |
| Firebase App Check | Protect public API from casual abuse after API launch | Authentication substitute |

Firebase Hosting rewrites `/api/**` to Cloud Run. Keep ingestion and training out of synchronous HTTP requests.

## Reliability contract

- Every run writes to a versioned, immutable path first.
- `latest.json` changes only after ingestion, schema checks, model inference, and artifact validation succeed.
- The UI displays the source cutoff, forecast creation time, model version, and freshness state.
- If today's job fails, serve the last successful forecast with a visible stale-data warning.
- If critical inputs are missing, fall back to the seasonal baseline rather than silently producing a malformed ML forecast.
- All times are stored in UTC and rendered in `Asia/Singapore`; interval identifiers preserve the local trading-period definition.

## Low-cost fallback

If scheduled cloud costs or data-source automation become disproportionate, run the same container in a scheduled GitHub Actions workflow and deploy the last validated JSON artifacts with the static site. The model, schemas, and UI contracts must remain unchanged so this is an operational switch rather than a rewrite.

## Cost posture

Before enabling runtime services, define budget alerts, Cloud Run maximum instances, job timeout, retry limits, Cloud Storage lifecycle rules, log retention, and a monthly cost ceiling. The API should scale to zero and serve cacheable read-only responses.
