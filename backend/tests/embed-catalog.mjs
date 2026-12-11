import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tripPath = process.argv[2] || resolve(root, '../Sigatravel/trip.json');
const catalogPath = process.argv[3] || resolve(root, '../singapore_search_catalog.json');
const trip = JSON.parse(readFileSync(tripPath, 'utf8'));
const aliases = Object.fromEntries(Object.entries(trip.places).map(([id, place]) => [id, [...new Set([place.sourceName, ...(place.names || [])].filter(name => typeof name === 'string' && name.trim()))]]));
const raw = existsSync(catalogPath) ? JSON.parse(readFileSync(catalogPath, 'utf8')) : [];
const catalog = Array.isArray(raw) ? raw : raw.places || raw.catalog || [];
if (!Array.isArray(catalog)) throw Error('Catalog must be an array.');
for (const place of catalog) {
  if (!['node', 'way', 'relation'].includes(place.osmType) || !/^\d{1,18}$/.test(String(place.osmId)) || !place.name || !['restaurant', 'attraction'].includes(place.kind) || !Number.isFinite(place.lat) || !Number.isFinite(place.lng) || place.lat < 1.15 || place.lat > 1.5 || place.lng < 103.55 || place.lng > 104.15) throw Error('Invalid catalog record: ' + JSON.stringify(place));
}
const path = resolve(root, 'worker/index.js');
let source = readFileSync(path, 'utf8');
const usedIds = [...new Set(trip.days.flatMap(day => day.slots.flatMap(slot => slot.placeIds || [])))];
const plan = {
  days: trip.days.map(day => ({ dayNumber: day.dayNumber, kind: day.kind, theme: day.theme, placeIds: [...new Set(day.slots.flatMap(slot => slot.placeIds || []))] })),
  places: Object.fromEntries(usedIds.map(id => { const p = trip.places[id]; if (!p) throw Error('Missing route place: ' + id); return [id, { name: p.name, lat: p.lat, lng: p.lng, sourceUrl: p.sourceUrl }]; })),
};
const planStart = source.indexOf('const PLAN = '), planEnd = source.indexOf(';\nconst STATIC_IDS', planStart);
if (planStart < 0 || planEnd < 0) throw Error('Worker PLAN declaration not found.');
source = source.slice(0, planStart) + 'const PLAN = ' + JSON.stringify(plan) + source.slice(planEnd);
source = source.replace(/const LOCAL_CATALOG = [\s\S]*?;\n\/\/ LOCAL_CATALOG_END/, () => 'const LOCAL_CATALOG = ' + JSON.stringify(catalog) + ';\n// LOCAL_CATALOG_END');
source = source.replace(/const STATIC_ALIASES = [\s\S]*?;\n\/\/ STATIC_ALIASES_END/, () => 'const STATIC_ALIASES = ' + JSON.stringify(aliases) + ';\n// STATIC_ALIASES_END');
writeFileSync(path, source);
console.log(JSON.stringify({ days: plan.days.length, staticPlaces: usedIds.length, catalog: catalog.length, staticAliasEntries: Object.keys(aliases).length, workerBytes: Buffer.byteLength(source) }));
