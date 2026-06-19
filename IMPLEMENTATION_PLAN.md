# Implementation Plan

## Milestone 0 — Repository and Firebase foundation

Deliverables:

- Public GitHub repository with issue templates, licence, contribution note, and project disclaimer.
- Python environment, frontend workspace, pre-commit hooks, tests, and CI.
- `.firebaserc` pointing to `energy-market-forecasting-lab` and a static Hosting configuration.
- Registered Firebase web app and local `.env.example` containing only public client configuration.
- Hosting preview-channel deployment from a pull request.
- Budget alerts and a written monthly cost ceiling before runtime APIs are enabled.

Acceptance:

- `make test` and frontend checks pass from a clean clone.
- `firebase use` reports the intended project.
- Preview URL works without deploying to production.
- No secret or downloaded private credential is committed.

## Milestone 1 — Data provenance and canonical dataset

Deliverables:

- Source registry with URLs, licence/terms notes, refresh cadence, units, and known revisions.
- Singapore demand and USEP ingestion adapters.
- Weather/calendar adapter.
- Canonical interval table in Parquet and DuckDB.
- Data-quality report and test fixtures.

Acceptance:

- At least two complete years if official availability permits.
- Duplicate, gap, unit, and schema tests are automated.
- One command rebuilds the dataset from documented inputs.
- All timestamps and trading periods reconcile.

## Milestone 2 — Honest baselines and exploratory report

Deliverables:

- Seasonal-naive demand and price baselines.
- Market and target behaviour notebook.
- Forecast issuance cutoff definition.
- Initial rolling backtest report.

Acceptance:

- No random train/test split.
- Results are reproducible from a fixed configuration.
- Notebook contains interpretation, not production logic.

## Milestone 3 — Candidate forecasting models

Deliverables:

- Demand quantile model.
- Robust price model and spike classifier.
- Feature-availability tests preventing leakage.
- Model selection report by aggregate and slice metrics.
- Model cards and limitations.

Acceptance:

- Candidate improvement is measured against baseline across multiple rolling folds.
- Prediction intervals have reported coverage.
- Worst periods are investigated, not hidden.
- If a candidate does not improve the baseline reliably, the baseline remains selected.

## Milestone 4 — Commercial decision layer

Deliverables:

- Parameterised hypothetical retail-portfolio simulator.
- Error-cost and P&L sensitivity outputs.
- Plain-English daily forecast note generated from deterministic templates.

Acceptance:

- All commercial assumptions are visible and editable.
- No proprietary-company implication.
- Results reconcile to unit-tested formulas.

## Milestone 5 — Employer-facing web product

Deliverables:

- Operations, performance, commercial impact, and methodology pages.
- Responsive, accessible charts.
- Data freshness and degradation states.
- Static versioned JSON artifacts.
- Firebase Hosting preview and production deployment.

Acceptance:

- First useful chart renders quickly on mobile and desktop.
- Keyboard navigation, contrast, labels, and chart alternatives pass review.
- Empty, stale, source-failure, and malformed-artifact states are tested.
- A reviewer can find methodology and source provenance in one click.

## Milestone 6 — Scheduled cloud operation and evidence

Deliverables:

- Containerised Cloud Run Job for ingestion, validation, training/backtesting on the chosen cadence, and daily inference.
- Cloud Scheduler triggers with explicit time zone, retry, and timeout policies.
- Cloud Storage buckets/paths for immutable source snapshots where permitted, Parquet data, model artifacts, reports, and forecasts.
- Firestore run registry and atomic latest-success pointer.
- Read-only Cloud Run API behind a Firebase Hosting rewrite.
- GitHub Actions for tests, container builds, preview deployments, and controlled releases.
- Publication protection: update the latest-success pointer only after artifact validation.
- Two-minute demo video, architecture diagram, and executive one-pager.
- GitHub release tagged `v1.0.0`.

Acceptance:

- One full unattended run succeeds.
- A deliberately broken source fixture prevents deployment.
- The previous valid deployment remains available.
- Re-running the same job is idempotent.
- API scales to zero, has a bounded maximum instance count, and returns cache headers.
- Repository README leads with result, decision value, evidence, and limitations.

## Milestone 7 — Production hardening

Deliverables:

- App Check or equivalent abuse controls for any non-public or compute-triggering endpoint.
- Alerting for failed schedules, stale data, schema change, cost anomaly, and API errors.
- Retention policies, shutdown procedure, and disaster-recovery test.
- Measured cold start, cached response latency, and monthly cost.

Acceptance:

- Failure alert reaches the configured owner.
- Rollback and last-known-good recovery are rehearsed.
- Monthly spend remains below the documented ceiling.

## Suggested issue sequence

1. Establish source terms and download feasibility.
2. Freeze interval/time-zone contract.
3. Build ingestion fixtures and validation.
4. Create canonical DuckDB/Parquet layer.
5. Implement baselines and rolling backtester.
6. Add demand candidate and quantiles.
7. Add price candidate and spike classifier.
8. Build commercial simulator.
9. Freeze JSON schemas.
10. Build dashboard pages.
11. Add preview-channel CI.
12. Add Cloud Run Job, Scheduler, immutable publication, and run registry.
13. Conduct accessibility, reliability, and narrative review.
14. Record demo and publish v1.0.0.
