#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${GOOGLE_CLOUD_PROJECT:-energy-market-forecasting-lab}"
REGION="${REGION:-asia-southeast1}"
BUCKET="${ARTIFACT_BUCKET:-${PROJECT_ID}-artifacts}"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/gridsight/app:$(git rev-parse --short HEAD 2>/dev/null || echo local)"
RUNTIME_SA="gridsight-runtime@${PROJECT_ID}.iam.gserviceaccount.com"
PYTHON_BIN="python3"
if [[ -x .venv311/bin/python ]]; then
  PYTHON_BIN=".venv311/bin/python"
elif [[ -x .venv/bin/python ]]; then
  PYTHON_BIN=".venv/bin/python"
fi

npm run check
"$PYTHON_BIN" -m pytest
npm run build

gcloud builds submit --project "$PROJECT_ID" --suppress-logs --tag "$IMAGE" .

gcloud run deploy gridsight-api \
  --project "$PROJECT_ID" --region "$REGION" --image "$IMAGE" --platform managed \
  --service-account "$RUNTIME_SA" --allow-unauthenticated --max-instances 3 --min-instances 0 \
  --memory 1Gi --cpu 1 --timeout 60 --set-env-vars "ARTIFACT_BUCKET=${BUCKET},GOOGLE_CLOUD_PROJECT=${PROJECT_ID}"

if gcloud run jobs describe gridsight-forecast --project "$PROJECT_ID" --region "$REGION" >/dev/null 2>&1; then
  gcloud run jobs update gridsight-forecast --project "$PROJECT_ID" --region "$REGION" --image "$IMAGE" \
    --service-account "$RUNTIME_SA" --memory 2Gi --cpu 2 --task-timeout 30m --max-retries 1 \
    --set-env-vars "ARTIFACT_BUCKET=${BUCKET},GOOGLE_CLOUD_PROJECT=${PROJECT_ID},PUBLISH_CLOUD=true,DATA_DIR=/tmp/gridsight/data,LOCAL_ARTIFACT_DIR=/tmp/gridsight/artifacts,PUBLIC_ARTIFACT_DIR=/tmp/gridsight/public" \
    --command python --args=-m,gridsight.pipeline
else
  gcloud run jobs create gridsight-forecast --project "$PROJECT_ID" --region "$REGION" --image "$IMAGE" \
    --service-account "$RUNTIME_SA" --memory 2Gi --cpu 2 --task-timeout 30m --max-retries 1 \
    --set-env-vars "ARTIFACT_BUCKET=${BUCKET},GOOGLE_CLOUD_PROJECT=${PROJECT_ID},PUBLISH_CLOUD=true,DATA_DIR=/tmp/gridsight/data,LOCAL_ARTIFACT_DIR=/tmp/gridsight/artifacts,PUBLIC_ARTIFACT_DIR=/tmp/gridsight/public" \
    --command python --args=-m,gridsight.pipeline
fi

JOB_URI="https://${REGION}-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/${PROJECT_ID}/jobs/gridsight-forecast:run"
if gcloud scheduler jobs describe gridsight-daily-forecast --project "$PROJECT_ID" --location "$REGION" >/dev/null 2>&1; then
  gcloud scheduler jobs update http gridsight-daily-forecast --project "$PROJECT_ID" --location "$REGION" \
    --schedule "15 18 * * *" --time-zone "Asia/Singapore" --uri "$JOB_URI" --http-method POST \
    --oauth-service-account-email "$RUNTIME_SA" --oauth-token-scope "https://www.googleapis.com/auth/cloud-platform"
else
  gcloud scheduler jobs create http gridsight-daily-forecast --project "$PROJECT_ID" --location "$REGION" \
    --schedule "15 18 * * *" --time-zone "Asia/Singapore" --uri "$JOB_URI" --http-method POST \
    --oauth-service-account-email "$RUNTIME_SA" --oauth-token-scope "https://www.googleapis.com/auth/cloud-platform"
fi

firebase deploy --project "$PROJECT_ID" --only firestore:rules,firestore:indexes,hosting
echo "Deployment complete: https://${PROJECT_ID}.web.app"
