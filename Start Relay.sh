#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  echo 'Install Node.js LTS from https://nodejs.org and reopen Start Relay.'
  read -r -p 'Press Return to close.'
  exit 1
fi
node launch.js || read -r -p 'Press Return to close.'
