#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${GOOGLE_CLOUD_PROJECT:-energy-market-forecasting-lab}"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
POOL="github"
PROVIDER="gridsight"
REPOSITORY="luqmanakasyah/energy-market-forecasting-lab"
DEPLOY_SA="gridsight-deploy@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud iam workload-identity-pools describe "$POOL" --project "$PROJECT_ID" --location global >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools create "$POOL" --project "$PROJECT_ID" --location global --display-name "GitHub Actions"

gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global --workload-identity-pool "$POOL" >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
    --project "$PROJECT_ID" --location global --workload-identity-pool "$POOL" \
    --display-name "GridSight GitHub" --issuer-uri "https://token.actions.githubusercontent.com" \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
    --attribute-condition "assertion.repository=='${REPOSITORY}'"

gcloud iam service-accounts describe "$DEPLOY_SA" --project "$PROJECT_ID" >/dev/null 2>&1 || \
  gcloud iam service-accounts create gridsight-deploy --project "$PROJECT_ID" --display-name "GridSight GitHub deploy"

for role in \
  roles/run.admin roles/artifactregistry.admin roles/cloudbuild.builds.editor \
  roles/iam.serviceAccountUser roles/firebasehosting.admin roles/firebaserules.admin \
  roles/datastore.indexAdmin roles/cloudscheduler.admin roles/storage.admin; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:${DEPLOY_SA}" --role "$role" --condition=None >/dev/null
done

gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository/${REPOSITORY}" >/dev/null

PROVIDER_NAME="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/providers/${PROVIDER}"
gh secret set GCP_WORKLOAD_IDENTITY_PROVIDER --repo "$REPOSITORY" --body "$PROVIDER_NAME"
gh secret set GCP_DEPLOY_SERVICE_ACCOUNT --repo "$REPOSITORY" --body "$DEPLOY_SA"

echo "Configured GitHub OIDC for ${REPOSITORY}."
