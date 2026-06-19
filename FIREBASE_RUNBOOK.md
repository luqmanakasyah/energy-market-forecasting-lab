# Firebase Runbook

## Verified project facts

```text
Project ID: energy-market-forecasting-lab
Display name: Energy Market Forecasting Lab
Project state: ACTIVE
Default Hosting site: energy-market-forecasting-lab
Default URL: https://energy-market-forecasting-lab.web.app
Registered Firebase web app: GridSight Web (1:10504362908:web:d1d2589fb43b8a13e64659)
Billing: Blaze, verified 18 June 2026
Firebase CLI observed: 15.17.0
Cloud Run API: gridsight-api, asia-southeast1
Cloud Run job: gridsight-forecast
Cloud Scheduler: gridsight-daily-forecast, 18:15 Asia/Singapore
Artifact bucket: energy-market-forecasting-lab-artifacts
Budget guardrail: SGD 25 monthly, alerts at 50%, 90%, and 100%
```

## Initialisation policy

Run interactive initialisation only after the repository scaffold exists, so the CLI does not create an accidental framework layout.

Proposed commands:

```bash
firebase login:list
firebase projects:list
firebase use --add
firebase apps:create WEB "Energy Market Forecasting Lab Web" --project energy-market-forecasting-lab
firebase init hosting
firebase emulators:start --only hosting
```

During `firebase init hosting`:

- select the existing project;
- use the frontend build directory, expected `app/dist`;
- configure as a single-page app;
- do not overwrite an existing index file;
- do not enable experimental framework-aware Hosting.

The generated `.firebaserc` should use aliases rather than embedding deployment logic in shell scripts:

```json
{
  "projects": {
    "default": "energy-market-forecasting-lab"
  }
}
```

## Proposed Hosting configuration

```json
{
  "hosting": {
    "public": "app/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{"source": "**", "destination": "/index.html"}],
    "headers": [
      {
        "source": "/artifacts/**",
        "headers": [{"key": "Cache-Control", "value": "public,max-age=300"}]
      },
      {
        "source": "**/*.@(js|css)",
        "headers": [{"key": "Cache-Control", "value": "public,max-age=31536000,immutable"}]
      }
    ]
  }
}
```

Validate the exact syntax against the CLI-generated configuration during implementation.

## Preview and production deployment

Local:

```bash
npm --prefix app run build
firebase emulators:start --only hosting --project energy-market-forecasting-lab
```

Preview:

```bash
firebase hosting:channel:deploy review --expires 7d --project energy-market-forecasting-lab
```

Production:

```bash
firebase deploy --only hosting --project energy-market-forecasting-lab
```

Production deployment requirements:

- tests and build pass;
- JSON schemas validate;
- forecast freshness policy passes or intentionally publishes a visible stale state;
- Git commit SHA is embedded in deployment metadata;
- deployment is attached to a tagged release for v1.0.

## GitHub authentication

Prefer Firebase CLI workload identity federation or another short-lived credential path supported at implementation time. Do not commit service-account keys. If a temporary CI token is used during prototyping, store it as a GitHub secret, scope it tightly, rotate it, and replace it before public launch.

## Firebase web configuration

Firebase browser configuration identifies the project but is not a server secret. Register the web app and keep client configuration in environment variables for deployment consistency. Never place third-party paid API secrets in `VITE_*` variables because they are shipped to the browser.

## Blaze runtime enablement checklist

Before enabling runtime resources:

- create budget notifications and a written monthly ceiling;
- choose `asia-southeast1` where supported and appropriate for Singapore users;
- cap Cloud Run maximum instances;
- set job timeout and retry policy;
- define Cloud Storage lifecycle deletion;
- configure App Check before exposing write or compute-heavy endpoints;
- keep training asynchronous;
- document how to disable Scheduler, Run, and public rewrites.

App Hosting is not necessary because the selected dashboard is a static React/Vite application. If the product later needs Next.js server rendering, App Hosting should replace—not duplicate—the static frontend deployment path.

## Selected deployment split

- `firebase` CLI: register the web app; initialise and deploy Hosting; manage preview channels; deploy Firestore rules/indexes if used.
- `gcloud` CLI or declarative infrastructure: enable APIs; create Artifact Registry; build/deploy the Cloud Run API and Job; create Scheduler triggers; configure service accounts, Cloud Storage, logs, and alerts.
- GitHub Actions: run tests, build images, deploy previews, and perform controlled releases using short-lived identity.

Do not use a scheduled HTTP Cloud Function as a wrapper around model training. Cloud Run Jobs better express bounded, asynchronous Python workloads and prevent training from being coupled to request timeouts.

## Rollback

- Firebase Hosting retains release history; roll back to the last known-good release in the Firebase console or documented CLI workflow.
- Forecast artifacts are immutable by run ID.
- Never overwrite the prior artifact until the new artifact passes validation.
- Preserve a tested fallback build containing the last successful forecast and a stale-data banner.

## Operational checks

Daily automation should record:

- source fetch status and row counts;
- latest source interval and revision;
- validation warnings/errors;
- selected model versions;
- forecast interval count;
- baseline/candidate health checks;
- artifact checksum;
- Hosting release ID and URL;
- stale/degraded/fresh state.
