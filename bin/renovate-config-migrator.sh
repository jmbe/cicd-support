#!/usr/bin/env bash

# Run from a temporary directory, so that neither devEngines in package.json (npx would stop with
# EBADDEVENGINES) nor the trustPolicy in pnpm-workspace.yaml applies to installing renovate
config="$PWD/renovate.json5"

# If there are config changes, the json will be prefixed with a couple of spaces
output=$(cd "$(mktemp --directory)" && pnpm dlx --package renovate@latest renovate-config-validator --no-global "$config" | grep "^    ")

if [ -n "$output" ]; then
  # Wrap output with {} (missing in log output) and separate old and new config
  echo "{$output}" | jq .newConfig > newConfig.tmp.json5
  echo "{$output}" | jq .oldConfig > oldConfig.tmp.json5

  meld oldConfig.tmp.json5 newConfig.tmp.json5
else
  echo
  echo "*** Migration appears complete"
fi
