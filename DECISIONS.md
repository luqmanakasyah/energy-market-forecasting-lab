# Architecture Decision Log

## ADR-001 — Static Hosting first

Status: accepted.

Decision: deploy the dashboard as a static React/Vite application on Firebase Hosting.

Reason: the dashboard does not need server rendering. Static Hosting is fast, simple, cacheable, and supports preview channels and rollback. Python services remain independently deployable.

## ADR-002 — Cloud Run Jobs own operational forecasting

Status: accepted.

Decision: ingestion, validation, training/backtesting, and forecast generation run in containerised Cloud Run Jobs triggered by Cloud Scheduler. GitHub Actions owns CI/CD.

Reason: production scheduling should be independent of repository automation, and forecasting work should be asynchronous, bounded, reproducible, and observable.

Risk: billed resources can drift in cost. Mitigation: budget alerts, maximum instances, timeouts, lifecycle rules, efficient model cadence, and a tested static/GitHub Actions fallback.

## ADR-003 — Firestore is not the time-series warehouse

Status: accepted.

Decision: use Parquet and DuckDB during the MVP; use Cloud Storage plus an analytical engine if the project grows. Firestore may later hold small run summaries.

Reason: half-hourly analytical history, rolling feature generation, and backtests are a poor fit for a document database.

## ADR-004 — Singapore before Australia

Status: accepted.

Decision: make the Singapore demand and USEP case excellent before adding an Australian NEM region.

Reason: it aligns most directly with the prospective employer and keeps market conventions and narrative coherent.

## ADR-005 — Baselines are product features

Status: accepted.

Decision: display baseline performance in the dashboard, not only in a notebook.

Reason: model ownership requires proving incremental value and knowing when to fall back.

## ADR-006 — Commercial outputs are illustrative

Status: accepted.

Decision: use user-controlled hypothetical portfolio and cost assumptions.

Reason: no Flo portfolio, trading, hedge, customer, or P&L data is available. Transparency is more impressive than fabricated specificity.

## ADR-007 — No generative narrative in v1

Status: accepted.

Decision: generate the daily market note from deterministic, testable templates.

Reason: model outputs and thresholds should directly support every statement. An LLM adds cost and grounding risk without proving the core forecasting capability.

## Open gates

1. Confirm official source automation and redistribution terms.
2. Decide whether historical snapshots may be committed publicly.
3. Choose the exact forecast issuance cutoff based on source availability.
4. Confirm GitHub repository owner/name before configuring deployment.
5. Select weather source after checking historical forecast availability; realised weather alone cannot support an honest day-ahead backtest.
6. Define the price-spike threshold from market distribution and commercial relevance rather than an arbitrary round number.
7. Set monthly budget ceiling, alert recipients, and workload region before provisioning runtime resources.
