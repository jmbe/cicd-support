#!/usr/bin/env bash

# Delegate to node implementation if node can be found
if [ -x "$(command -v node)" ]; then
    node $(dirname $0)/install-npm-packages.ts
    exit $?
fi

# Fall back to legacy script implementation if node cannot be found
{
    find . -not \( -path "*/node_modules/*" -prune -o -path "*/node/*" -prune \) -a \( -name yarn.lock -o -name package.json \)
} | grep --invert-match /node_modules/ \
  | grep --invert-match /node/ \
  | xargs dirname \
  | uniq \
  | xargs -I % bash -c "{ pushd %; yarn $*; popd;  }"
