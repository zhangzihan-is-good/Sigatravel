/* Public append-only Singapore trip API. All SQL uses bound parameters. */
const PLAN = {"days":[{"dayNumber":1,"kind":"city","theme":"先了解城市的历史","placeIds":["fort_canning","national_museum","chijmes","old_hill_street_police","clarke_quay"]},{"dayNumber":2,"kind":"city","theme":"市政区与海湾地标","placeIds":["st_andrews","national_gallery","merlion","esplanade","singapore_flyer","helix_bridge"]},{"dayNumber":3,"kind":"hike","theme":"跨岛步道西半程","placeIds":["jurong_lake_gardens","bukit_batok_nature_park","hindhede","adam_road","bishan"]},{"dayNumber":4,"kind":"city","theme":"文化街区","placeIds":["chinatown","buddha_tooth","little_india","sultan_mosque","kampong_glam","haji_lane"]},{"dayNumber":5,"kind":"wildlife","theme":"动物园与河川生态园","placeIds":["singapore_zoo","river_wonders"]},{"dayNumber":6,"kind":"city","theme":"植物园与乌节路","placeIds":["botanic_gardens","orchid_garden","orchard"]},{"dayNumber":7,"kind":"hike","theme":"铁路走廊北段","placeIds":["kranji_rail_entry","hillview_truss_bridge"]},{"dayNumber":8,"kind":"city","theme":"金沙、双温室与两场夜景","placeIds":["artscience_museum","marina_bay_sands","cloud_forest","flower_dome","supertree_grove","supertree_grove","marina_bay_sands"]},{"dayNumber":9,"kind":"wildlife","theme":"雨林探险园","placeIds":["rainforest_east","rainforest_west"]},{"dayNumber":10,"kind":"hike","theme":"南部山脊","placeIds":["kent_ridge","kent_ridge_canopy","hortpark","alexandra_arch","forest_walk","henderson_waves","mount_faber"]},{"dayNumber":11,"kind":"themepark","theme":"环球影城","placeIds":["universal_studios"]},{"dayNumber":12,"kind":"hike","theme":"麦里芝与树顶吊桥","placeIds":["macritchie_start","treetop_walk","macritchie_start","macritchie_start"]},{"dayNumber":13,"kind":"wildlife","theme":"飞禽公园与夜间动物园","placeIds":["bird_paradise","night_safari"]},{"dayNumber":14,"kind":"hike","theme":"虎豹别墅与拉柏多","placeIds":["haw_par_villa","labrador"]},{"dayNumber":15,"kind":"hike","theme":"武吉知马与铁路走廊中南段","placeIds":["bukit_timah_visitor","bukit_timah_summit","bukit_timah_visitor","hillview_truss_bridge","bukit_timah_station","buona_vista_rail","henderson_rail_exit"]},{"dayNumber":16,"kind":"themepark","theme":"海洋馆、双沙滩与夜间演出","placeIds":["oceanarium","palawan_beach","siloso_beach","sensoryscape","wings_of_time"]},{"dayNumber":17,"kind":"hike","theme":"跨岛步道东半程","placeIds":["bishan","luxus_hills","sengkang_wetland","punggol_waterway","coney_west_entrance"]},{"dayNumber":18,"kind":"hike","theme":"东海岸与加东如切","placeIds":["east_coast_east_reference","east_coast","marine_cove","east_coast_west_reference","katong","joo_chiat"]},{"dayNumber":19,"kind":"city","theme":"星耀樟宜半天","placeIds":["jewel"]}],"places":{"adam_road":{"name":"Adam Road路段参考点","lat":1.3317692,"lng":103.8180149,"sourceUrl":"https://www.openstreetmap.org/node/9708507360"},"alexandra_arch":{"name":"亚历山大拱桥","lat":1.2801389,"lng":103.8025693,"sourceUrl":"https://www.openstreetmap.org/way/41664963"},"artscience_museum":{"name":"艺术科学博物馆","lat":1.2860633,"lng":103.8592603,"sourceUrl":"https://www.openstreetmap.org/relation/14314416"},"bird_paradise":{"name":"飞禽公园","lat":1.4054734,"lng":103.7814311,"sourceUrl":"https://www.openstreetmap.org/way/767316592"},"bishan":{"name":"碧山宏茂桥公园","lat":1.3605864,"lng":103.8473072,"sourceUrl":"https://www.openstreetmap.org/way/37408625"},"botanic_gardens":{"name":"新加坡植物园","lat":1.3146697,"lng":103.8160569,"sourceUrl":"https://www.openstreetmap.org/way/47257476"},"buddha_tooth":{"name":"佛牙寺","lat":1.2814954,"lng":103.8442306,"sourceUrl":"https://www.openstreetmap.org/way/47298635"},"bukit_batok_nature_park":{"name":"武吉巴督自然公园","lat":1.3500119,"lng":103.7654752,"sourceUrl":"https://www.openstreetmap.org/way/117442426"},"bukit_timah_station":{"name":"旧武吉知马火车站","lat":1.3342683,"lng":103.7811304,"sourceUrl":"https://www.openstreetmap.org/way/241116507"},"bukit_timah_summit":{"name":"武吉知马山顶","lat":1.3546901,"lng":103.7763724,"sourceUrl":"https://www.openstreetmap.org/node/394490687"},"bukit_timah_visitor":{"name":"武吉知马步道入口附近","lat":1.3484697,"lng":103.7761044,"sourceUrl":"https://www.openstreetmap.org/node/6503404416"},"buona_vista_rail":{"name":"波那维斯达铁路走廊节点","lat":1.3069944,"lng":103.7920289,"sourceUrl":"https://www.openstreetmap.org/way/1331316307"},"chijmes":{"name":"赞美广场","lat":1.2951571,"lng":103.8521521,"sourceUrl":"https://www.openstreetmap.org/way/172999759"},"chinatown":{"name":"牛车水街区","lat":1.2799695,"lng":103.8436879,"sourceUrl":"https://www.openstreetmap.org/node/2511049756"},"clarke_quay":{"name":"克拉码头","lat":1.2882413,"lng":103.8464276,"sourceUrl":"https://www.openstreetmap.org/way/743599220"},"cloud_forest":{"name":"云雾林","lat":1.2838749,"lng":103.8660378,"sourceUrl":"https://www.openstreetmap.org/way/171142597"},"coney_west_entrance":{"name":"科尼岛西入口","lat":1.4161902,"lng":103.9150384,"sourceUrl":"https://www.openstreetmap.org/node/4716766542"},"east_coast":{"name":"东海岸公园","lat":1.3047308,"lng":103.9222688,"sourceUrl":"https://www.openstreetmap.org/relation/19580129"},"east_coast_east_reference":{"name":"东海岸公园东侧Zone H参考点","lat":1.3155938,"lng":103.9694585,"sourceUrl":"https://www.openstreetmap.org/way/620604152"},"east_coast_west_reference":{"name":"东海岸公园西侧Zone A参考点","lat":1.293893,"lng":103.8767878,"sourceUrl":"https://www.openstreetmap.org/way/904611455"},"esplanade":{"name":"滨海艺术中心","lat":1.289663,"lng":103.8556842,"sourceUrl":"https://www.openstreetmap.org/way/97582570"},"flower_dome":{"name":"花穹","lat":1.2845255,"lng":103.8646877,"sourceUrl":"https://www.openstreetmap.org/way/171142595"},"forest_walk":{"name":"南部山脊森林步道","lat":1.2792516,"lng":103.8063944,"sourceUrl":"https://www.openstreetmap.org/relation/5993979"},"fort_canning":{"name":"福康宁公园","lat":1.2940381,"lng":103.8467029,"sourceUrl":"https://www.openstreetmap.org/way/16892550"},"haji_lane":{"name":"哈芝巷","lat":1.3012267,"lng":103.8587337,"sourceUrl":"https://www.openstreetmap.org/way/32489943"},"haw_par_villa":{"name":"虎豹别墅","lat":1.2841831,"lng":103.7824654,"sourceUrl":"https://www.openstreetmap.org/way/54519182"},"helix_bridge":{"name":"螺旋桥","lat":1.2874768,"lng":103.8604428,"sourceUrl":"https://www.openstreetmap.org/relation/18007977"},"henderson_rail_exit":{"name":"Henderson Road铁路走廊施工边界附近","lat":1.2806115,"lng":103.8180951,"sourceUrl":"https://www.openstreetmap.org/node/4244313990"},"henderson_waves":{"name":"亨德森波浪桥","lat":1.2760507,"lng":103.8154142,"sourceUrl":"https://www.openstreetmap.org/node/5486212721"},"hillview_truss_bridge":{"name":"武吉知马上段桁架桥","lat":1.3579084,"lng":103.7675097,"sourceUrl":"https://www.openstreetmap.org/way/169382414"},"hindhede":{"name":"Hindhede自然公园","lat":1.3484697,"lng":103.7761044,"sourceUrl":"https://www.openstreetmap.org/node/6503404416"},"hortpark":{"name":"园艺公园HortPark","lat":1.2790524,"lng":103.7994889,"sourceUrl":"https://www.openstreetmap.org/way/54029860"},"jewel":{"name":"星耀樟宜","lat":1.3602194,"lng":103.9896831,"sourceUrl":"https://www.openstreetmap.org/way/744520551"},"joo_chiat":{"name":"如切街区","lat":1.3112738,"lng":103.9011218,"sourceUrl":"https://www.openstreetmap.org/node/2511009897"},"jurong_lake_gardens":{"name":"裕廊湖花园","lat":1.3357656,"lng":103.7276385,"sourceUrl":"https://www.openstreetmap.org/relation/21024553"},"kampong_glam":{"name":"甘榜格南","lat":1.3022629,"lng":103.8596908,"sourceUrl":"https://www.openstreetmap.org/node/13348031162"},"katong":{"name":"加东街区","lat":1.3072648,"lng":103.902335,"sourceUrl":"https://www.openstreetmap.org/node/4721482319"},"kent_ridge":{"name":"肯特岗公园","lat":1.28344,"lng":103.7907086,"sourceUrl":"https://www.openstreetmap.org/way/54517790"},"kent_ridge_canopy":{"name":"肯特岗树冠步道","lat":1.2807812,"lng":103.7935661,"sourceUrl":"https://www.openstreetmap.org/way/121881927"},"kranji_rail_entry":{"name":"克兰芝铁路走廊节点","lat":1.4258357,"lng":103.7611979,"sourceUrl":"https://www.openstreetmap.org/way/1162741896"},"labrador":{"name":"拉柏多自然保护区","lat":1.2662008,"lng":103.8030518,"sourceUrl":"https://www.openstreetmap.org/relation/15727863"},"little_india":{"name":"小印度街区","lat":1.3080457,"lng":103.8517708,"sourceUrl":"https://www.openstreetmap.org/node/2511045451"},"luxus_hills":{"name":"Luxus Hills公园","lat":1.379468,"lng":103.8749125,"sourceUrl":"https://www.openstreetmap.org/way/386273673"},"macritchie_start":{"name":"麦里芝水库公园","lat":1.343322,"lng":103.8337126,"sourceUrl":"https://www.openstreetmap.org/relation/13471549"},"marina_bay_sands":{"name":"滨海湾金沙","lat":1.2836965,"lng":103.8607226,"sourceUrl":"https://www.openstreetmap.org/node/4302905987"},"marine_cove":{"name":"Marine Cove","lat":1.3008607,"lng":103.9122124,"sourceUrl":"https://www.openstreetmap.org/way/935016844"},"merlion":{"name":"鱼尾狮","lat":1.2867832,"lng":103.8545034,"sourceUrl":"https://www.openstreetmap.org/way/182819157"},"mount_faber":{"name":"花柏山公园","lat":1.2717441,"lng":103.8190374,"sourceUrl":"https://www.openstreetmap.org/way/343746558"},"national_gallery":{"name":"新加坡国家美术馆","lat":1.2902557,"lng":103.8514709,"sourceUrl":"https://www.openstreetmap.org/node/4759240362"},"national_museum":{"name":"新加坡国家博物馆","lat":1.2965624,"lng":103.8484117,"sourceUrl":"https://www.openstreetmap.org/way/32342169"},"night_safari":{"name":"夜间野生动物园","lat":1.4037894,"lng":103.7891236,"sourceUrl":"https://www.openstreetmap.org/node/4400965615"},"oceanarium":{"name":"新加坡海洋生态馆","lat":1.2583449,"lng":103.8204563,"sourceUrl":"https://www.openstreetmap.org/way/171984328"},"old_hill_street_police":{"name":"旧禧街警察局","lat":1.2907475,"lng":103.8480325,"sourceUrl":"https://www.openstreetmap.org/relation/6955290"},"orchard":{"name":"乌节路片区","lat":1.303807,"lng":103.8335805,"sourceUrl":"https://www.openstreetmap.org/node/1830761708"},"orchid_garden":{"name":"国家兰花园","lat":1.3116261,"lng":103.814778,"sourceUrl":"https://www.openstreetmap.org/node/7386404875"},"palawan_beach":{"name":"巴拉湾沙滩","lat":1.2485543,"lng":103.8220033,"sourceUrl":"https://www.openstreetmap.org/way/42067598"},"punggol_waterway":{"name":"榜鹅水道公园","lat":1.4094089,"lng":103.90489,"sourceUrl":"https://www.openstreetmap.org/way/180909686"},"rainforest_east":{"name":"雨林探险园EAST","lat":1.4045637,"lng":103.7858712,"sourceUrl":"https://www.openstreetmap.org/way/1319281976"},"rainforest_west":{"name":"雨林探险园WEST","lat":1.4093902,"lng":103.7817387,"sourceUrl":"https://www.openstreetmap.org/way/767316593"},"river_wonders":{"name":"河川生态园","lat":1.4038929,"lng":103.7906369,"sourceUrl":"https://www.openstreetmap.org/node/3839174760"},"sengkang_wetland":{"name":"盛港浮动湿地","lat":1.3957896,"lng":103.8849867,"sourceUrl":"https://www.openstreetmap.org/way/163790165"},"sensoryscape":{"name":"心之音Sensoryscape","lat":1.2532145,"lng":103.8185886,"sourceUrl":"https://www.openstreetmap.org/way/1162545200"},"siloso_beach":{"name":"西乐索沙滩","lat":1.2542956,"lng":103.8129954,"sourceUrl":"https://www.openstreetmap.org/way/42067604"},"singapore_flyer":{"name":"新加坡摩天观景轮","lat":1.2894104,"lng":103.8631253,"sourceUrl":"https://www.openstreetmap.org/way/230082125"},"singapore_zoo":{"name":"新加坡动物园","lat":1.4045935,"lng":103.7907296,"sourceUrl":"https://www.openstreetmap.org/node/1857029103"},"st_andrews":{"name":"圣安德烈教堂","lat":1.292307,"lng":103.8522648,"sourceUrl":"https://www.openstreetmap.org/way/155980025"},"sultan_mosque":{"name":"苏丹回教堂","lat":1.3022207,"lng":103.8590037,"sourceUrl":"https://www.openstreetmap.org/way/155990076"},"supertree_grove":{"name":"擎天树丛","lat":1.2820667,"lng":103.8640021,"sourceUrl":"https://www.openstreetmap.org/way/171979084"},"treetop_walk":{"name":"树顶吊桥","lat":1.3610473,"lng":103.8113955,"sourceUrl":"https://www.openstreetmap.org/node/5018172528"},"universal_studios":{"name":"新加坡环球影城","lat":1.2542331,"lng":103.8229909,"sourceUrl":"https://www.openstreetmap.org/way/95756945"},"wings_of_time":{"name":"时光之翼","lat":1.2512811,"lng":103.8170551,"sourceUrl":"https://www.openstreetmap.org/node/6418096891"}}};
const STATIC_IDS = new Set(Object.keys(PLAN.places));
const DAY_NUMBERS = new Set(PLAN.days.map(day => day.dayNumber));
const GH_ORIGIN = 'https://zhangzihan-is-good.github.io';
const USER_AGENT = 'Sigatravel/1.0 (+https://github.com/zhangzihan-is-good/Sigatravel)';
const POLICY_URL = 'https://github.com/komoot/photon/blob/master/README.md';
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;

class ApiError extends Error {
  constructor(status, code, message, headers = {}) { super(message); this.status = status; this.code = code; this.headers = headers; }
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
}
function corsHeaders(request) {
  const origin = request.headers.get('Origin'); if (!origin) return {};
  if (origin !== GH_ORIGIN && origin !== new URL(request.url).origin) throw new ApiError(403, 'origin_not_allowed', '当前网页来源未获允许。');
  return { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' };
}
async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) throw new ApiError(415, 'json_required', '请使用JSON格式提交。');
  if (Number(request.headers.get('Content-Length') || 0) > 2048) throw new ApiError(413, 'body_too_large', '提交内容过长。');
  const reader = request.body?.getReader(); if (!reader) throw new ApiError(400, 'empty_body', '缺少提交内容。');
  let size = 0; const chunks = [];
  while (true) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength;
    if (size > 2048) { await reader.cancel(); throw new ApiError(413, 'body_too_large', '提交内容过长。'); } chunks.push(part.value); }
  const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let data; try { data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new ApiError(400, 'invalid_json', '提交的JSON无法读取。'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(400, 'invalid_body', '提交内容必须是一个对象。');
  return data;
}
function onlyKeys(data, keys) { if (Object.keys(data).some(key => !keys.includes(key))) throw new ApiError(400, 'unknown_fields', '提交内容包含不支持的字段。'); }
function validId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id); }
function validCoords(lat, lng) { return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 1.15 && lat <= 1.5 && lng >= 103.55 && lng <= 104.15; }
function rowPlace(r) { return { id: r.id, name: r.name, lat: r.lat, lng: r.lng, kind: r.kind, dayNumber: r.day_number,
  afterPlaceId: r.after_place_id, sourceUrl: r.source_url, addedAt: r.added_at }; }
async function allCustom(db) { return (await db.prepare('SELECT * FROM custom_places ORDER BY added_at, id').all()).results || []; }

async function getProgress(db) {
  const [marks, count] = await Promise.all([db.prepare('SELECT place_id, visited_at FROM visits ORDER BY visited_at, place_id').all(),
    db.prepare('SELECT COUNT(*) AS count FROM custom_places').first()]);
  const visited = (marks.results || []).map(row => ({ placeId: row.place_id, visitedAt: row.visited_at }));
  return { visited, updatedAt: visited.at(-1)?.visitedAt || null, totalPlaces: STATIC_IDS.size + Number(count?.count || 0) };
}
async function markVisited(request, db) {
  const data = await readJson(request); onlyKeys(data, ['placeId']);
  if (!validId(data.placeId)) throw new ApiError(400, 'invalid_place_id', '景点标识无效。');
  if (!STATIC_IDS.has(data.placeId) && !(await db.prepare('SELECT id FROM custom_places WHERE id = ?').bind(data.placeId).first())) throw new ApiError(404, 'unknown_place', '此地点不在共享行程中。');
  const now = new Date().toISOString();
  const result = await db.prepare('INSERT INTO visits (place_id, visited_at) VALUES (?, ?) ON CONFLICT(place_id) DO NOTHING').bind(data.placeId, now).run();
  const row = await db.prepare('SELECT visited_at FROM visits WHERE place_id = ?').bind(data.placeId).first();
  return { placeId: data.placeId, visitedAt: row.visited_at, alreadyVisited: Number(result.meta?.changes || 0) === 0 };
}

export function haversine(a, b) {
  const rad = Math.PI / 180, dlat = (b.lat - a.lat) * rad, dlng = (b.lng - a.lng) * rad;
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
function dayRoute(day, custom) {
  const route = day.placeIds.filter((id, i, list) => !i || id !== list[i - 1]).map(id => ({ id, ...PLAN.places[id] }));
  for (const place of custom.filter(p => p.day_number === day.dayNumber)) {
    const index = place.after_place_id ? route.map(p => p.id).lastIndexOf(place.after_place_id) : -1;
    route.splice(index < 0 ? route.length : index + 1, 0, { id: place.id, name: place.name, lat: place.lat, lng: place.lng });
  }
  return route;
}
export function recommendDay(candidate, kind, custom = []) {
  let best = null;
  for (const day of PLAN.days) {
    const route = dayRoute(day, custom); if (!route.length) continue;
    const nearest = route.map(point => ({ point, distance: haversine(point, candidate) })).sort((a, b) => a.distance - b.distance)[0];
    let insertion = null;
    for (let i = 0; i < route.length; i++) { const next = route[i + 1];
      const detour = haversine(route[i], candidate) + (next ? haversine(candidate, next) - haversine(route[i], next) : 0);
      if (!insertion || detour < insertion.detour) insertion = { after: route[i], detour };
    }
    const penalty = day.kind === 'hike' ? (kind === 'restaurant' ? 0.8 : 1.5) : day.placeIds.length === 1 ? 2 : 0;
    const score = insertion.detour * 0.65 + nearest.distance * 0.35 + penalty;
    if (!best || score < best.score) best = { score, day, nearest, insertion };
  }
  const km = Math.round(best.nearest.distance * 100) / 100;
  return { suggestedDay: best.day.dayNumber, afterPlaceId: best.insertion.after.id, distanceKm: km,
    matchReason: `距Day ${best.day.dayNumber}的${best.nearest.point.name}约${km}公里，建议接在${best.insertion.after.name}之后。仅按地理位置匹配，尚未核对营业时间或实时交通。` };
}
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(n => n.toString(16).padStart(2, '0')).join('');
}
async function acquireGeocoder(db, now, token) {
  const claim = await db.prepare('INSERT INTO geocoder_throttle (id, next_allowed_at, lock_token) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET next_allowed_at = excluded.next_allowed_at, lock_token = excluded.lock_token WHERE geocoder_throttle.next_allowed_at <= ? RETURNING id')
    .bind(now + 30000, token, now).first();
  if (!claim) throw new ApiError(429, 'search_busy', '地图检索正忙，请稍等几秒后再提交。', { 'Retry-After': '2' });
}
export function normalizePhoton(feature) {
  const p = feature?.properties || {}, coordinates = feature?.geometry?.coordinates;
  if (!Array.isArray(coordinates)) return null;
  const lat = Number(coordinates[1]), lng = Number(coordinates[0]);
  if (!validCoords(lat, lng) || (p.countrycode && p.countrycode.toUpperCase() !== 'SG')) return null;
  const osmType = ({ N: 'node', W: 'way', R: 'relation', node: 'node', way: 'way', relation: 'relation' })[p.osm_type];
  if (!osmType || !/^\d{1,18}$/.test(String(p.osm_id))) return null;
  const name = String(p.name || p.street || '').trim().slice(0, 200); if (!name) return null;
  return { name, displayName: [name, p.housenumber, p.street, p.city, p.country].filter(Boolean).join(', ').slice(0, 700), lat, lng,
    sourceUrl: `https://www.openstreetmap.org/${osmType}/${p.osm_id}`, osmType, osmId: String(p.osm_id),
    osmFeatureKey: String(p.osm_key || ''), osmFeatureType: String(p.osm_value || '') };
}
async function searchPlaces(url, env) {
  const query = (url.searchParams.get('q') || '').normalize('NFKC').trim().replace(/\s+/g, ' '), kind = url.searchParams.get('type') || 'attraction';
  if (query.length < 2 || query.length > 100 || /[\u0000-\u001f\u007f]/.test(query)) throw new ApiError(400, 'invalid_query', '请输入2–100字的饭店或景点名称。');
  if (!['restaurant', 'attraction'].includes(kind)) throw new ApiError(400, 'invalid_kind', '地点类型须为饭店或景点。');
  const now = Date.now(), key = await digest('photon-v1:' + kind + ':' + query.toLowerCase());
  const cache = await env.DB.prepare('SELECT payload FROM search_cache WHERE cache_key = ? AND expires_at > ?').bind(key, now).first();
  let rawResults, cached = false;
  if (cache) { rawResults = JSON.parse(cache.payload); cached = true; }
  else {
    const token = crypto.randomUUID(); await acquireGeocoder(env.DB, now, token);
    try {
      const upstreamUrl = new URL(env.GEOCODER_SEARCH_URL || 'https://photon.komoot.io/api/');
      if (upstreamUrl.protocol !== 'https:' || upstreamUrl.username || upstreamUrl.password) throw new Error('Invalid geocoder configuration');
      Object.entries({ q: query, countrycode: 'SG', bbox: '103.55,1.15,104.15,1.50', lat: '1.3521', lon: '103.8198', limit: '5', lang: 'en' }).forEach(([k, v]) => upstreamUrl.searchParams.set(k, v));
      // Search by name without a restaurant-only hard tag: cafes, food courts,
      // fast-food stalls and small eateries are valid dining candidates too.
      const upstream = await fetch(upstreamUrl, { headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/json' }, signal: AbortSignal.timeout(12000) });
      if (!upstream.ok) throw new ApiError(502, 'geocoder_unavailable', '地图检索服务暂不可用，请稍后再试。');
      const payload = await upstream.json(); if (!Array.isArray(payload?.features)) throw new Error('Malformed geocoder response');
      rawResults = payload.features.slice(0, 5).map(normalizePhoton).filter(Boolean);
      await env.DB.prepare('INSERT INTO search_cache (cache_key, payload, expires_at) VALUES (?, ?, ?) ON CONFLICT(cache_key) DO UPDATE SET payload = excluded.payload, expires_at = excluded.expires_at')
        .bind(key, JSON.stringify(rawResults), now + CACHE_MS).run();
    } catch (error) { if (error instanceof ApiError) throw error; throw new ApiError(502, 'geocoder_unavailable', '地图检索暂时失败，请稍后再试。'); }
    finally { await env.DB.prepare('UPDATE geocoder_throttle SET next_allowed_at = ?, lock_token = NULL WHERE id = 1 AND lock_token = ?').bind(Date.now() + 1100, token).run(); }
  }
  const custom = await allCustom(env.DB), results = [];
  for (const raw of rawResults) {
    const id = 'sr_' + (await digest(key + ':' + raw.osmType + ':' + raw.osmId)).slice(0, 32);
    const record = { id, name: raw.name, displayName: raw.displayName, lat: raw.lat, lng: raw.lng, sourceUrl: raw.sourceUrl, osmType: raw.osmType, osmId: raw.osmId, kind };
    await env.DB.prepare('INSERT INTO search_results (id, query_key, kind, payload, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, expires_at = excluded.expires_at')
      .bind(id, key, kind, JSON.stringify(record), now + CACHE_MS, new Date(now).toISOString()).run();
    results.push({ ...record, ...recommendDay(raw, kind, custom) });
  }
  return { results, cached, source: 'Photon / OpenStreetMap', usagePolicyUrl: POLICY_URL,
    note: '仅供手动名称检索；地点与推荐天次须人工确认，非营业时间或实时路线保证。' };
}
async function addPlace(request, db) {
  const data = await readJson(request); onlyKeys(data, ['searchResultId', 'kind', 'dayNumber', 'afterPlaceId']);
  if (!validId(data.searchResultId) || !data.searchResultId.startsWith('sr_')) throw new ApiError(400, 'invalid_search_result', '请先检索并选择一个地点。');
  if (!['restaurant', 'attraction'].includes(data.kind)) throw new ApiError(400, 'invalid_kind', '地点类型无效。');
  if (!Number.isInteger(data.dayNumber) || !DAY_NUMBERS.has(data.dayNumber)) throw new ApiError(400, 'invalid_day', '请选择Day 1–Day 19。');
  if (data.afterPlaceId != null && !validId(data.afterPlaceId)) throw new ApiError(400, 'invalid_after_place', '插入位置无效。');
  const row = await db.prepare('SELECT payload, kind FROM search_results WHERE id = ? AND expires_at > ?').bind(data.searchResultId, Date.now()).first();
  if (!row) throw new ApiError(404, 'search_result_expired', '检索结果已失效，请重新检索。');
  if (row.kind !== data.kind) throw new ApiError(400, 'kind_mismatch', '地点类型与检索时选择的不一致。');
  const found = JSON.parse(row.payload); if (!validCoords(found.lat, found.lng)) throw new ApiError(400, 'invalid_coordinates', '地点坐标不在新加坡范围内。');
  const duplicate = Object.entries(PLAN.places).find(([, p]) => p.sourceUrl === found.sourceUrl);
  if (duplicate) throw new ApiError(409, 'place_already_in_plan', `“${duplicate[1].name}”已在原行程中，无需重复添加。`);
  const id = `custom_${found.osmType}_${found.osmId}`, existing = await db.prepare('SELECT * FROM custom_places WHERE id = ?').bind(id).first();
  if (existing) return { place: rowPlace(existing), alreadyAdded: true };
  const current = await allCustom(db), day = PLAN.days.find(d => d.dayNumber === data.dayNumber);
  const allowedAfter = new Set([...day.placeIds, ...current.filter(p => p.day_number === data.dayNumber).map(p => p.id)]);
  if (data.afterPlaceId && !allowedAfter.has(data.afterPlaceId)) throw new ApiError(400, 'invalid_after_place', '插入位置须属于所选天次。');
  const now = new Date().toISOString();
  const inserted = await db.prepare('INSERT INTO custom_places (id, name, lat, lng, kind, day_number, after_place_id, source_url, osm_type, osm_id, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
    .bind(id, found.name, found.lat, found.lng, data.kind, data.dayNumber, data.afterPlaceId || null, found.sourceUrl, found.osmType, found.osmId, now).run();
  return { place: rowPlace(await db.prepare('SELECT * FROM custom_places WHERE id = ?').bind(id).first()), alreadyAdded: Number(inserted.meta?.changes || 0) === 0 };
}

export default { async fetch(request, env) {
  let cors = {};
  try {
    cors = corsHeaders(request); const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.DB) throw new ApiError(503, 'database_unavailable', '共享数据库尚未就绪，请稍后再试。');
    if (url.pathname === '/health' && request.method === 'GET') { await env.DB.prepare('SELECT 1 AS ok').first(); return json({ ok: true, version: 2, shared: true }, 200, cors); }
    if (url.pathname === '/' && request.method === 'GET') return json({ service: 'Sigatravel shared progress', site: 'https://zhangzihan-is-good.github.io/Sigatravel/', policy: POLICY_URL }, 200, cors);
    let result;
    if (url.pathname === '/api/progress' && request.method === 'GET') result = await getProgress(env.DB);
    else if (url.pathname === '/api/progress' && request.method === 'POST') result = await markVisited(request, env.DB);
    else if (url.pathname === '/api/search' && request.method === 'GET') result = await searchPlaces(url, env);
    else if (url.pathname === '/api/places' && request.method === 'GET') result = { places: (await allCustom(env.DB)).map(rowPlace) };
    else if (url.pathname === '/api/places' && request.method === 'POST') result = await addPlace(request, env.DB);
    else if (['/api/progress', '/api/search', '/api/places', '/health'].includes(url.pathname)) throw new ApiError(405, 'method_not_allowed', '此接口不支持该操作。');
    else throw new ApiError(404, 'not_found', '未找到此接口。');
    return json(result, 200, cors);
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message, message: error.message, code: error.code }, error.status, { ...cors, ...error.headers });
    console.error('Sigatravel API request failed:', error?.message || 'unknown error');
    return json({ error: '共享服务暂时不可用，请稍后再试。', code: 'service_unavailable' }, 503, cors);
  }
} };
export const testing = { PLAN, validCoords, normalizePhoton, getProgress, recommendDay };
