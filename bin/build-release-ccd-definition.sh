#!/bin/bash

set -eu

# Builds the Civil and GA CCD definition spreadsheets for this repo's own stacks: its PR previews, its AAT
# staging stack and a local or dev-user preview. The definitions are civil-service's: copy them into
# ccd-definition/ first with ./bin/pull-ccd-definitions-from-source-of-truth.sh [civil-service ref], as
# Jenkinsfile_CNP does. civil-service builds and imports AAT, prod, demo, perftest and ithc itself.
#
# The exclusions match civil-service's ccd-definition/exclusions.json for the same environments. If that file
# changes for preview, local or staging, change this script to match.

environment=${1:-}
activateShutter=${2:-false}

if [ "${environment}" == preview ]; then
   excludedFilenamePatterns="-e *-prod.json"
elif [ "${environment}" == local ]; then
  # upload doesn't currently work with this command due to CUI files
  excludedFilenamePatterns="-e *-prod.json"
elif [ "${environment}" == staging ]; then
  excludedFilenamePatterns="-e UserProfile.json,*-nonprod.json,*-testing*.json"
else
  echo "ERROR: unsupported environment '${environment}'. Use preview, local or staging."
  echo "       civil-service builds and imports the definitions for AAT, prod, demo, perftest and ithc."
  exit 1
fi

# deciding which enviornment should be excluded for unshuttered/shuttered
if [ "$activateShutter" = true ] ; then
  echo "We are activating shuttered file for $environment"
  excludedFilenamePatterns="${excludedFilenamePatterns},AuthorisationCaseType-unshuttered.json"
  echo "${excludedFilenamePatterns}"
else
  echo "We are activating unshuttered file for $environment"
  excludedFilenamePatterns="${excludedFilenamePatterns},AuthorisationCaseType-shuttered.json"
  echo "${excludedFilenamePatterns}"
fi


root_dir=$(realpath $(dirname ${0})/..)
civil_config_dir=${root_dir}/ccd-definition/civil
civil_ga_config_dir=${root_dir}/ccd-definition/generalapplication
build_dir=${root_dir}/build/ccd-release-config
civil_release_definition_output_file=${build_dir}/civil-ccd-${environment}.xlsx
civil_ga_release_definition_output_file=${build_dir}/civil-ga-ccd-${environment}.xlsx

for config_dir in "${civil_config_dir}" "${civil_ga_config_dir}"; do
  if [ ! -d "${config_dir}" ]; then
    echo "ERROR: ${config_dir} is missing. The CCD definitions live in civil-service: copy them in first with"
    echo "       ./bin/pull-ccd-definitions-from-source-of-truth.sh [civil-service branch, tag or pr-N]"
    exit 1
  fi
done

mkdir -p ${build_dir}

# build the ccd definition files for civil and generalapplication
${root_dir}/bin/shared/process-definition.sh ${civil_config_dir} ${civil_release_definition_output_file} "${excludedFilenamePatterns}"
${root_dir}/bin/shared/process-definition.sh ${civil_ga_config_dir} ${civil_ga_release_definition_output_file} "${excludedFilenamePatterns}"
