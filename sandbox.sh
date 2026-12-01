#!/bin/bash

echo "env vars seeding"

# Load from .env file if it exists
ENV_FILE="$(dirname "${BASH_SOURCE[0]}")/.env"
if [ -f "$ENV_FILE" ]; then
    set -a; source "$ENV_FILE"; set +a
fi

# Verify required vars are set
: "${GHCR_USERNAME:?GHCR_USERNAME not set}"
: "${BANKING_PG_PASS:?BANKING_PG_PASS not set}"
: "${BANKING_JWT_KEY:?BANKING_JWT_KEY not set}"
: "${AWS_ACCESS_KEY_ID:?AWS_ACCESS_KEY_ID not set}"
: "${AWS_SECRET_ACCESS_KEY:?AWS_SECRET_ACCESS_KEY not set}"

echo "AWS Sandbox creds exported successfully"