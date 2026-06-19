# GridSight — Energy Market Forecasting Lab

Day-ahead Singapore electricity demand and spot-price forecasting, evaluated through time and translated into commercial risk.

[Live dashboard](https://energy-market-forecasting-lab.web.app) · [Methodology](docs/MODEL_CARD.md) · [Architecture](ARCHITECTURE.md)

![GridSight dashboard design](docs/design/dashboard-concept.png)

## Why this exists

An electricity forecast is useful only when it survives temporal validation, communicates uncertainty, and changes a decision. GridSight demonstrates an end-to-end forecasting operating model for Singapore NEMS:

- ingests official half-hourly USEP, demand, solar, and constraint data from EMC;
- builds leakage-safe calendar, lag, and rolling features;
- trains P10/P50/P90 histogram gradient-boosting models;
- compares them with a visible seven-day seasonal baseline;
- estimates price-spike probability;
- publishes source cutoff, model versions, run provenance, and limitations;
- translates forecast uncertainty into an explicitly hypothetical commercial-exposure scenario.

The project is independent, contains no Flo Energy proprietary data, and is not trading advice.

## Latest validated result

The deployed cloud run evaluates 30 operating days across three rolling origins:

| Target | Candidate | Seven-day seasonal baseline | Error reduction |
|---|---:|---:|---:|
| Demand WAPE | 2.8% | 3.4% | 19.0% |
| USEP MAE | S$33.6/MWh | S$40.2/MWh | 16.4% |

These figures are generated from the public EMC history by the deployed pipeline and may change as new final market data is published.

## What reviewers can inspect

The live product shows tomorrow's 48 half-hour demand and USEP intervals, uncertainty bands, elevated price-risk windows, thirty-day backtest performance, a parameterised portfolio sensitivity, and the complete provenance of the published run.

The repository demonstrates Python, pandas, scikit-learn, SQL/time-series reasoning, FastAPI, containerisation, React/TypeScript, Firebase Hosting, Cloud Run Jobs, Cloud Scheduler, Cloud Storage, Firestore, tests, and CI/CD.

## Architecture

```mermaid
flowchart LR
    EMC["EMC public NEMS archives"] --> JOB["Cloud Run forecasting job"]
    JOB --> STORE["Cloud Storage · immutable artifacts"]
    JOB --> META["Firestore · run registry"]
    SCHED["Cloud Scheduler · 18:15 SGT"] --> JOB
    HOST["Firebase Hosting · React dashboard"] --> API["Cloud Run read API"]
    API --> STORE
    CI["GitHub Actions"] --> HOST
    CI --> API
```

The static artifact remains a last-known-good fallback if the API is unavailable. Firestore stores only compact run metadata—not analytical history.

## Run locally

Requirements: Node 22+, Python 3.11+ recommended, and internet access for the official-data pipeline.

```bash
npm ci
python3 -m venv .venv
source .venv/bin/activate
pip install -e '.[dev]'
python -m gridsight.pipeline
npm run dev
```

Open `http://127.0.0.1:5173`.

Run the API separately:

```bash
uvicorn gridsight.api:app --reload --host 127.0.0.1 --port 8080
```

## Verify

```bash
python -m ruff check gridsight tests
python -m pytest
npm run check
docker build -t gridsight:local .
```

## Data and modelling boundaries

The EMC `DEMAND (MW)` field is a public system-level market signal, not a retailer's customer portfolio. v1 does not include confidential meter, hedge, contract, outage, or bid data. Public price spikes are difficult to predict; the interface therefore foregrounds probability and intervals instead of presenting P50 as certainty.

See [DATA_MODEL_SPEC.md](DATA_MODEL_SPEC.md), [docs/MODEL_CARD.md](docs/MODEL_CARD.md), and [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) for the complete contract.

## Deployment

Firebase project: `energy-market-forecasting-lab`
Region: `asia-southeast1`

```bash
make provision
make deploy
```

Provisioning is idempotent. The runtime service account has only Firestore, object-storage, and logging permissions required by the job and read API. Browser clients cannot access Firestore directly.

## Repository map

```text
gridsight/          Python ingestion, features, models, artifact publication and API
src/                React/TypeScript dashboard
tests/              Pipeline tests
scripts/            Idempotent provisioning and deployment
infrastructure/     Lifecycle and cloud configuration
docs/               Model card, data sources, design system and visual reference
public/artifacts/    Last-known-good dashboard artifact
```

## Author

Luqman Akasyah, Ph.D. — Singapore-based energy, AI, and asset-transformation professional.
[LinkedIn](https://www.linkedin.com/in/luqmanakasyah)

## Licence

Code is released under the MIT Licence. Source market data remains subject to the terms of its respective publisher and is not redistributed in this repository.
