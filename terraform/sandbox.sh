#!/bin/bash

echo "env vars seeding"

# Load from .env file if it exists
if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
fi

# Verify required vars are set
: "${GHCR_USERNAME:?GHCR_USERNAME not set}"
: "${BANKING_PG_PASS:?BANKING_PG_PASS not set}"
: "${BANKING_JWT_KEY:?BANKING_JWT_KEY not set}"
: "${AWS_ACCESS_KEY_ID:?AWS_ACCESS_KEY_ID not set}"
: "${AWS_SECRET_ACCESS_KEY:?AWS_SECRET_ACCESS_KEY not set}"

echo "AWS Sandbox creds exported successfully"