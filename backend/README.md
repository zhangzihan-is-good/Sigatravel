# Shared backend

Cloudflare Worker ES module + D1. The production deployment uses ChatGPT Sites to provision the D1 binding and apply the five ordered schema migrations.

Production API base is configured in the repository root `config.js`. It is public and contains no credentials. GitHub Pages serves the frontend, while this backend persists shared records.

## API

- `GET /health`: database connectivity.
- `GET /api/progress`: shared visited place IDs and UTC timestamps.
- `POST /api/progress` with `{ "placeId": "ID_FROM_THE_PLAN" }`: idempotently mark a known static or saved custom place. There is no public delete/reset operation.
- `GET /api/places`: shared custom places.
- `GET /api/search?q=NAME&type=restaurant|attraction`: manual Singapore place-name lookup; returns named candidates, source links and geographic day recommendations.
- `POST /api/places` with `{ "searchResultId": "SERVER_RESULT_ID", "kind": "restaurant", "dayNumber": 4, "afterPlaceId": null }`: save a verified lookup result. `afterPlaceId` can anchor it to a place in the selected day; null appends it.

## Tests

Requires Node.js with `node:sqlite` (Node 24 in the authoring environment):

```sh
node tests/api.test.mjs
```

Tests apply real SQL migrations to an in-memory SQLite database and stub the external search provider. They do not alter production visits.

## Deploy / maintain

Keep the Worker in `worker/index.js`, migration files in `drizzle/`, and declare a D1 binding named `DB`. Apply the ordered schema migrations before serving requests. For Sites, copy the declaration in `hosting.example.json` to the project `.openai/hosting.json` with the correct project ID; build the Worker to `dist/server/index.js` and package via the supported Sites source workflow. No runtime secrets are required for the current anonymous shared workflow.

Do not commit runtime database contents or source repository credentials. Existing migrations are immutable; append new files for schema changes.

## Search usage

The default provider is Photon / OpenStreetMap. Search is initiated only by an explicit user submission, cached for seven days and serialized across instances with a D1 lock plus a cooldown. It is intended for low-volume manual trip planning, not bulk place harvesting. See https://github.com/komoot/photon#demo-server . The optional `GEOCODER_SEARCH_URL` runtime environment variable can switch to a compatible HTTPS Photon instance without a frontend release.

Recommendations compare geographic distance and insertion detour against the current day routes. They do not assert real traffic times, opening hours or ticket availability. All returned coordinates are WGS-84. Public browser CORS access is restricted to `https://zhangzihan-is-good.github.io` and the API's own origin.
