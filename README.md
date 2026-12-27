# 🧶 SweaterLint

A gloriously tacky **personal agent that lives on a Fly.io Sprite** and knits your
GitHub activity into an ugly holiday sweater — one patterned row per repo, a roast
for each, a tackiness score, and a gift list of repos that need love.

Built for **Fly.io Hack-mas 2026** (Ugliest Sweater Award angle, Grand Prize eligible).

## How it meets the rules
- **Runs on a Sprite:** zero-dependency Node 20+ app; the Sprite's persistent disk
  holds the agent's memory (`data/memory.json`, last 50 knittings).
- **Uses a Sprites connector:** GitHub, via the Sprites gateway
  (`http://sprite.internal/v1/gateway/github/<connection_id>/user/repos`).
  No token ever enters the Sprite — the gateway attaches the credential.
  See https://docs.fly.io/sprites/concepts/connectors
- **AI-built:** yes, openly — Hack-mas says "Use any AI tools you like."

## Run locally (demo data, clearly labelled)
```sh
npm test
npm start          # http://localhost:8080  ·  /api/sweater  ·  /healthz
```

## Run on a Sprite
```sh
# inside the Sprite, after adding the GitHub connector in the Fly dashboard
# (org → Connectors → Add connection → GitHub OAuth → grant this Sprite access)
export SPRITES_GITHUB_CONNECTION_ID="<connection_id>"  # or GITHUB_CONNECTOR_GATEWAY=<full gateway base>
npm start
```
Make the Sprite URL public for the demo link, per the submission form.

## Honest notes
- Without `GITHUB_CONNECTOR_GATEWAY` the app serves labelled demo repos so the
  demo never fakes live data.
- No secrets in this repo. The connector holds the GitHub credential.
