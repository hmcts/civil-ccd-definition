#!/bin/bash
set -e

export PLAYWRIGHT_SETUP_COMMAND="test:playwright:setup:civil-service:ci"
export PLAYWRIGHT_SMOKE_COMMAND="test:playwright:civil-service-master-pr-smoke:ci"

# civil-service's Jenkinsfile_CNP sets PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS=true on a PR that changes the CCD
# definitions. The PR then also runs this repo's own PR checks, @civil-ccd-master-pr-smoke here and @civil-ccd-pr
# in playwright-run-civil-service-master-pr-tests.sh, in the same Playwright run as civil-service's, so they
# share its workers. Those are UI journeys, so the setup is the civil-ccd one, which also logs the ExUI users in.
if [ "${PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS:-false}" = "true" ]; then
  echo "PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS=true: also running the civil-ccd-master-pr-smoke tests"
  export PLAYWRIGHT_RUN_EXUI_AUTH_SETUP=true
  export PLAYWRIGHT_SETUP_COMMAND="test:playwright:setup:civil-ccd:ci"
  export PLAYWRIGHT_SMOKE_COMMAND="test:playwright:civil-service-and-civil-ccd-master-pr-smoke:ci"
fi

source "$(dirname "${BASH_SOURCE[0]}")/../civil-master-pr-smoke.sh"
