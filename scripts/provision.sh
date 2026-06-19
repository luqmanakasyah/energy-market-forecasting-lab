#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${GOOGLE_CLOUD_PROJECT:-energy-market-forecasting-lab}"
REGION="${REGION:-asia-southeast1}"
BUCKET="${ARTIFACT_BUCKET:-${PROJECT_ID}-artifacts}"
REPOSITORY="gridsight"
RUNTIME_SA="gridsight-runtime@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud config set project "$PROJECT_ID"
gcloud services enable \
  artifactregistry.googleapis.com run.googleapis.com cloudscheduler.googleapis.com \
  firestore.googleapis.com firebaserules.googleapis.com storage.googleapis.com \
  cloudbuild.googleapis.com iamcredentials.googleapis.com

gcloud artifacts repositories describe "$REPOSITORY" --location "$REGION" >/dev/null 2>&1 || \
  gcloud artifacts repositories create "$REPOSITORY" --repository-format docker --location "$REGION" --description "GridSight containers"

gcloud iam service-accounts describe "$RUNTIME_SA" >/dev/null 2>&1 || \
  gcloud iam service-accounts create gridsight-runtime --display-name "GridSight runtime"

for role in roles/datastore.user roles/storage.objectAdmin roles/logging.logWriter roles/run.invoker; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:${RUNTIME_SA}" --role "$role" --condition=None >/dev/null
done

if ! gcloud storage buckets describe "gs://${BUCKET}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET}" --location "$REGION" --uniform-bucket-level-access
fi
gcloud storage buckets update "gs://${BUCKET}" --lifecycle-file infrastructure/storage-lifecycle.json

if ! gcloud firestore databases describe --database='(default)' >/dev/null 2>&1; then
  gcloud firestore databases create --database='(default)' --location="$REGION" --type=firestore-native
fi

echo "Provisioned base resources in ${PROJECT_ID}."
