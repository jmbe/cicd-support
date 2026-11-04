#! /usr/bin/env bash

# Delegate to node implementation if node can be found
if [ -x "$(command -v node)" ]; then
    node $(dirname $0)/exec-for-package-matches.ts "$@"
    exit $?
fi

# Fall back to legacy script implementation if node cannot be found
if [ ! -x "$(command -v ack)" ]; then
    echo "Cannot find ack - install it first" >&2
    exit 1
fi

if [ -z "$2" ]; then
    echo "Usage: $(basename $0) package command-to-execute..."
    echo
    echo "Examples:"
    echo
    echo "  $(basename $0) @angular/cli yarn run ng update @angular/cli --allow-dirty"
    # Note that package @angular/cli is intended in the next sample, to support running ng
    echo "  $(basename $0) @angular/cli \"yarn && yarn run ng update @angular/core --allow-dirty --force\""
    # Sample for major Angular upgrades, e.g. 9 -> 10
    echo "  $(basename $0) @angular/cli \"yarn && yarn run ng update @angular/core @angular/cli --allow-dirty --force\""
    # Take care to quote properly when the command line to run uses pipes
    echo "  $(basename $0) @angular-devkit/build-angular \"cat package.json | jq '.resolutions.typescript = \\\"3.8.3\\\"' | sponge package.json && yarn\""
    # Sample selective resolution, keyname must be quoted
    echo "  $(basename $0) @angular-devkit/build-angular \"cat package.json | jq '.resolutions.\\\"@angular-devkit/**/typescript\\\" = \\\"3.8.3\\\"' | sponge package.json && yarn\""
    echo "  $(basename $0) eslint \"pwd && yarn && yarn run eslint --fix\""
    echo
    exit 1
fi

package=$1
shift
cmd=$*

echo $package
echo $cmd

{
    ack --type-set pj:match:package\.json --pj $package --files-with-matches
} | xargs dirname | xargs -I % bash -c "{ pushd %; $cmd; popd; }"
