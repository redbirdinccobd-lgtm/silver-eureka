#!/usr/bin/env bash
set -euo pipefail

# Redbird International — Always-Active Google Cloud Run Deployment Script
# Usage:
#   export GEMINI_API_KEY="your-key"
#   ./deploy-cloudrun.sh [GCP_PROJECT_ID] [REGION]

PROJECT_ID="${1:-redbird-astra}"
REGION="${2:-asia-southeast1}"
SERVICE_NAME="redbird-international"

echo "Deploying ${SERVICE_NAME} to Google Cloud Run (Always-On)..."
echo "Project: ${PROJECT_ID} | Region: ${REGION}"

gcloud config set project "${PROJECT_ID}"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

ENV_VARS="NODE_ENV=production"
if [ -n "${GEMINI_API_KEY:-}" ]; then
  ENV_VARS="${ENV_VARS},GEMINI_API_KEY=${GEMINI_API_KEY}"
fi
if [ -n "${SMTP_HOST:-}" ]; then
  ENV_VARS="${ENV_VARS},SMTP_HOST=${SMTP_HOST},SMTP_PORT=${SMTP_PORT:-587},SMTP_USER=${SMTP_USER:-},SMTP_PASS=${SMTP_PASS:-},SMTP_FROM=${SMTP_FROM:-export@redbird-international.com}"
fi

gcloud run deploy "${SERVICE_NAME}" \
  --source . \
  --region "${REGION}" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 1 \
  --max-instances 10 \
  --cpu 1 \
  --memory 1Gi \
  --no-cpu-throttling \
  --cpu-boost \
  --timeout 300 \
  --set-env-vars "${ENV_VARS}"

echo "Deployment complete. Live Always-On URL:"
gcloud run services describe "${SERVICE_NAME}" --region "${REGION}" --format="value(status.url)"
