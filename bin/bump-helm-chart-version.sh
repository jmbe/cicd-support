#! /usr/bin/env bash

function replace_version() {

    next=$(date +%y.%m)

    if [ -z "$1" ]; then
        echo "Must provide path"
        return 1
    fi

    # Image repositories are <ref slug>-<version>/<image name>, so replace the version before the last slash, only
    # on repository lines, whatever the branch. Requiring a dot in the version keeps e.g. team-2/<image name> intact.
    line='^[[:space:]]*repository:'
    version='-[0-9]+(\.[0-9]+)+/([^/]*)$'

    grep "$line.*$version" "$1" --recursive --extended-regexp --files-with-matches | while IFS= read -r f
    do
    echo "Replacing version in $f..."
    sed --in-place --regexp-extended "/$line/s#$version#-$next/\2#" "$f"
    done

}


function bump_chart() {
    chart="$1/Chart.yaml"
    if [ ! -f "$chart" ]; then
        echo "Could not find Chart.yaml in $1"
        exit 1
    fi

    next=$(date +%y.%-m.0)

    echo "Bumping version in $chart..."
    sed --in-place s/version:.*/"version: $next"/ "$chart"

}

if [ -z "$1" ]; then
    echo "Usage:"
    echo "    $(basename $0) DIRECTORY                 Where DIRECTORY contains Chart.yaml"
    exit 1
else
    bump_chart "$1"
    replace_version "$1"

    pushd $1
    git status
    popd
fi
