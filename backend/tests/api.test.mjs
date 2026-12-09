import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { testing, recommendDay } from '../worker/index.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://zhangzihan-is-good.github.io';
const sqlite = new DatabaseSync(':memory:');
for (const name of readdirSync(resolve(root, 'drizzle')).filter(name => name.endsWith('.sql')).sort()) sqlite.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
const db = { prepare(sql) {
  const statement = sqlite.prepare(sql); let values = [];
  return { bind(...items) { values = items; return this; },
    async all() { return { results: statement.all(...values) }; },
    async first() { return statement.get(...values) || null; },
    async run() { const result = statement.run(...values); return { success: true, meta: { changes: Number(result.changes) } }; } };
} };
const environment = { DB: db };
function req(path, body, origin = ORIGIN, method) {
  return new Request('https://sigatravel-progress.example.test' + path, {
    method: method || (body === undefined ? 'GET' : 'POST'), headers: { 'Origin': origin, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
}
async function api(path, body, origin, method) {
  const result = await worker.fetch(req(path, body, origin, method), environment);
  return { status: result.status, headers: result.headers, body: result.status === 204 ? null : await result.json() };
}
const passed = [];
async function test(name, fn) { await fn(); passed.push(name); }
let now = 1800000000000;
const realNow = Date.now, realFetch = globalThis.fetch;
Date.now = () => now;
let geocoderCalls = 0, lastUrl, lastHeaders;
const feature = (id, name, lng = 103.849, lat = 1.296, kind = 'museum') => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] },
  properties: { name, osm_type: 'N', osm_id: id, countrycode: 'SG', country: 'Singapore', city: 'Singapore', osm_key: kind === 'restaurant' ? 'amenity' : 'tourism', osm_value: kind } });
globalThis.fetch = async (url, options) => {
  geocoderCalls++; lastUrl = new URL(url); lastHeaders = options.headers;
  const dining = lastUrl.searchParams.get('q').includes('Cafe');
  return new Response(JSON.stringify({ type: 'FeatureCollection', features: [feature(dining ? 987654322 : 987654321, lastUrl.searchParams.get('q'), 103.849, 1.296, dining ? 'cafe' : 'museum')] }), { headers: { 'Content-Type': 'application/json' } });
};
try {
  await test('all five real SQLite migrations apply and no rows are seeded', async () => {
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type='table'").get().c, 5);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM visits').get().c, 0);
  });
  await test('initial progress is empty and the static allowlist is exactly 71 places', async () => {
    const result = await api('/api/progress'); assert.equal(result.status, 200); assert.equal(result.body.totalPlaces, 71); assert.deepEqual(result.body.visited, []);
    assert.equal(result.headers.get('cache-control'), 'no-store');
  });
  let firstTimestamp;
  await test('marking is persisted, idempotent and keeps its first timestamp', async () => {
    const first = await api('/api/progress', { placeId: 'fort_canning' }); assert.equal(first.status, 200); assert.equal(first.body.alreadyVisited, false); firstTimestamp = first.body.visitedAt;
    const again = await api('/api/progress', { placeId: 'fort_canning' }); assert.equal(again.body.alreadyVisited, true); assert.equal(again.body.visitedAt, firstTimestamp);
    const read = await api('/api/progress'); assert.deepEqual(read.body.visited, [{ placeId: 'fort_canning', visitedAt: firstTimestamp }]);
  });
  await test('unknown identifiers, reset payloads and oversized requests are refused', async () => {
    assert.equal((await api('/api/progress', { placeId: 'made_up' })).status, 404);
    assert.equal((await api('/api/progress', { placeId: 'fort_canning', reset: true })).status, 400);
    assert.equal((await api('/api/progress', 'x'.repeat(3000))).status, 413);
    assert.equal((await api('/api/progress', '{broken')).status, 400);
    assert.equal((await api('/api/progress', undefined, undefined, 'DELETE')).status, 405);
  });
  await test('CORS allows GitHub origin and self origin, never credentials or an unrelated origin', async () => {
    assert.equal((await api('/api/progress')).headers.get('access-control-allow-origin'), ORIGIN);
    assert.equal((await api('/api/progress')).headers.get('access-control-allow-credentials'), null);
    assert.equal((await api('/api/progress', undefined, 'https://evil.example')).status, 403);
    assert.equal((await api('/api/progress', undefined, 'https://sigatravel-progress.example.test')).status, 200);
    assert.equal((await api('/api/progress', undefined, ORIGIN, 'OPTIONS')).status, 204);
  });
  await test('Photon parser rejects foreign, malformed and swapped coordinates', async () => {
    assert.equal(testing.normalizePhoton(feature(1, 'foreign', 13.4, 52.5)), null);
    const foreign = feature(2, 'Malaysia'); foreign.properties.countrycode = 'MY'; assert.equal(testing.normalizePhoton(foreign), null);
    assert.equal(testing.normalizePhoton({}), null);
    assert.equal(testing.normalizePhoton(feature(3, 'valid')).osmType, 'node');
  });
  await test('geographic recommendation correctly chooses the airport day for a nearby point', async () => {
    const rec = recommendDay({ lat: 1.3603, lng: 103.9897 }, 'attraction');
    assert.equal(rec.suggestedDay, 19); assert.ok(rec.distanceKm < 1); assert.match(rec.matchReason, /地理位置/);
  });
  let attractionResult, restaurantResult;
  await test('manual Photon query is Singapore-bounded, identified, cached and recommended', async () => {
    const result = await api('/api/search?q=Tiny%20Museum&type=attraction'); assert.equal(result.status, 200);
    assert.equal(geocoderCalls, 1); assert.equal(result.body.cached, false); assert.equal(result.body.results.length, 1);
    assert.equal(lastUrl.origin, 'https://photon.komoot.io'); assert.equal(lastUrl.searchParams.get('countrycode'), 'SG'); assert.equal(lastUrl.searchParams.get('limit'), '5');
    assert.equal(lastUrl.searchParams.get('bbox'), '103.55,1.15,104.15,1.50'); assert.equal(lastHeaders['User-Agent'], 'Sigatravel/1.0 (+https://github.com/zhangzihan-is-good/Sigatravel)');
    attractionResult = result.body.results[0]; assert.ok(attractionResult.id.startsWith('sr_')); assert.ok(attractionResult.suggestedDay >= 1 && attractionResult.suggestedDay <= 19);
  });
  await test('cache avoids another upstream request even during cooldown; different query is limited', async () => {
    const cached = await api('/api/search?q=Tiny%20Museum&type=attraction'); assert.equal(cached.body.cached, true); assert.equal(geocoderCalls, 1);
    const limited = await api('/api/search?q=Another%20Museum&type=attraction'); assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '2'); assert.equal(geocoderCalls, 1);
  });
  await test('dining search accepts a cafe and shares the same global cooldown', async () => {
    now += 1200; const result = await api('/api/search?q=Tiny%20Cafe&type=restaurant'); assert.equal(result.status, 200);
    assert.equal(lastUrl.searchParams.get('osm_tag'), null); assert.equal(geocoderCalls, 2); restaurantResult = result.body.results[0];
    assert.equal(restaurantResult.kind, 'restaurant');
  });
  let added;
  await test('only cached trusted results can be added to a valid day and predecessor', async () => {
    const result = await api('/api/places', { searchResultId: attractionResult.id, kind: 'attraction', dayNumber: attractionResult.suggestedDay, afterPlaceId: attractionResult.afterPlaceId });
    assert.equal(result.status, 200); added = result.body.place; assert.equal(added.id, 'custom_node_987654321');
    assert.equal(added.lat, attractionResult.lat); assert.equal(added.lng, attractionResult.lng); assert.equal(added.dayNumber, attractionResult.suggestedDay);
    assert.equal((await api('/api/places')).body.places.length, 1);
    assert.equal((await api('/api/places', { searchResultId: 'sr_unknown', kind: 'attraction', dayNumber: 1, afterPlaceId: null })).status, 404);
    assert.equal((await api('/api/places', { searchResultId: attractionResult.id, kind: 'restaurant', dayNumber: 1 })).status, 400);
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: 99 })).status, 400);
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: 1, afterPlaceId: 'jewel' })).status, 400);
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: 1, lat: 2 })).status, 400);
  });
  await test('custom addition is idempotent and can be marked across separate reads', async () => {
    const repeat = await api('/api/places', { searchResultId: attractionResult.id, kind: 'attraction', dayNumber: 1, afterPlaceId: null });
    assert.equal(repeat.body.alreadyAdded, true); assert.equal(repeat.body.place.dayNumber, added.dayNumber);
    const marked = await api('/api/progress', { placeId: added.id }); assert.equal(marked.status, 200);
    const read = await api('/api/progress'); assert.equal(read.body.totalPlaces, 72); assert.equal(read.body.visited.length, 2);
  });
  await test('query validation rejects empty/oversized/type-invalid searches before upstream calls', async () => {
    assert.equal((await api('/api/search?q=x')).status, 400); assert.equal((await api('/api/search?q=' + 'x'.repeat(101))).status, 400);
    assert.equal((await api('/api/search?q=museum&type=anything')).status, 400); assert.equal(geocoderCalls, 2);
  });
  await test('concurrent uncached requests cannot both reach upstream', async () => {
    now += 1200; let release; const pending = new Promise(resolve => { release = resolve; });
    globalThis.fetch = async () => { geocoderCalls++; await pending; return new Response(JSON.stringify({ features: [] }), { headers: { 'Content-Type': 'application/json' } }); };
    const first = api('/api/search?q=Concurrent%20one&type=attraction');
    await new Promise(resolve => setTimeout(resolve, 10));
    const second = await api('/api/search?q=Concurrent%20two&type=attraction'); assert.equal(second.status, 429);
    release(); assert.equal((await first).status, 200); assert.equal(geocoderCalls, 3);
  });
  await test('database errors are readable and database-unavailable health is not falsely successful', async () => {
    const result = await worker.fetch(req('/health'), {}); assert.equal(result.status, 503); assert.equal((await result.json()).code, 'database_unavailable');
  });
  console.log(JSON.stringify({ passed: passed.length, tests: passed, sqlite: 'real in-memory SQLite via node:sqlite', upstream: 'stubbed; no production writes' }, null, 2));
} finally { globalThis.fetch = realFetch; Date.now = realNow; sqlite.close(); }
