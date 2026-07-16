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
| Demand WAPE | 2.2% | 2.7% | 18.0% |
| USEP MAE | S$38.1/MWh | S$55.4/MWh | 31.2% |

These figures were regenerated from the public EMC history on 16 July 2026 and may change as new final market data is published. The latest archive cutoff is 8 July, so the corresponding 9 July forecast is correctly marked stale rather than presented as current.

## What reviewers can inspect

The live product shows the latest published 48 half-hour demand and USEP intervals, uncertainty bands, elevated price-risk intervals, thirty-day backtest performance, a parameterised portfolio sensitivity, and complete run provenance. Fresh, same-day and stale publications receive date-correct headings.

The scheduled issuance is 18:15 SGT. Every target-dependent feature uses at least a 96-half-hour lag, and an automated mutation test proves that observations after the issuance cutoff cannot change any next-day feature.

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

The static artifact remains a last-known-good fallback if the API is unavailable. Remote artifacts are runtime-validated before rendering, and an expired forecast is labelled stale from the current Singapore date rather than trusting a stored status flag. Firestore stores only compact run metadata—not analytical history.

## Run locally

Requirements: Node 22+, Python 3.11+ recommended, and internet access for the official-data pipeline.

```bash
npm ci
python3 -m venv .venv
source .venv/bin/activate
pip install --require-hashes -r requirements-dev.lock
pip install -e . --no-deps --no-build-isolation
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
pip-audit -r requirements-dev.lock
npm audit --audit-level=high
npm run check
npm run test:e2e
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
