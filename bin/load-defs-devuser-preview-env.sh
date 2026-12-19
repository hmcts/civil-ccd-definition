echo "Importing CCD definitions"
echo "Loading Environment Variables"
source ./bin/variables/load-dev-user-preview-environment-variables.sh

# The definitions come from civil-service: the branch, tag or pr-N given, or master.
./bin/pull-ccd-definitions-from-source-of-truth.sh "${1:-master}"
./bin/build-release-ccd-definition.sh preview
ccdDefinitionFilePath="$(pwd)/build/ccd-release-config/civil-ccd-preview.xlsx"
./bin/shared/ccd-import-definition.sh ${ccdDefinitionFilePath}

echo "Defs loaded for devuser-preview environment."
