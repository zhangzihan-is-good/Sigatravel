import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { testing, recommendDay } from '../worker/index.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://zhangzihan-is-good.github.io';
const expectedStatic = Object.keys(testing.PLAN.places).length;
const planDays = new Set(testing.PLAN.days.map(day => day.dayNumber));
const airportDay = testing.PLAN.days.find(day => day.placeIds.includes('jewel')).dayNumber;
const nonAirportDay = testing.PLAN.days.find(day => day.dayNumber !== airportDay).dayNumber;
const migrationNames = readdirSync(resolve(root, 'drizzle')).filter(name => name.endsWith('.sql')).sort();
const sqlite = new DatabaseSync(':memory:');
for (const name of migrationNames) sqlite.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
const db = { async batch(statements) {
  sqlite.exec('BEGIN IMMEDIATE');
  try {
    const results = statements.map(statement => statement.batchResult());
    sqlite.exec('COMMIT');
    return results;
  } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
}, prepare(sql) {
  const statement = sqlite.prepare(sql); let values = [];
  return { bind(...items) { values = items; return this; },
    async all() { return { results: statement.all(...values) }; },
    async first() { return statement.get(...values) || null; },
    async run() { const result = statement.run(...values); return { success: true, meta: { changes: Number(result.changes) } }; },
    batchResult() {
      const results = statement.all(...values);
      const changes = /^\s*SELECT\b/i.test(sql) ? 0 : Number(sqlite.prepare('SELECT changes() AS c').get().c);
      return { success: true, results, meta: { changes } };
    } };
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
  await test('all ordered real SQLite migrations apply and no visit rows are seeded', async () => {
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type='table'").get().c, 6);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM visits').get().c, 0);
  });
  await test('initial progress is empty and the static allowlist matches the current itinerary', async () => {
    const result = await api('/api/progress'); assert.equal(result.status, 200); assert.equal(result.body.totalPlaces, expectedStatic); assert.deepEqual(result.body.visited, []);
    assert.equal(result.headers.get('cache-control'), 'no-store'); assert.equal(result.body.revision, 0);
    assert.deepEqual([...planDays], Array.from({ length: 19 }, (_, index) => index + 1));
    const firstDay = testing.PLAN.days[0];
    for (const placeId of ['jewel', 'slide_t3', 'east_coast', 'katong', 'joo_chiat', 'eminent_frog_porridge']) assert.ok(firstDay.placeIds.includes(placeId), placeId + ' stays in the combined first day');
    const orderedAnchors = ['jewel', 'sheng_siong_649486', 'ya_kun_vivocity', 'tai_wah_hong_lim', 'fort_canning', 'tiong_bahru_yong_tao_hu', 'singapore_zoo', 'rainforest_east', 'springleaf_prata_garden', 'botanic_gardens', 'jurong_lake_gardens', 'custom_way_478355767', 'artscience_museum', 'kranji_rail_entry', 'kent_ridge', 'macritchie_start', 'haw_par_villa', 'bukit_timah_visitor', 'bishan'];
    assert.deepEqual(testing.PLAN.days.map(day => day.placeIds[0]), orderedAnchors);
    assert.deepEqual(['singapore_zoo', 'rainforest_east', 'bird_paradise'].map(id => testing.PLAN.days.find(day => day.placeIds.includes(id)).dayNumber), [7, 8, 9]);
  });
  await test('the twenty-day migration preserves saved places, visits and revision while moving the old airport day', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0006_twenty_day_plan.sql';
      assert.ok(migrationNames.includes(migration), 'the appended twenty-day migration is present');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const timestamp = '2026-12-09T01:02:03.000Z';
      insert.run('custom_node_81234001', 'Saved airport cafe', 1.36, 103.99, 'restaurant', 19, 'jewel', 'https://www.openstreetmap.org/node/81234001', 'node', '81234001', timestamp);
      insert.run('custom_node_81234002', 'Saved Orchard cafe', 1.30, 103.83, 'restaurant', 6, 'orchard', 'https://www.openstreetmap.org/node/81234002', 'node', '81234002', timestamp);
      fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run('fort_canning', timestamp);
      fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run('custom_node_81234001', timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(17, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('old_day_cache', '{}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('old_result', 'old_day_cache', 'restaurant', '{}', now + 100000, timestamp);
      const saved = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.throws(() => insert.run('custom_node_81234003', 'Too early for Day 20', 1.36, 103.99, 'restaurant', 20, 'jewel', 'https://www.openstreetmap.org/node/81234003', 'node', '81234003', timestamp), /CHECK constraint failed/);
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      assert.deepEqual(fixture.prepare('SELECT * FROM custom_places ORDER BY id').all().map(row => ({ ...row })), saved.map(row => ({ ...row, day_number: row.day_number === 19 ? 20 : row.day_number })));
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      assert.deepEqual(fixture.prepare('SELECT * FROM progress_state').get(), revision);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_cache').get().c, 0);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_results').get().c, 0);
      fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run('custom_node_81234003', 'New Day 20 cafe', 1.36, 103.99, 'restaurant', 20, 'jewel', 'https://www.openstreetmap.org/node/81234003', 'node', '81234003', timestamp);
      assert.equal(fixture.prepare('SELECT day_number FROM custom_places WHERE id = ?').get('custom_node_81234003').day_number, 20);
    } finally { fixture.close(); }
  });
  await test('curating candidates removes only requested entries and preserves formalized visits and unrelated saved places', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0007_curated_places.sql';
      assert.ok(migrationNames.includes(migration), 'the precise curated-place migration is present');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const timestamp = '2026-12-14T01:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const rows = [
        ['custom_relation_10231144', 'Gardens by the Bay', 1.2810099, 103.8649045, 'attraction', 8, 'supertree_grove', 'https://www.openstreetmap.org/relation/10231144', 'relation', '10231144', timestamp],
        ['custom_node_6815349305', 'Ya Kun Family Cafe', 1.3077713, 103.8199417, 'restaurant', 6, 'orchid_garden', 'https://www.openstreetmap.org/node/6815349305', 'node', '6815349305', timestamp],
        ['custom_way_45098520', 'Lau Pa Sat', 1.2806123, 103.8504767, 'restaurant', 4, 'buddha_tooth', 'https://www.openstreetmap.org/way/45098520', 'way', '45098520', timestamp],
        ['custom_way_478355767', 'Skyline Luge Sentosa', 1.2550506, 103.8173489, 'attraction', 16, 'siloso_beach', 'https://www.openstreetmap.org/way/478355767', 'way', '478355767', timestamp],
        ['custom_node_91234001', 'Unrelated food stop', 1.2805, 103.8504, 'restaurant', 4, 'custom_way_45098520', 'https://www.openstreetmap.org/node/91234001', 'node', '91234001', timestamp],
        ['custom_way_91234002', 'Unrelated Sentosa stop', 1.255, 103.817, 'attraction', 16, 'custom_way_478355767', 'https://www.openstreetmap.org/way/91234002', 'way', '91234002', timestamp],
      ];
      for (const row of rows) insert.run(...row);
      for (const [index, row] of rows.entries()) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(row[0], `2026-12-14T01:0${index}:00.000Z`);
      fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run('fort_canning', timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(20, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('old_curated_plan', '{}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('old_curated_result', 'old_curated_plan', 'restaurant', '{}', now + 100000, timestamp);
      const expectedPlaces = fixture.prepare('SELECT * FROM custom_places WHERE id IN (?, ?) ORDER BY id').all('custom_node_91234001', 'custom_way_91234002');
      const expectedVisits = fixture.prepare('SELECT * FROM visits WHERE place_id NOT IN (?, ?) ORDER BY place_id').all('custom_relation_10231144', 'custom_node_6815349305');
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      assert.deepEqual(fixture.prepare('SELECT * FROM custom_places ORDER BY id').all(), expectedPlaces);
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), expectedVisits);
      assert.equal(fixture.prepare('SELECT after_place_id FROM custom_places WHERE id = ?').get('custom_node_91234001').after_place_id, 'custom_way_45098520');
      assert.equal(fixture.prepare('SELECT after_place_id FROM custom_places WHERE id = ?').get('custom_way_91234002').after_place_id, 'custom_way_478355767');
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 21); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_cache').get().c, 0);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_results').get().c, 0);
    } finally { fixture.close(); }
  });
  await test('airport-first day migration moves all saved days and preserves visits, chained anchors and other saved fields', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0008_airport_first_pass_days.sql';
      assert.ok(migrationNames.includes(migration), 'the airport-first migration is appended');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const originalDaysByNewDay = [20, 1, 2, 3, 4, 5, 9, 13, 19, 6, 7, 8, 10, 11, 12, 14, 15, 16, 17, 18];
      const newDayByOld = new Map(originalDaysByNewDay.map((oldDay, index) => [oldDay, index + 1]));
      const originalAnchors = ['fort_canning', 'marina_south_pier', 'jurong_lake_gardens', 'tai_wah_hong_lim', 'singapore_zoo', 'botanic_gardens', 'kranji_rail_entry', 'artscience_museum', 'rainforest_east', 'kent_ridge', 'ya_kun_vivocity', 'macritchie_start', 'bird_paradise', 'haw_par_villa', 'bukit_timah_visitor', 'oceanarium', 'bishan', 'east_coast_east_reference', 'ntu_hive', 'jewel'];
      const timestamp = '2026-12-15T01:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      for (let oldDay = 1; oldDay <= 20; oldDay++) {
        const nodeId = String(93000000 + oldDay), wayId = String(94000000 + oldDay), savedId = 'custom_node_' + nodeId;
        insert.run(savedId, 'Saved restaurant on original day ' + oldDay, 1.25 + oldDay / 1000, 103.8 + oldDay / 1000, 'restaurant', oldDay, originalAnchors[oldDay - 1], 'https://www.openstreetmap.org/node/' + nodeId, 'node', nodeId, timestamp);
        insert.run('custom_way_' + wayId, 'Chained stop on original day ' + oldDay, 1.26 + oldDay / 1000, 103.81 + oldDay / 1000, 'attraction', oldDay, savedId, 'https://www.openstreetmap.org/way/' + wayId, 'way', wayId, `2026-12-15T01:03:${String(oldDay).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(savedId, `2026-12-15T02:00:${String(oldDay).padStart(2, '0')}.000Z`);
      }
      for (const placeId of ['jewel', 'fort_canning', 'custom_way_478355767']) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(placeId, timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(37, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('old_day_order', '{"suggestedDay":20}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('old_day_result', 'old_day_order', 'restaurant', '{"suggestedDay":20}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: newDayByOld.get(row.day_number) })));
      assert.equal(after.length, 40, 'every original day and its chained stop survive');
      assert.equal(new Set(after.map(row => row.day_number)).size, 20, 'the remap remains a bijection');
      for (let oldDay = 1; oldDay <= 20; oldDay++) {
        const first = after.find(row => row.id === 'custom_node_' + (93000000 + oldDay));
        const chained = after.find(row => row.id === 'custom_way_' + (94000000 + oldDay));
        assert.equal(first.after_place_id, originalAnchors[oldDay - 1]);
        assert.equal(chained.after_place_id, first.id); assert.equal(chained.day_number, first.day_number);
      }
      assert.equal(after.find(row => row.after_place_id === 'jewel').day_number, 1);
      assert.deepEqual(['singapore_zoo', 'rainforest_east', 'bird_paradise'].map(anchor => after.find(row => row.after_place_id === anchor).day_number), [6, 7, 8]);
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 38); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_cache').get().c, 0);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_results').get().c, 0);
    } finally { fixture.close(); }
  });
  await test('airport-first day migration leaves a fresh database without seeded visits, saved places or progress state', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0008_airport_first_pass_days.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM progress_state').get().c, 0);
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      for (const table of ['visits', 'custom_places', 'progress_state']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0, table + ' remains empty');
    } finally { fixture.close(); }
  });
  await test('Lau Pa Sat dinner migration moves only its Day 5 saved descendants and preserves all visit records', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0009_lau_pa_sat_dinner.sql';
      assert.ok(migrationNames.includes(migration), 'the dinner migration is appended');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const timestamp = '2026-12-19T01:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const saved = [
        ['custom_node_95000001', 5, 'custom_way_45098520'],
        ['custom_node_95000002', 5, 'custom_node_95000001'],
        ['custom_node_95000003', 5, 'custom_node_95000002'],
        ['custom_node_95000004', 5, 'custom_way_45098520'],
        ['custom_node_95000005', 5, 'tai_wah_hong_lim'],
        ['custom_node_95000006', 5, 'custom_node_95000005'],
        ['custom_node_95000007', 6, 'custom_way_45098520'],
        ['custom_node_95000008', 5, 'custom_node_95000007'],
        ['custom_node_95000009', 3, 'custom_way_45098520'],
        ['custom_node_95000010', 5, 'custom_node_95000011'],
        ['custom_node_95000011', 5, 'custom_node_95000010'],
        ['custom_node_95000012', 5, null],
      ];
      for (const [index, [id, day, anchor]] of saved.entries()) {
        const osmId = id.slice('custom_node_'.length);
        insert.run(id, 'Saved dinner fixture ' + index, 1.28 + index / 10000, 103.85 + index / 10000, index % 2 ? 'attraction' : 'restaurant', day, anchor, 'https://www.openstreetmap.org/node/' + osmId, 'node', osmId, `2026-12-19T01:03:${String(index).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(id, `2026-12-19T02:00:${String(index).padStart(2, '0')}.000Z`);
      }
      for (const placeId of ['custom_way_45098520', 'tai_wah_hong_lim', 'jewel']) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(placeId, timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(41, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('old_lau_pa_sat_lunch', '{"suggestedDay":5}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('old_lau_pa_sat_result', 'old_lau_pa_sat_lunch', 'restaurant', '{"suggestedDay":5}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const movedIds = new Set(saved.slice(0, 4).map(([id]) => id));
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: movedIds.has(row.id) ? 3 : row.day_number })));
      assert.equal(after.filter(row => movedIds.has(row.id)).length, 4, 'both direct additions and the deep chain move with dinner');
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits, 'static and custom timestamps remain intact');
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 42); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_cache').get().c, 0);
      assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM search_results').get().c, 0);
    } finally { fixture.close(); }
  });
  await test('Lau Pa Sat dinner migration does not seed places, visits or progress state in an empty database', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      const migration = '0009_lau_pa_sat_dinner.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      for (const table of ['custom_places', 'visits', 'progress_state']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0, table + ' remains empty');
    } finally { fixture.close(); }
  });
  await test('nineteen-day order merges both first-day routes and preserves all saved places, chains and visit timestamps', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0010_nineteen_day_order.sql';
      assert.ok(migrationNames.includes(migration), 'the nineteen-day order migration is appended');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const newDayByOld = new Map([[1, 1], [2, 5], [3, 7], [4, 8], [5, 9], [6, 10], [7, 11], [8, 12], [9, 2], [10, 13], [11, 14], [12, 6], [13, 15], [14, 3], [15, 16], [16, 17], [17, 18], [18, 4], [19, 19], [20, 1]]);
      const originalAnchors = ['jewel', 'fort_canning', 'custom_way_45098520', 'jurong_lake_gardens', 'tai_wah_hong_lim', 'singapore_zoo', 'rainforest_east', 'bird_paradise', 'sheng_siong_649486', 'orchard', 'kranji_rail_entry', 'artscience_museum', 'kent_ridge', 'universal_studios', 'macritchie_start', 'tiong_bahru_yong_tao_hu', 'bukit_timah_visitor', 'custom_way_478355767', 'bishan', 'eminent_frog_porridge'];
      const timestamp = '2026-12-26T01:02:03.000Z';
      const insertSql = 'INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
      const insert = fixture.prepare(insertSql);
      for (let oldDay = 1; oldDay <= 20; oldDay++) {
        const nodeId = String(96000000 + oldDay), wayId = String(97000000 + oldDay), savedId = 'custom_node_' + nodeId;
        insert.run(savedId, 'Saved restaurant on old day ' + oldDay, 1.25 + oldDay / 1000, 103.8 + oldDay / 1000, 'restaurant', oldDay, originalAnchors[oldDay - 1], 'https://www.openstreetmap.org/node/' + nodeId, 'node', nodeId, timestamp);
        insert.run('custom_way_' + wayId, 'Chained stop on old day ' + oldDay, 1.26 + oldDay / 1000, 103.81 + oldDay / 1000, 'attraction', oldDay, savedId, 'https://www.openstreetmap.org/way/' + wayId, 'way', wayId, `2026-12-26T01:03:${String(oldDay).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(savedId, `2026-12-26T02:00:${String(oldDay).padStart(2, '0')}.000Z`);
      }
      insert.run('custom_relation_98000001', 'Deep chained airport stop', 1.36, 103.99, 'attraction', 1, 'custom_way_97000001', 'https://www.openstreetmap.org/relation/98000001', 'relation', '98000001', timestamp);
      insert.run('custom_node_98000002', 'Unanchored East Coast stop', 1.30, 103.92, 'restaurant', 20, null, 'https://www.openstreetmap.org/node/98000002', 'node', '98000002', timestamp);
      for (const placeId of ['jewel', 'eminent_frog_porridge', 'fort_canning', 'custom_relation_98000001']) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(placeId, timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(53, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('old_twenty_day_order', '{"suggestedDay":20}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('old_twenty_day_result', 'old_twenty_day_order', 'restaurant', '{"suggestedDay":20}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const columns = fixture.prepare('PRAGMA table_info(custom_places)').all();
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: newDayByOld.get(row.day_number) })));
      assert.equal(after.length, 42, 'every old day, chained row and unanchored row survives');
      assert.equal(new Set(after.map(row => row.day_number)).size, 19, 'only the requested two days merge');
      assert.equal(after.filter(row => row.day_number === 1).length, 6, 'saved airport and East Coast rows now share Day 1');
      for (let oldDay = 1; oldDay <= 20; oldDay++) {
        const first = after.find(row => row.id === 'custom_node_' + (96000000 + oldDay));
        const chained = after.find(row => row.id === 'custom_way_' + (97000000 + oldDay));
        assert.equal(first.after_place_id, originalAnchors[oldDay - 1]);
        assert.equal(chained.after_place_id, first.id); assert.equal(chained.day_number, first.day_number);
      }
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      assert.deepEqual(fixture.prepare('PRAGMA table_info(custom_places)').all(), columns);
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      assert.equal(fixture.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      const indexes = fixture.prepare('PRAGMA index_list(custom_places)').all();
      assert.equal(indexes.length, 1); assert.equal(indexes[0].unique, 1); assert.equal(indexes[0].origin, 'pk');
      assert.equal(fixture.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type='table' AND name='custom_places_v3'").get().c, 0);
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 54); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      for (const table of ['search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0);
      const insertAfter = fixture.prepare(insertSql);
      const extraRow = ['custom_node_98000003', 'Invalid new Day 20 stop', 1.30, 103.92, 'restaurant', 20, null, 'https://www.openstreetmap.org/node/98000003', 'node', '98000003', timestamp];
      assert.throws(() => insertAfter.run(...extraRow), /CHECK constraint failed/);
      extraRow[5] = 0; assert.throws(() => insertAfter.run(...extraRow), /CHECK constraint failed/);
      extraRow[5] = 19; insertAfter.run(...extraRow);
      assert.equal(fixture.prepare('SELECT day_number FROM custom_places WHERE id = ?').get(extraRow[0]).day_number, 19);
      assert.throws(() => insertAfter.run(...extraRow), /UNIQUE constraint failed/);
    } finally { fixture.close(); }
  });
  await test('nineteen-day migration leaves an unused database unseeded and enforces the nineteen-day limit', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0010_nineteen_day_order.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      for (const table of ['custom_places', 'visits', 'progress_state', 'search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0, table + ' remains empty');
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      assert.throws(() => insert.run('custom_node_99000001', 'Invalid Day 20', 1.3, 103.9, 'restaurant', 20, null, 'https://www.openstreetmap.org/node/99000001', 'node', '99000001', '2026-12-26T00:00:00.000Z'), /CHECK constraint failed/);
    } finally { fixture.close(); }
  });
  await test('swap-and-shift migration moves all nineteen days once and retains chains, metadata and visits', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0011_swap_and_shift_days.sql';
      assert.ok(migrationNames.includes(migration), 'the swap-and-shift migration is appended');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const newDayByOld = new Map([[1, 1], [2, 2], [3, 3], [4, 12], [5, 5], [6, 13], [7, 7], [8, 11], [9, 4], [10, 8], [11, 9], [12, 10], [13, 6], [14, 14], [15, 15], [16, 16], [17, 17], [18, 18], [19, 19]]);
      const oldAnchors = ['jewel', 'sheng_siong_649486', 'ya_kun_vivocity', 'custom_way_478355767', 'fort_canning', 'artscience_museum', 'marina_south_pier', 'jurong_lake_gardens', 'tai_wah_hong_lim', 'singapore_zoo', 'rainforest_east', 'springleaf_prata_garden', 'botanic_gardens', 'kranji_rail_entry', 'kent_ridge', 'macritchie_start', 'haw_par_villa', 'bukit_timah_visitor', 'bishan'];
      const timestamp = '2026-12-23T01:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      for (let oldDay = 1; oldDay <= 19; oldDay++) {
        const nodeId = String(110000000 + oldDay), wayId = String(120000000 + oldDay), firstId = 'custom_node_' + nodeId;
        insert.run(firstId, 'Saved meal on preceding day ' + oldDay, 1.25 + oldDay / 1000, 103.8 + oldDay / 1000, 'restaurant', oldDay, oldAnchors[oldDay - 1], 'https://www.openstreetmap.org/node/' + nodeId, 'node', nodeId, timestamp);
        insert.run('custom_way_' + wayId, 'Chained stop on preceding day ' + oldDay, 1.26 + oldDay / 1000, 103.81 + oldDay / 1000, 'attraction', oldDay, firstId, 'https://www.openstreetmap.org/way/' + wayId, 'way', wayId, `2026-12-23T01:03:${String(oldDay).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(firstId, `2026-12-23T02:00:${String(oldDay).padStart(2, '0')}.000Z`);
      }
      insert.run('custom_relation_130000001', 'Deep chained Mandai stop', 1.405, 103.78, 'attraction', 12, 'custom_way_120000012', 'https://www.openstreetmap.org/relation/130000001', 'relation', '130000001', timestamp);
      insert.run('custom_node_130000002', 'Unanchored moved city stop', 1.30, 103.83, 'restaurant', 13, null, 'https://www.openstreetmap.org/node/130000002', 'node', '130000002', timestamp);
      for (const placeId of ['jewel', 'singapore_zoo', 'artscience_museum', 'custom_relation_130000001']) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(placeId, timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(73, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('preceding_day_order', '{"suggestedDay":12}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('preceding_day_result', 'preceding_day_order', 'restaurant', '{"suggestedDay":12}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const columns = fixture.prepare('PRAGMA table_info(custom_places)').all();
      const indexes = fixture.prepare('PRAGMA index_list(custom_places)').all();
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: newDayByOld.get(row.day_number) })));
      assert.equal(after.length, 40, 'every old day, both chain levels and the unanchored stop survive');
      assert.equal(new Set(after.map(row => row.day_number)).size, 19, 'the remap stays bijective');
      for (let oldDay = 1; oldDay <= 19; oldDay++) {
        const first = after.find(row => row.id === 'custom_node_' + (110000000 + oldDay));
        const chained = after.find(row => row.id === 'custom_way_' + (120000000 + oldDay));
        assert.equal(first.after_place_id, oldAnchors[oldDay - 1]);
        assert.equal(chained.after_place_id, first.id); assert.equal(chained.day_number, first.day_number);
      }
      assert.equal(after.find(row => row.id === 'custom_relation_130000001').day_number, 10);
      assert.equal(after.find(row => row.id === 'custom_relation_130000001').after_place_id, 'custom_way_120000012');
      assert.deepEqual(['singapore_zoo', 'rainforest_east', 'springleaf_prata_garden'].map(anchor => after.find(row => row.after_place_id === anchor).day_number), [8, 9, 10]);
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      assert.deepEqual(fixture.prepare('PRAGMA table_info(custom_places)').all(), columns);
      assert.deepEqual(fixture.prepare('PRAGMA index_list(custom_places)').all(), indexes);
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      assert.equal(fixture.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 74); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      for (const table of ['search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0);
    } finally { fixture.close(); }
  });
  await test('swap-and-shift migration leaves unused storage empty and keeps the nineteen-day constraint', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0011_swap_and_shift_days.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      for (const table of ['custom_places', 'visits', 'progress_state', 'search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0, table + ' remains empty');
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      assert.throws(() => insert.run('custom_node_130000003', 'Invalid Day 20', 1.3, 103.9, 'restaurant', 20, null, 'https://www.openstreetmap.org/node/130000003', 'node', '130000003', '2026-12-26T00:00:00.000Z'), /CHECK constraint failed/);
      assert.throws(() => insert.run('custom_node_130000004', 'Invalid Day 0', 1.3, 103.9, 'restaurant', 0, null, 'https://www.openstreetmap.org/node/130000004', 'node', '130000004', '2026-12-26T00:00:00.000Z'), /CHECK constraint failed/);
    } finally { fixture.close(); }
  });
  await test('block-shift migration moves the five-day cycle once while preserving every saved field, chain and visit', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0012_block_shift_days.sql';
      assert.ok(migrationNames.includes(migration), 'the one-day block-shift migration is appended');
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const newDayByOld = new Map(Array.from({ length: 19 }, (_, i) => [i + 1, i + 1]));
      for (const [oldDay, newDay] of [[6, 10], [7, 6], [8, 7], [9, 8], [10, 9]]) newDayByOld.set(oldDay, newDay);
      const oldAnchors = ['jewel', 'sheng_siong_649486', 'ya_kun_vivocity', 'tai_wah_hong_lim', 'fort_canning', 'botanic_gardens', 'marina_south_pier', 'singapore_zoo', 'rainforest_east', 'springleaf_prata_garden', 'jurong_lake_gardens', 'custom_way_478355767', 'artscience_museum', 'kranji_rail_entry', 'kent_ridge', 'macritchie_start', 'haw_par_villa', 'bukit_timah_visitor', 'bishan'];
      const timestamp = '2026-12-26T03:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      for (let oldDay = 1; oldDay <= 19; oldDay++) {
        const nodeId = String(140000000 + oldDay), wayId = String(150000000 + oldDay), firstId = 'custom_node_' + nodeId;
        insert.run(firstId, 'Saved stop before block move ' + oldDay, 1.25 + oldDay / 1000, 103.8 + oldDay / 1000, 'restaurant', oldDay, oldAnchors[oldDay - 1], 'https://www.openstreetmap.org/node/' + nodeId, 'node', nodeId, timestamp);
        insert.run('custom_way_' + wayId, 'Chained stop before block move ' + oldDay, 1.26 + oldDay / 1000, 103.81 + oldDay / 1000, 'attraction', oldDay, firstId, 'https://www.openstreetmap.org/way/' + wayId, 'way', wayId, `2026-12-26T03:03:${String(oldDay).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(firstId, `2026-12-26T04:00:${String(oldDay).padStart(2, '0')}.000Z`);
      }
      insert.run('custom_relation_160000001', 'Deep chained old Day 6 stop', 1.31, 103.82, 'attraction', 6, 'custom_way_150000006', 'https://www.openstreetmap.org/relation/160000001', 'relation', '160000001', timestamp);
      insert.run('custom_node_160000002', 'Unanchored old Day 10 stop', 1.405, 103.78, 'restaurant', 10, null, 'https://www.openstreetmap.org/node/160000002', 'node', '160000002', timestamp);
      for (const placeId of ['jewel', 'botanic_gardens', 'singapore_zoo', 'custom_relation_160000001']) fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(placeId, timestamp);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(83, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('before_one_day_shift', '{"suggestedDay":6}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('before_one_day_result', 'before_one_day_shift', 'restaurant', '{"suggestedDay":6}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const columns = fixture.prepare('PRAGMA table_info(custom_places)').all();
      const indexes = fixture.prepare('PRAGMA index_list(custom_places)').all();
      const schema = fixture.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name = 'custom_places' ORDER BY type, name").all();
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: newDayByOld.get(row.day_number) })));
      assert.equal(after.length, 40, 'all nineteen days plus deep and unanchored rows survive');
      assert.equal(new Set(after.map(row => row.day_number)).size, 19, 'the five-day cycle keeps all nineteen distinct days');
      for (let oldDay = 1; oldDay <= 19; oldDay++) {
        const first = after.find(row => row.id === 'custom_node_' + (140000000 + oldDay));
        const chained = after.find(row => row.id === 'custom_way_' + (150000000 + oldDay));
        assert.equal(first.after_place_id, oldAnchors[oldDay - 1]);
        assert.equal(chained.after_place_id, first.id); assert.equal(chained.day_number, first.day_number);
      }
      assert.equal(after.find(row => row.id === 'custom_relation_160000001').day_number, 10);
      assert.equal(after.find(row => row.id === 'custom_relation_160000001').after_place_id, 'custom_way_150000006');
      assert.equal(after.find(row => row.id === 'custom_node_160000002').day_number, 9);
      assert.deepEqual(['singapore_zoo', 'rainforest_east', 'springleaf_prata_garden'].map(anchor => after.find(row => row.after_place_id === anchor).day_number), [7, 8, 9]);
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      assert.deepEqual(fixture.prepare('PRAGMA table_info(custom_places)').all(), columns);
      assert.deepEqual(fixture.prepare('PRAGMA index_list(custom_places)').all(), indexes);
      assert.deepEqual(fixture.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name = 'custom_places' ORDER BY type, name").all(), schema);
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      assert.equal(fixture.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 84); assert.notEqual(revision.updated_at, timestamp);
      assert.match(revision.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      for (const table of ['search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0);
    } finally { fixture.close(); }
  });
  await test('block-shift migration leaves unused storage unseeded and keeps the existing day constraints', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0012_block_shift_days.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      for (const table of ['custom_places', 'visits', 'progress_state', 'search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0, table + ' remains empty');
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      assert.equal(fixture.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      assert.throws(() => insert.run('custom_node_160000003', 'Invalid Day 20', 1.3, 103.9, 'restaurant', 20, null, 'https://www.openstreetmap.org/node/160000003', 'node', '160000003', '2026-12-26T00:00:00.000Z'), /CHECK constraint failed/);
      assert.throws(() => insert.run('custom_node_160000004', 'Invalid Day 0', 1.3, 103.9, 'restaurant', 0, null, 'https://www.openstreetmap.org/node/160000004', 'node', '160000004', '2026-12-26T00:00:00.000Z'), /CHECK constraint failed/);
    } finally { fixture.close(); }
  });
  await test('meal moves carry only same-day anchored descendants after the block shift without altering visits or unrelated branches', async () => {
    const fixture = new DatabaseSync(':memory:');
    try {
      fixture.exec('PRAGMA foreign_keys = ON');
      const migration = '0012_block_shift_days.sql';
      for (const name of migrationNames.filter(name => name < migration)) fixture.exec(readFileSync(resolve(root, 'drizzle', name), 'utf8'));
      const meals = [['tanjong_beach_club', 15, 3], ['scissors_cut_vivocity', 3, 4], ['yy_kafei_dian', 16, 8], ['chin_chin_eating_house', 16, 10], ['tiong_bahru_yong_tao_hu', 17, 6], ['keng_eng_kee_alexandra', 17, 7], ['nutmeg_clove', 16, 2]];
      const shift = day => ({ 6: 10, 7: 6, 8: 7, 9: 8, 10: 9 }[day] || day);
      const movedDays = new Map();
      const timestamp = '2026-12-26T05:02:03.000Z';
      const insert = fixture.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      function add(id, day, after, index) {
        const osmId = id.replace(/^custom_(?:node|way|relation)_/, ''), osmType = id.split('_')[1];
        insert.run(id, 'Meal relocation fixture ' + index, 1.28 + index / 10000, 103.84 + index / 10000, index % 2 ? 'attraction' : 'restaurant', day, after, 'https://www.openstreetmap.org/' + osmType + '/' + osmId, osmType, osmId, `2026-12-26T05:03:${String(index).padStart(2, '0')}.000Z`);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(id, `2026-12-26T06:00:${String(index).padStart(2, '0')}.000Z`);
      }
      for (const [index, [mealId, fromDay, toDay]] of meals.entries()) {
        const first = 'custom_node_' + (170000000 + index), second = 'custom_way_' + (180000000 + index), third = 'custom_relation_' + (190000000 + index), branch = 'custom_node_' + (200000000 + index);
        add(first, fromDay, mealId, index * 4);
        add(second, fromDay, first, index * 4 + 1);
        add(third, fromDay, second, index * 4 + 2);
        add(branch, fromDay, mealId, index * 4 + 3);
        for (const id of [first, second, third, branch]) movedDays.set(id, toDay);
        fixture.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?)').run(mealId, timestamp);
      }
      // A cross-day root cannot carry a matching-day descendant through itself.
      add('custom_node_210000001', 14, 'tanjong_beach_club', 28);
      add('custom_node_210000002', 15, 'custom_node_210000001', 29);
      add('custom_node_210000003', 15, 'kent_ridge', 30);
      add('custom_node_210000004', 16, null, 31);
      add('custom_node_210000005', 6, 'yy_kafei_dian', 32);
      add('custom_node_210000006', 16, 'custom_node_210000005', 33);
      add('custom_node_210000007', 16, 'custom_node_210000008', 34);
      add('custom_node_210000008', 16, 'custom_node_210000007', 35);
      fixture.prepare('INSERT INTO progress_state (id, revision, updated_at) VALUES (1, ?, ?)').run(93, timestamp);
      fixture.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?)').run('before_meal_moves', '{"suggestedDay":17}', now + 100000);
      fixture.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run('before_meal_result', 'before_meal_moves', 'restaurant', '{"suggestedDay":17}', now + 100000, timestamp);
      const before = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      const visits = fixture.prepare('SELECT * FROM visits ORDER BY place_id').all();
      const schema = fixture.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name = 'custom_places' ORDER BY type, name").all();
      fixture.exec(readFileSync(resolve(root, 'drizzle', migration), 'utf8'));
      const after = fixture.prepare('SELECT * FROM custom_places ORDER BY id').all();
      assert.deepEqual(after.map(row => ({ ...row })), before.map(row => ({ ...row, day_number: movedDays.get(row.id) ?? shift(row.day_number) })));
      assert.equal(after.length, 36); assert.equal(movedDays.size, 28);
      assert.deepEqual(fixture.prepare('SELECT * FROM visits ORDER BY place_id').all(), visits);
      assert.deepEqual(fixture.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name = 'custom_places' ORDER BY type, name").all(), schema);
      assert.deepEqual(fixture.prepare('PRAGMA foreign_key_check').all(), []);
      assert.equal(fixture.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      const revision = fixture.prepare('SELECT * FROM progress_state').get();
      assert.equal(revision.revision, 94, 'the day cycle and all meal moves share one revision increment');
      assert.notEqual(revision.updated_at, timestamp);
      for (const table of ['search_cache', 'search_results']) assert.equal(fixture.prepare('SELECT COUNT(*) AS c FROM ' + table).get().c, 0);
    } finally { fixture.close(); }
  });
  await test('promoted formal stops retain their original place IDs for shared marking without candidate rows', async () => {
    for (const placeId of ['custom_way_45098520', 'custom_way_478355767']) {
      assert.ok(testing.PLAN.places[placeId], placeId + ' is a formal itinerary place');
      assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM custom_places WHERE id = ?').get(placeId).c, 0);
      assert.equal((await api('/api/progress', { placeId })).status, 200);
      assert.ok((await api('/api/progress')).body.visited.some(mark => mark.placeId === placeId));
      assert.equal((await api('/api/progress', { placeId }, undefined, 'DELETE')).status, 200);
    }
    for (const placeId of ['custom_relation_10231144', 'custom_node_6815349305']) assert.equal((await api('/api/progress', { placeId })).status, 404);
    assert.deepEqual((await api('/api/progress')).body.visited, []);
  });
  await test('formal attractions and restaurants can be marked and cancelled as static itinerary places', async () => {
    for (const placeId of ['ntu_hive', 'design_orchard', 'jigger_pony', 'nutmeg_clove', 'ya_kun_vivocity', 'chin_chin_eating_house', 'scissors_cut_vivocity', 'eminent_frog_porridge', 'laksa328_united_square', 'ng_ah_sio_rangoon', 'keng_eng_kee_alexandra', 'nasi_lemak_taliwang_smu', 'yat_ka_yan_fortune', 'tan_ser_seng_geylang', 'marina_south_pier', 'song_fa_new_bridge', 'tanjong_beach_club', 'feng_food_express_takashimaya', 'tai_wah_hong_lim', 'discovery_food_court', 'fossil_fuels', 'hong_lim_food_centre', 'blanco_court_prawn_mee', 'yy_kafei_dian', 'mbs_skypark_observation_deck', 'da_shi_jia_killiney', 'springleaf_prata_garden', 'sheng_siong_649486', 'floravale_lunch_648361', 'nanyang_cc', 'tiong_bahru_yong_tao_hu']) {
      assert.ok(testing.PLAN.places[placeId], placeId + ' is in the current itinerary');
      const marked = await api('/api/progress', { placeId }); assert.equal(marked.status, 200); assert.equal(marked.body.visited, true);
      assert.ok((await api('/api/progress')).body.visited.some(mark => mark.placeId === placeId));
      const cancelled = await api('/api/progress', { placeId }, undefined, 'DELETE'); assert.equal(cancelled.status, 200); assert.equal(cancelled.body.visited, false);
    }
    assert.deepEqual((await api('/api/progress')).body.visited, []);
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
    assert.equal((await api('/api/progress', undefined, undefined, 'DELETE')).status, 415);
  });
  await test('CORS allows GitHub origin and self origin, never credentials or an unrelated origin', async () => {
    assert.equal((await api('/api/progress')).headers.get('access-control-allow-origin'), ORIGIN);
    assert.equal((await api('/api/progress')).headers.get('access-control-allow-credentials'), null);
    assert.equal((await api('/api/progress', undefined, 'https://evil.example')).status, 403);
    assert.equal((await api('/api/progress', undefined, 'https://sigatravel-progress.example.test')).status, 200);
    assert.equal((await api('/api/progress', undefined, ORIGIN, 'OPTIONS')).status, 204);
    assert.match((await api('/api/progress', undefined, ORIGIN, 'OPTIONS')).headers.get('access-control-allow-methods'), /DELETE/);
  });
  await test('Photon parser rejects foreign, malformed and swapped coordinates', async () => {
    assert.equal(testing.normalizePhoton(feature(1, 'foreign', 13.4, 52.5)), null);
    const foreign = feature(2, 'Malaysia'); foreign.properties.countrycode = 'MY'; assert.equal(testing.normalizePhoton(foreign), null);
    assert.equal(testing.normalizePhoton({}), null);
    assert.equal(testing.normalizePhoton(feature(3, 'valid')).osmType, 'node');
  });
  await test('geographic recommendation correctly chooses the airport day for a nearby point', async () => {
    const rec = recommendDay({ lat: 1.3603, lng: 103.9897 }, 'attraction');
    assert.equal(rec.suggestedDay, airportDay); assert.ok(rec.distanceKm < 1); assert.match(rec.matchReason, /地理位置/);
  });
  await test('local English and Chinese aliases return the museum without any upstream call', async () => {
    const english = await api('/api/search?q=National%20Museum&type=attraction');
    const chinese = await api('/api/search?q=' + encodeURIComponent('国家博物馆') + '&type=attraction');
    assert.equal(english.status, 200); assert.ok(english.body.results.length > 0); assert.ok(chinese.body.results.length > 0);
    assert.equal(english.body.source, 'OpenStreetMap 本地地点目录'); assert.equal(geocoderCalls, 0);
    assert.ok(english.body.results.some(result => result.sourceUrl === testing.PLAN.places.national_museum.sourceUrl));
    assert.ok(chinese.body.results.some(result => result.sourceUrl === testing.PLAN.places.national_museum.sourceUrl));
  });
  await test('local search normalizes punctuation/width and preserves multiple branch candidates', async () => {
    const records = [
      { osmType: 'node', osmId: '98765001', name: 'Example Cafe — East', names: ['示例咖啡东店', 'Example Cafe East'], lat: 1.3, lng: 103.85, kind: 'restaurant' },
      { osmType: 'node', osmId: '98765002', name: 'Example Cafe West', names: ['示例咖啡西店'], lat: 1.31, lng: 103.84, kind: 'restaurant' },
    ];
    assert.equal(testing.localSearch('Ｅｘａｍｐｌｅ　Ｃａｆｅ', 'restaurant', records).length, 2);
    assert.equal(testing.localSearch('示例咖啡', 'restaurant', records).length, 2);
    assert.equal(testing.localSearch('West Example', 'restaurant', records)[0].osmId, '98765002');
    assert.equal(testing.localSearch('示例咖啡', 'attraction', records).length, 0);
  });
  await test('a local result is a trusted cached result but cannot duplicate a static place', async () => {
    const result = await api('/api/search?q=National%20Museum&type=attraction');
    const museum = result.body.results.find(place => place.sourceUrl === testing.PLAN.places.national_museum.sourceUrl);
    assert.ok(museum.id.startsWith('sr_'));
    const add = await api('/api/places', { searchResultId: museum.id, kind: 'attraction', dayNumber: museum.suggestedDay, afterPlaceId: museum.afterPlaceId });
    assert.equal(add.status, 409); assert.equal(add.body.code, 'place_already_in_plan'); assert.equal(geocoderCalls, 0);
  });
  let attractionResult, restaurantResult;
  await test('manual Photon query is Singapore-bounded, identified, cached and recommended', async () => {
    const result = await api('/api/search?q=SigatravelTestMuseum987654&type=attraction'); assert.equal(result.status, 200);
    assert.equal(geocoderCalls, 1); assert.equal(result.body.cached, false); assert.equal(result.body.results.length, 1);
    assert.equal(lastUrl.origin, 'https://photon.komoot.io'); assert.equal(lastUrl.searchParams.get('countrycode'), 'SG'); assert.equal(lastUrl.searchParams.get('limit'), '5');
    assert.equal(lastUrl.searchParams.get('bbox'), '103.55,1.15,104.15,1.50'); assert.equal(lastHeaders['User-Agent'], 'Sigatravel/1.0 (+https://github.com/zhangzihan-is-good/Sigatravel)');
    attractionResult = result.body.results[0]; assert.ok(attractionResult.id.startsWith('sr_')); assert.ok(planDays.has(attractionResult.suggestedDay));
  });
  await test('cache avoids another upstream request even during cooldown; different query is limited', async () => {
    const cached = await api('/api/search?q=SigatravelTestMuseum987654&type=attraction'); assert.equal(cached.body.cached, true); assert.equal(geocoderCalls, 1);
    const limited = await api('/api/search?q=Another%20Museum&type=attraction'); assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '2'); assert.equal(geocoderCalls, 1);
  });
  await test('dining search accepts a cafe and shares the same global cooldown', async () => {
    now += 1200; const result = await api('/api/search?q=SigatravelTestCafe987654&type=restaurant'); assert.equal(result.status, 200);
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
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: nonAirportDay, afterPlaceId: 'jewel' })).status, 400);
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: 1, lat: 2 })).status, 400);
  });
  await test('custom addition is idempotent and can be marked across separate reads', async () => {
    const repeat = await api('/api/places', { searchResultId: attractionResult.id, kind: 'attraction', dayNumber: 1, afterPlaceId: null });
    assert.equal(repeat.body.alreadyAdded, true); assert.equal(repeat.body.place.dayNumber, added.dayNumber);
    const marked = await api('/api/progress', { placeId: added.id }); assert.equal(marked.status, 200);
    const read = await api('/api/progress'); assert.equal(read.body.totalPlaces, expectedStatic + 1); assert.equal(read.body.visited.length, 2);
  });
  await test('cancelling one static visit preserves other marks and advances the shared revision', async () => {
    const before = (await api('/api/progress')).body;
    const cancelled = await api('/api/progress', { placeId: 'fort_canning' }, undefined, 'DELETE');
    assert.equal(cancelled.status, 200); assert.equal(cancelled.body.visited, false);
    assert.equal(cancelled.body.visitedAt, null); assert.equal(cancelled.body.alreadyUnvisited, false);
    assert.ok(cancelled.body.revision > before.revision);
    const read = (await api('/api/progress')).body;
    assert.equal(read.revision, cancelled.body.revision);
    assert.deepEqual(read.visited.map(mark => mark.placeId), [added.id]);
    const repeated = await api('/api/progress', { placeId: 'fort_canning' }, undefined, 'DELETE');
    assert.equal(repeated.status, 200); assert.equal(repeated.body.alreadyUnvisited, true);
    assert.ok(repeated.body.revision > read.revision);
    const markedAgain = await api('/api/progress', { placeId: 'fort_canning' });
    assert.equal(markedAgain.body.visited, true); assert.equal(markedAgain.body.alreadyVisited, false);
    assert.ok(markedAgain.body.revision > repeated.body.revision);
    assert.equal((await api('/api/progress')).body.visited.length, 2);
  });
  await test('custom places can be unmarked and malformed cancellation cannot clear shared progress', async () => {
    const cancelled = await api('/api/progress', { placeId: added.id }, undefined, 'DELETE');
    assert.equal(cancelled.status, 200); assert.equal(cancelled.body.visited, false);
    const before = (await api('/api/progress')).body;
    assert.deepEqual(before.visited.map(mark => mark.placeId), ['fort_canning']);
    assert.equal((await api('/api/progress', { placeId: 'made_up' }, undefined, 'DELETE')).status, 404);
    assert.equal((await api('/api/progress', { placeId: 'fort_canning', reset: true }, undefined, 'DELETE')).status, 400);
    assert.equal((await api('/api/progress', {}, undefined, 'DELETE')).status, 400);
    const after = (await api('/api/progress')).body;
    assert.deepEqual(after.visited, before.visited); assert.equal(after.revision, before.revision);
  });
  await test('a failed revision update rolls back the visit mutation atomically', async () => {
    const before = (await api('/api/progress')).body;
    sqlite.exec("CREATE TEMP TRIGGER fail_progress_update BEFORE UPDATE ON progress_state BEGIN SELECT RAISE(ABORT, 'simulated database failure'); END");
    try {
      const cancelled = await api('/api/progress', { placeId: 'fort_canning' }, undefined, 'DELETE');
      assert.equal(cancelled.status, 503);
      const after = (await api('/api/progress')).body;
      assert.deepEqual(after.visited, before.visited); assert.equal(after.revision, before.revision);
      const marked = await api('/api/progress', { placeId: added.id }); assert.equal(marked.status, 503);
      assert.deepEqual((await api('/api/progress')).body.visited, before.visited);
    } finally { sqlite.exec('DROP TRIGGER fail_progress_update'); }
  });
  await test('a verified custom place can be saved to the first airport day and marked normally', async () => {
    assert.ok(planDays.has(airportDay)); assert.equal(airportDay, 1);
    const result = await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: airportDay, afterPlaceId: 'jewel' });
    assert.equal(result.status, 200); assert.equal(result.body.place.dayNumber, airportDay); assert.equal(result.body.place.afterPlaceId, 'jewel');
    const placeId = result.body.place.id;
    assert.ok((await api('/api/places')).body.places.some(place => place.id === placeId && place.dayNumber === airportDay));
    assert.equal((await api('/api/progress', { placeId })).status, 200);
    assert.equal((await api('/api/progress', { placeId }, undefined, 'DELETE')).status, 200);
    assert.equal((await api('/api/places', { searchResultId: restaurantResult.id, kind: 'restaurant', dayNumber: 20, afterPlaceId: null })).status, 400);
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
  await test('slow online fallback ends within 3.5 seconds and releases its global lock', async () => {
    now += 1200;
    globalThis.fetch = async (_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    let timer;
    try {
      const result = await Promise.race([
        api('/api/search?q=NeverMatchingCatalogName123&type=attraction'),
        new Promise((_resolve, reject) => { timer = setTimeout(() => reject(Error('fallback exceeded 3.5 seconds')), 3500); }),
      ]);
      assert.equal(result.status, 200); assert.equal(result.body.fallbackUnavailable, true); assert.deepEqual(result.body.results, []);
      assert.match(result.body.note, /正式名称/);
      assert.equal(sqlite.prepare('SELECT lock_token FROM geocoder_throttle WHERE id=1').get().lock_token, null);
    } finally { clearTimeout(timer); }
  });
  await test('the independent app serves without a database and same-origin shared progress remains accessible', async () => {
    const host = 'https://sigatravel-progress.example.test';
    const home = await worker.fetch(new Request(host + '/'), {});
    assert.equal(home.status, 200); assert.match(home.headers.get('Content-Type'), /text\/html/);
    assert.match(await home.text(), /噜噜噜妹之新加坡再出发/);
    const config = await worker.fetch(new Request(host + '/config.js'), {});
    assert.equal(config.status, 200); assert.match(await config.text(), /location\.origin/);
    const own = await api('/api/progress', undefined, host);
    assert.equal(own.status, 200); assert.equal(own.headers.get('Access-Control-Allow-Origin'), host);
    assert(Array.isArray(own.body.visited));
    const unsupported = await worker.fetch(new Request(host + '/index.html', { method: 'POST' }), environment);
    assert.equal(unsupported.status, 404); assert.match(unsupported.headers.get('Content-Type'), /application\/json/);
  });
  await test('database errors are readable and database-unavailable health is not falsely successful', async () => {
    const result = await worker.fetch(req('/health'), {}); assert.equal(result.status, 503); assert.equal((await result.json()).code, 'database_unavailable');
  });
  console.log(JSON.stringify({ passed: passed.length, tests: passed, sqlite: 'real in-memory SQLite via node:sqlite', upstream: 'stubbed; no production writes' }, null, 2));
} finally { globalThis.fetch = realFetch; Date.now = realNow; sqlite.close(); }
