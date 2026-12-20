# Shared backend

Cloudflare Worker ES module + D1. The production deployment uses ChatGPT Sites to provision the D1 binding and apply the ten ordered schema migrations.

Production API base is configured in the repository root `config.js`. It is public and contains no credentials. The Worker serves the independent web interface and persists shared records; this repository retains the frontend and backend sources.

## API

- `GET /health`: database connectivity.
- `GET /api/progress`: an authoritative snapshot of shared visited place IDs, UTC timestamps, and a monotonically increasing `revision`.
- `POST /api/progress` with `{ "placeId": "ID_FROM_THE_PLAN" }`: idempotently mark a known static or saved custom place; returns the updated revision.
- `DELETE /api/progress` with `{ "placeId": "ID_FROM_THE_PLAN" }`: idempotently cancel that single visit and return the updated revision. Other marks remain unchanged. There is no bulk reset operation.
- `GET /api/places`: shared custom places.
- `GET /api/search?q=NAME&type=restaurant|attraction`: manual Singapore place-name lookup; returns named candidates, source links and geographic day recommendations.
- `POST /api/places` with `{ "searchResultId": "SERVER_RESULT_ID", "kind": "restaurant", "dayNumber": 4, "afterPlaceId": null }`: save a verified lookup result. `afterPlaceId` can anchor it to a place in the selected day; null appends it.

## Tests

Requires Node.js with `node:sqlite` (Node 24 in the authoring environment):

```sh
node tests/api.test.mjs
```

Tests apply real SQL migrations to an in-memory SQLite database and stub the external search provider. They cover marking, cancelling, custom places, revision updates and transaction rollback. They do not alter production visits.

## Deploy / maintain

Keep the Worker in `worker/index.js`, migration files in `drizzle/`, and declare a D1 binding named `DB`. Apply the ordered schema migrations before serving requests. For Sites, copy the declaration in `hosting.example.json` to the project `.openai/hosting.json` with the correct project ID; build the Worker to `dist/server/index.js` and package via the supported Sites source workflow. No runtime secrets are required for the current anonymous shared workflow.

Do not commit runtime database contents or source repository credentials. Existing migrations are immutable; append new files for schema changes.

## Search usage

Name search first checks an embedded Singapore OpenStreetMap catalog. Only searches without a local match may use the Photon / OpenStreetMap backup. External lookup is initiated only by an explicit user submission, cached for seven days and serialized across instances with a D1 lock plus a cooldown. It is intended for low-volume manual trip planning, not bulk place harvesting. See https://github.com/komoot/photon#demo-server . The optional `GEOCODER_SEARCH_URL` runtime environment variable can switch the backup to a compatible HTTPS Photon instance without a frontend release. A local catalog snapshot and its attribution are included in `data/`; the same records are embedded in the Worker so common searches do not depend on an external service.

Recommendations compare geographic distance and insertion detour against the current day routes. They do not assert real traffic times, opening hours or ticket availability. All returned coordinates are WGS-84. Public browser CORS access is restricted to `https://zhangzihan-is-good.github.io` and the API's own origin.

## Updating the catalog

Decompress `data/catalog.json.gz` to JSON, update it from appropriately bounded public OSM data, then run `node tests/embed-catalog.mjs ../trip.json PATH_TO_CATALOG_JSON`. Commit the updated Worker, compressed dataset and snapshot metadata together. The embedding command also refreshes the route plan and static place aliases from `trip.json`. The database migrations do not seed shared progress. Historical migration `0006_twenty_day_plan.sql` extended saved-place validation to Day 20 and moved existing airport-day additions from Day 19 to Day 20. Migration `0008_airport_first_pass_days.sql` now moves the airport to Day 1 and groups the Mandai visits on Days 6–8; saved custom places follow their original days while place IDs, insertion anchors and visit timestamps stay unchanged. Derived search recommendations are cleared, and any existing progress revision advances once so clients refresh their snapshots.

Migration `0009_lau_pa_sat_dinner.sql` moves saved Day 5 places anchored to Lau Pa Sat, including their Day 5 descendants, to its new Day 3 dinner. Other saved places stay on their chosen days. Place IDs, insertion anchors and visit timestamps remain unchanged; derived search recommendations are cleared and an existing progress revision advances once.

## Shared progress synchronization

Visit mutations and their revision updates commit in a single transaction. The frontend treats progress reads as full snapshots, ignores stale revisions, and refreshes all day completion states after a change. A day is blue only while all its mapped places are marked; cancelling any of them removes the blue state. Saved custom restaurants and attractions both count toward that day’s shared completion.
