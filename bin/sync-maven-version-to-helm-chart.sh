#! /usr/bin/env bash

# Syncs the revision in .mvn/maven.config to a Helm chart. Contrary to bump-helm-chart-version.sh, it does not
# assume a YY.MM version for the current month.
#
# What gets replaced:
# - version in Chart.yaml, set to the revision, with .0 appended to a MAJOR.MINOR revision (26.11 -> 26.11.0)
# - the version in image repositories of the form <ref slug>-<version>/<image name>, on repository: lines in the
#   chart directory (develop-26.10/app -> develop-26.11/app)

maven_config=.mvn/maven.config

function read_revision() {
    if [ ! -f "$maven_config" ]; then
        echo "Could not find $maven_config in $(pwd)" >&2
        return 1
    fi

    revision=$(sed --quiet 's/^-Drevision=//p' "$maven_config" | tr --delete '\r')
    if [ -z "$revision" ]; then
        echo "Could not find -Drevision in $maven_config" >&2
        return 1
    fi

    echo "$revision"
}

function replace_version() {
    # Image repositories are <ref slug>-<version>/<image name>, so replace the version before the last slash, only
    # on repository lines. Requiring a dot in the version keeps e.g. team-2/<image name> intact.
    line='^[[:space:]]*repository:'
    version='-[0-9]+(\.[0-9]+)+/([^/]*)$'

    grep "$line.*$version" "$1" --recursive --extended-regexp --files-with-matches | while IFS= read -r f
    do
    echo "Replacing version in $f..."
    sed --in-place --regexp-extended "/$line/s#$version#-$revision/\2#" "$f"
    done

}


function bump_chart() {
    chart="$1/Chart.yaml"
    if [ ! -f "$chart" ]; then
        echo "Could not find Chart.yaml in $1"
        exit 1
    fi

    # Chart versions must be SemVer, so complete a MAJOR.MINOR revision with a patch version
    next=$revision
    if [[ "$revision" =~ ^[0-9]+\.[0-9]+$ ]]; then
        next=$revision.0
    fi

    echo "Bumping version in $chart to $next..."
    sed --in-place s/^version:.*/"version: $next"/ "$chart"

}

if [ -z "$1" ]; then
    echo "Usage:"
    echo "    $(basename $0) DIRECTORY                 Where DIRECTORY contains Chart.yaml"
    echo
    echo "Run from the project root containing $maven_config."
    exit 1
else
    revision=$(read_revision) || exit 1

    bump_chart "$1"
    replace_version "$1"

    git -C "$1" status
fi
