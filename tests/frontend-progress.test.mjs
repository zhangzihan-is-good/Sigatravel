import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
const html=fs.readFileSync(root+'/index.html','utf8');
const originalTrip=JSON.parse(fs.readFileSync(root+'/trip.json','utf8'));
const originalNotes=JSON.parse(fs.readFileSync(root+'/planning-notes.json','utf8'));
const hotel=JSON.parse(fs.readFileSync(root+'/hotel.json','utf8'));
const mappedPlaceIds=new Set(originalTrip.days.flatMap(day=>day.slots.flatMap(slot=>slot.placeIds||[])));
const originalPlaceIds='adam_road alexandra_arch artscience_museum bird_paradise bishan botanic_gardens buddha_tooth bukit_batok_nature_park bukit_timah_station bukit_timah_summit bukit_timah_visitor buona_vista_rail chijmes chinatown clarke_quay cloud_forest coney_west_entrance east_coast east_coast_east_reference east_coast_west_reference esplanade flower_dome forest_walk fort_canning haji_lane haw_par_villa helix_bridge henderson_rail_exit henderson_waves hillview_truss_bridge hindhede hortpark jewel joo_chiat jurong_lake_gardens kampong_glam katong kent_ridge kent_ridge_canopy kranji_rail_entry labrador little_india luxus_hills macritchie_start marina_bay_sands marine_cove merlion mount_faber national_gallery national_museum night_safari oceanarium old_hill_street_police orchard orchid_garden palawan_beach punggol_waterway rainforest_east rainforest_west river_wonders sengkang_wetland sensoryscape siloso_beach singapore_flyer singapore_zoo st_andrews sultan_mosque supertree_grove treetop_walk universal_studios wings_of_time'.split(' ');
const app=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
assert.equal(typeof app,'string','the inline itinerary application is present');
new vm.Script(app,{filename:'Sigatravel/index.html'});
const shared=app.slice(app.indexOf('const dynamicPlaces='),app.indexOf('function safeUrl('));
const fn=name=>{const a=app.indexOf('function '+name+'(');assert.ok(a>=0,name);const b=app.indexOf('\nfunction ',a+1);return app.slice(a,b<0?app.length:b)};
const renderers=['visibleDays','pointsForDay','renderNav','renderTimeline','hotelTransferForDay','hotelMinutes','hotelDirections','hotelTransferSummaryHTML','hotelTransferCardHTML','planningNotesForDay','dayPlanningNoteHTML','notesHTML','renderMap'].map(fn).join('\n');
const response=data=>({ok:true,status:200,json:async()=>data});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
function harness(){
 const trip=structuredClone(originalTrip),nodes=new Map(),calls=[],markers=[];
 const getNode=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',style:{},disabled:false,scrollTop:0,addEventListener(){},classList:{toggle(){}}});return nodes.get(id)};
 getNode('planning-notes').textContent=JSON.stringify(originalNotes);
 let reply=async()=>response({visited:[],revision:0});
 const sandbox={trip,hotel,console,URL,Intl,Set,Map,Date,AbortController,setTimeout,clearTimeout,setInterval(){},
  fetch:(url,options)=>{calls.push({url,options});return reply(url,options)},
  window:{SIGATRAVEL_CONFIG:{progressApiBase:'https://example.test'},addEventListener(){}},
  document:{visibilityState:'visible',addEventListener(){},querySelectorAll(){return []}},location:{href:'https://example.test/'},
  $:getNode,e:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
  showToast(){},state:{day:1,category:'all',query:'',showRoute:false},colors:{city:'#1c5948',hike:'#356a33',wildlife:'#8b5b28',themepark:'#8f3477'},labels:{},
  map:{},pointLayer:{clearLayers(){markers.length=0}},routeLayer:{clearLayers(){}},markerIndex:new Map(),currentPoints:[],
  safeUrl:s=>s||'',buildMapAppLinks:()=>[],reminderBadgeHTML:()=>'',highlightSlot(){},fitMap(){},routeCoordinates:p=>p,
  L:{divIcon:x=>x,marker:(coords,options)=>{const marker={coords,options,popup:'',addTo(){markers.push(this);return this},bindPopup(popup){this.popup=popup;return this},bindTooltip(){return this},on(){return this}};return marker}}
 };
 vm.createContext(sandbox);
 vm.runInContext(shared+'\n'+renderers+'\n;this.api={progress,allPlaceIds,dayPlaceIds,dayProgress,refreshProgress,markVisited,visitButtonHTML,applyProgressSnapshot,confirmVisitChange,dynamicPlaces,slotsForDay,refreshSharedPlaces,renderNav,renderTimeline,renderMap,redrawProgress};',sandbox);
 const api=sandbox.api;api.progress.apiBase='https://example.test';api.progress.ready=true;
 return {api,trip,nodes,getNode,calls,markers,sandbox,reply(fn){reply=fn}};
}
const checks=[];
async function check(name,run){await run();checks.push(name)}

await check('undated consecutive days preserve the original attractions and keep the airport last',()=>{
 const h=harness();assert.ok(h.trip.days.every((d,i)=>d.dayNumber===i+1&&d.date===null&&d.kind!=='rest'));
 assert.deepEqual([...h.api.allPlaceIds].sort(),[...mappedPlaceIds].sort());
 for(const id of originalPlaceIds)assert.ok(h.api.allPlaceIds.has(id),'original attraction '+id+' stays in the route');
 assert.ok(h.trip.days.at(-1).slots.some(slot=>slot.placeIds.includes('jewel')));
 assert.ok(html.includes('可点“标记已看过”或“取消已看过”，更改会公开同步'));
});
await check('visited button is enabled, reversible and announces its state',()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];
 assert.match(h.api.visitButtonHTML(pid),/>标记已看过<\/button>/);
 h.api.progress.visited.set(pid,{});const markup=h.api.visitButtonHTML(pid);
 assert.match(markup,/>取消已看过<\/button>/);assert.match(markup,/aria-pressed="true"/);assert.ok(!/ disabled/.test(markup));
});
await check('successful cancellation sends DELETE and removes shared state',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});
 h.reply(async(_u,o)=>response(o.method==='DELETE'?{placeId:pid,visited:false,visitedAt:null,revision:2}:{visited:[],revision:2}));
 await h.api.markVisited(pid);assert.equal(h.calls[0].options.method,'DELETE');assert.deepEqual(JSON.parse(h.calls[0].options.body),{placeId:pid});
 assert.equal(h.api.progress.visited.has(pid),false);assert.equal(h.api.progress.pending.has(pid),false);assert.equal(h.api.progress.revision,2);
});
await check('failed DELETE preserves state, releases pending and permits retry',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});
 h.reply(async()=>{throw new Error('Failed to fetch')});await h.api.markVisited(pid);
 assert.equal(h.api.progress.visited.has(pid),true);assert.equal(h.api.progress.pending.has(pid),false);assert.match(h.api.progress.error,/提交失败/);
 h.reply(async(_u,o)=>response(o.method==='DELETE'?{placeId:pid,visited:false,revision:1}:{visited:[],revision:1}));
 await h.api.markVisited(pid);assert.equal(h.api.progress.visited.has(pid),false);
});
await check('failed POST never invents a visit or a blue completed day',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.reply(async()=>response({error:'保存失败'}));
 await h.api.markVisited(pid);assert.equal(h.calls[0].options.method,'POST');assert.equal(h.api.progress.visited.has(pid),false);assert.equal(h.api.dayProgress(h.trip.days[0]).complete,false);assert.equal(h.api.progress.pending.has(pid),false);
});
await check('HTTP errors for POST and DELETE keep the last confirmed state',async()=>{
 for(const visited of [false,true]){
  const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];if(visited)h.api.progress.visited.set(pid,{});
  h.reply(async()=>({ok:false,status:503,json:async()=>({error:'服务暂时不可用，请重试。'})}));
  await h.api.markVisited(pid);assert.equal(h.api.progress.visited.has(pid),visited);assert.equal(h.api.progress.pending.size,0);assert.match(h.api.progress.error,/服务暂时不可用/);
 }
});
await check('pending action prevents duplicates and keeps the cancellation label',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0],wait=deferred();h.api.progress.visited.set(pid,{});
 h.reply(async(_u,o)=>o.method==='DELETE'?wait.promise:response({visited:[],revision:1}));
 const op=h.api.markVisited(pid);await h.api.markVisited(pid);assert.equal(h.calls.filter(c=>c.options.method==='DELETE').length,1);
 h.api.progress.visited.delete(pid);assert.match(h.api.visitButtonHTML(pid),/>取消中…<\/button>/);
 wait.resolve(response({placeId:pid,visited:false,revision:1}));await op;assert.equal(h.api.progress.pending.size,0);
});
await check('remote authoritative GET removes a visit made on another device',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.applyProgressSnapshot({visited:[{placeId:pid}],revision:5},0);
 h.reply(async()=>response({visited:[],revision:6}));await h.api.refreshProgress();assert.equal(h.api.progress.visited.has(pid),false);assert.equal(h.api.progress.snapshotRevision,6);
});
await check('in-flight stale GET cannot resurrect a confirmed cancellation',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0],wait=deferred();h.api.applyProgressSnapshot({visited:[{placeId:pid}],revision:10},0);
 h.reply(async(_u,o)=>o.method==='DELETE'?response({placeId:pid,visited:false,revision:12}):wait.promise);
 const read=h.api.refreshProgress();await h.api.markVisited(pid);assert.equal(h.api.progress.visited.has(pid),false);
 wait.resolve(response({visited:[{placeId:pid}],revision:11}));await read;assert.equal(h.api.progress.visited.has(pid),false);assert.equal(h.api.progress.revision,12);
});
await check('newer full snapshot supersedes an older delayed operation reply',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0],wait=deferred();h.api.applyProgressSnapshot({visited:[{placeId:pid}],revision:10},0);
 h.reply(async(_u,o)=>o.method==='DELETE'?wait.promise:response({visited:[{placeId:pid}],revision:14}));
 const op=h.api.markVisited(pid);await h.api.refreshProgress();wait.resolve(response({placeId:pid,visited:false,revision:13}));await op;
 assert.equal(h.api.progress.visited.has(pid),true);assert.equal(h.api.progress.revision,14);
});
await check('out-of-order confirmations for different places both take effect',()=>{
 const h=harness(),[a,b]=h.api.dayPlaceIds(h.trip.days[0]);h.api.applyProgressSnapshot({visited:[{placeId:a}],revision:20},0);
 h.api.confirmVisitChange(b,true,{placeId:b,visited:true,revision:22});h.api.confirmVisitChange(a,false,{placeId:a,visited:false,revision:21});
 assert.equal(h.api.progress.visited.has(a),false);assert.equal(h.api.progress.visited.has(b),true);assert.equal(h.api.progress.revision,22);
 assert.equal(h.api.applyProgressSnapshot({visited:[{placeId:a}],revision:21},2),false);
 assert.ok(h.api.applyProgressSnapshot({visited:[{placeId:b}],revision:22},2));assert.equal(h.api.progress.visited.has(a),false);
});
await check('legacy GET supports removal before revisions and is ignored after revisions',()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});
 assert.ok(h.api.applyProgressSnapshot({visited:[]},0));assert.equal(h.api.progress.visited.has(pid),false);
 h.api.confirmVisitChange(pid,true,{placeId:pid,visited:true,revision:3});
 assert.equal(h.api.applyProgressSnapshot({visited:[]},h.api.progress.mutationSerial),false);assert.equal(h.api.progress.visited.has(pid),true);
});
await check('legacy GET begun before a successful mark cannot overwrite that mark',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0],wait=deferred();
 h.reply(async(_u,o)=>o.method==='POST'?response({placeId:pid,visitedAt:'2026-12-10T01:00:00Z'}):wait.promise);
 const read=h.api.refreshProgress();await h.api.markVisited(pid);wait.resolve(response({visited:[]}));await read;
 assert.equal(h.api.progress.visited.has(pid),true);
});
await check('unknown place IDs are filtered out of snapshots',()=>{
 const h=harness();h.api.applyProgressSnapshot({visited:[{placeId:'not-a-real-place'}],revision:1},0);assert.equal(h.api.progress.visited.size,0);
});
await check('canceling a shared stop removes blue completion from every affected day',()=>{
 const h=harness(),pid='bishan',days=h.trip.days.filter(d=>h.api.dayPlaceIds(d).includes(pid));assert.equal(days.length,2);
 days.forEach(d=>h.api.dayPlaceIds(d).forEach(id=>h.api.progress.visited.set(id,{})));h.api.renderNav();
 for(const d of days)assert.match(h.getNode('dayNav').innerHTML,new RegExp('class="day-button [^"]*day-complete [^"]*" data-day="'+d.dayNumber+'"'));
 h.api.confirmVisitChange(pid,false,{placeId:pid,visited:false,revision:1});h.api.redrawProgress();
 for(const d of days){assert.equal(h.api.dayProgress(d).complete,false);assert.doesNotMatch(h.getNode('dayNav').innerHTML,new RegExp('class="day-button [^"]*day-complete [^"]*" data-day="'+d.dayNumber+'"'))}
});
await check('map popup, pin and timeline update after cancellation',()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});h.api.redrawProgress();
 const before=h.sandbox.markerIndex.get(pid);assert.match(before.options.icon.html,/--pin:#2563cb/);assert.match(before.popup,/>取消已看过<\/button>/);assert.match(h.getNode('timelineBody').innerHTML,/>取消已看过<\/button>/);
 h.api.confirmVisitChange(pid,false,{placeId:pid,visited:false,revision:1});h.api.redrawProgress();const after=h.sandbox.markerIndex.get(pid);
 assert.doesNotMatch(after.options.icon.html,/--pin:#2563cb/);assert.doesNotMatch(after.popup,/shared-visited-badge/);assert.match(after.popup,/>标记已看过<\/button>/);assert.doesNotMatch(h.getNode('timelineBody').innerHTML,/>取消已看过<\/button>/);
});
await check('dynamic restaurant can be marked and canceled with day completion recalculated',async()=>{
 const h=harness(),day=h.trip.days[0],ids=h.api.dayPlaceIds(day),extra={id:'added-test-cafe',name:'测试餐厅',lat:1.296,lng:103.849,kind:'restaurant',dayNumber:1,afterPlaceId:ids[0],addedAt:'2026-12-10T02:00:00Z'};
 const originalSlots=JSON.stringify(day.slots);h.reply(async()=>response({places:[extra]}));await h.api.refreshSharedPlaces();
 ids.forEach(pid=>h.api.progress.visited.set(pid,{}));assert.equal(h.api.dayProgress(day).complete,false);
 h.reply(async(_u,o)=>response(o.method==='POST'?{placeId:extra.id,visited:true,revision:1}:{visited:[...ids,extra.id].map(placeId=>({placeId})),revision:1}));
 await h.api.markVisited(extra.id);assert.equal(h.api.dayProgress(day).complete,true);assert.match(h.api.visitButtonHTML(extra.id),/>取消已看过<\/button>/);
 h.reply(async(_u,o)=>response(o.method==='DELETE'?{placeId:extra.id,visited:false,revision:2}:{visited:ids.map(placeId=>({placeId})),revision:2}));
 await h.api.markVisited(extra.id);assert.equal(h.api.dayProgress(day).complete,false);assert.equal(h.api.progress.visited.has(extra.id),false);assert.equal(JSON.stringify(day.slots),originalSlots);
});
await check('invalid cancellation confirmation leaves existing mark unchanged',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});h.reply(async()=>response({placeId:pid,visited:true,revision:1}));
 await h.api.markVisited(pid);assert.equal(h.api.progress.visited.has(pid),true);assert.equal(h.api.progress.pending.size,0);assert.match(h.api.progress.error,/服务未确认/);
});
await check('invalid revision and failed refresh preserve last confirmed state',async()=>{
 const h=harness(),pid=h.api.dayPlaceIds(h.trip.days[0])[0];h.api.progress.visited.set(pid,{});h.api.progress.placesError='新增地点同步失败';
 h.reply(async()=>response({visited:[],revision:-1}));await h.api.refreshProgress();assert.equal(h.api.progress.visited.has(pid),true);assert.match(h.api.progress.error,/版本不正确/);
 h.reply(async()=>{throw new Error('Failed to fetch')});await h.api.refreshProgress();assert.equal(h.api.progress.visited.has(pid),true);assert.ok(h.api.progress.placesError);
});

const result={passed:true,checks:checks.length,network:'mocked only; no production writes',itinerary:{days:originalTrip.days.length,slots:originalTrip.days.flatMap(day=>day.slots).length,uniqueMappedPlaces:mappedPlaceIds.size},cases:checks};
console.log(JSON.stringify(result,null,2));
