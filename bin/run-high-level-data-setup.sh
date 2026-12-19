#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <environment>" >&2
  exit 2
fi

# civil-service owns the Civil CCD definitions and imports them into AAT, prod, demo, perftest and ithc.
# This repo only imports into its own preview stacks (the staging stack is imported from Jenkinsfile_CNP).
if [[ "$1" != "preview" ]]; then
  echo "Not importing into $1: civil-service imports the Civil CCD definitions there. This repo imports only into its own preview stacks." >&2
  exit 1
fi

gradle_args=(--no-daemon)
if [[ -n "${BEFTA_GRADLE_INIT_SCRIPT:-}" ]]; then
  gradle_args+=(--init-script "$BEFTA_GRADLE_INIT_SCRIPT")
fi

exec ./gradlew "${gradle_args[@]}" highLevelDataSetup "--args=$1"
