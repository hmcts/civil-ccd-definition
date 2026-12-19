camundaBranch=${1:-master}
dmnBranch=${2:-master}
waStandaloneBranch=${3:-master}

echo "Loading Environment Variables"
source ./bin/variables/load-dev-user-preview-environment-variables.sh
echo "Importing Roles to the CCD pod"
./bin/shared/add-roles.sh
./bin/shared/add-org-roles-to-users.sh
echo "Importing CCD definitions"
# The definitions come from civil-service, at the same ref as the BPMNs (master by default).
./bin/pull-ccd-definitions-from-source-of-truth.sh "${camundaBranch}"
./bin/build-release-ccd-definition.sh preview
civilCcdDefinitionFilePath="$(pwd)/build/ccd-release-config/civil-ccd-preview.xlsx"
./bin/shared/ccd-import-definition.sh ${civilCcdDefinitionFilePath}
civilGaCcdDefinitionFilePath="$(pwd)/build/ccd-release-config/civil-ga-ccd-preview.xlsx"
./bin/shared/ccd-import-definition.sh ${civilGaCcdDefinitionFilePath}
rm -rf $(pwd)/build/ccd-release-config

echo "Importing Camunda definitions"
./bin/pull-latest-camunda-files.sh ${camundaBranch}
./bin/pull-latest-camunda-wa-files.sh ${waStandaloneBranch}
./bin/pull-latest-dmn-files.sh ${dmnBranch}
rm -rf $(pwd)/camunda

echo "ENV variables set for devuser-preview environment."
echo "XUI_URL: $XUI_WEBAPP_URL"
