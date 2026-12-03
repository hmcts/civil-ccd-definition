#!/bin/bash
set -e

export PLAYWRIGHT_PR_COMMAND="test:playwright:civil-service-pr:ci"
export PLAYWRIGHT_MASTER_COMMAND="test:playwright:civil-service-master:ci"

# On a civil-service PR that changes the CCD definitions, also run the @civil-ccd-pr tests in the same Playwright
# run (see playwright-run-civil-service-master-pr-smoke.sh). A pr_ft_pw_ label picks test groups from every test
# instead, and both projects would then run the same tests, so the extra project is left out.
if [ "${PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS:-false}" = "true" ]; then
  export PLAYWRIGHT_RUN_EXUI_AUTH_SETUP=true
  if [ -z "${PLAYWRIGHT_PR_FT_GROUPS:-}" ]; then
    echo "PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS=true: also running the civil-ccd-pr tests"
    export PLAYWRIGHT_PR_COMMAND="test:playwright:civil-service-and-civil-ccd-pr:ci"
  else
    echo "PLAYWRIGHT_RUN_CIVIL_CCD_PR_TESTS=true, but pr_ft_pw_ labels pick the tests: ${PLAYWRIGHT_PR_FT_GROUPS}"
  fi
fi

source "$(dirname "${BASH_SOURCE[0]}")/../civil-master-pr.sh"
