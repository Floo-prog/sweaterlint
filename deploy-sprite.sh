#!/bin/sh
# Run INSIDE the Sprite (or via fly sprites exec). Expects repo cloned at ~/sweaterlint
# and SPRITES_GITHUB_CONNECTION_ID set, or GH_TOKEN injected by the connector.
set -eu
cd "${1:-$HOME/sweaterlint}"
export PORT="${PORT:-8080}"
mkdir -p data
# Register as the Sprite's main http service if sprite-env exists (Sprites 2).
if command -v sprite-env >/dev/null 2>&1; then
  sprite-env service register http "$PORT" || true
  sprite-env connectors find github --json || true
fi
exec node src/server.js
