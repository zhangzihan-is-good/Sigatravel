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
const originalPlaceIds='adam_road alexandra_arch artscience_museum bird_paradise bishan blanco_court_prawn_mee botanic_gardens buddha_tooth bukit_batok_nature_park bukit_timah_station bukit_timah_summit bukit_timah_visitor buona_vista_rail chijmes chin_chin_eating_house chinatown clarke_quay cloud_forest coney_west_entrance custom_way_45098520 custom_way_478355767 da_shi_jia_killiney design_orchard discovery_food_court east_coast east_coast_east_reference east_coast_west_reference eminent_frog_porridge esplanade feng_food_express_takashimaya floravale_lunch_648361 flower_dome forest_walk fort_canning fossil_fuels haji_lane haw_par_villa helix_bridge henderson_rail_exit henderson_waves hillview_truss_bridge hindhede hong_lim_food_centre hortpark jewel jigger_pony joo_chiat jurong_lake_gardens kampong_glam katong keng_eng_kee_alexandra kent_ridge kent_ridge_canopy kranji_rail_entry labrador laksa328_united_square little_india luxus_hills macritchie_start marina_bay_sands marina_south_pier marine_cove mbs_skypark_observation_deck merlion mount_faber nanyang_cc nasi_lemak_taliwang_smu national_gallery national_museum ng_ah_sio_rangoon night_safari ntu_hive nutmeg_clove oceanarium old_hill_street_police orchard orchid_garden palawan_beach punggol_waterway rainforest_east rainforest_west river_wonders scissors_cut_vivocity sengkang_wetland sensoryscape sheng_siong_649486 siloso_beach singapore_flyer singapore_zoo slide_t3 song_fa_new_bridge springleaf_prata_garden st_andrews sultan_mosque supertree_grove tai_wah_hong_lim tan_ser_seng_geylang tanjong_beach_club tiong_bahru_yong_tao_hu treetop_walk universal_studios wings_of_time ya_kun_vivocity yat_ka_yan_fortune yy_kafei_dian'.split(' ');
const preMoveMappedSlotIds='d20-s1 d20-s3 d20-s5 d18-s1 d18-s3 d18-eminent-dinner d19-sheng-siong-shopping d19-floravale-lunch d19-nanyang-cc d19-s1 d19-laksa-dinner d11-ya-kun-breakfast d11-s1 d11-lost-world-lunch d11-uss-afternoon d11-scissors-curry-dinner d4-tai-wah-breakfast d4-s1 d4-s2 d4-s3 d4-blanco-prawn-lunch d4-s5 d4-s6 d4-s7 d4-ng-ah-sio-dinner d1-s1 d1-s3 d1-taliwang-lunch d1-yat-dessert d1-s4 d1-s5 d1-s6 d1-song-fa-dinner d1-s8 d2-marina-south-pier d2-s1 d2-s2 d2-s3 d2-s4 d2-s5 d2-s6 d2-s7 d4-lau-pa-sat d5-s1 d5-s3 d9-s1 d9-s3 d9-tan-ser-seng-dinner d13-springleaf-breakfast d13-s1 d13-s3 d6-s1 d6-s2 d6-s3 d6-s4 d6-feng-food-snack d6-s5 d6-da-shi-jia-dinner d3-s1 d3-s2 d3-s4 d16-luge d16-s5 d16-s1 d16-s3 d16-s7 d16-s9 d8-s1 d8-s2 d8-skypark d8-s3 d8-s4 d8-s5 d8-s6 d8-s8 d7-s1 d7-s2 d10-s1 d10-s2 d10-s3 d10-s4 d10-tanjong-dinner d12-s1 d12-s2 d12-s3 d12-s4 d12-yy-kafei-tea d12-chin-chin-dinner d12-s6 d14-s1 d14-yong-tao-hu-lunch d14-s3 d14-kek-dinner d15-s1 d15-s3 d15-s5 d17-s1 d17-s2 d17-s3 d17-s4'.split(' ');
const app=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
assert.equal(typeof app,'string','the inline itinerary application is present');
new vm.Script(app,{filename:'Sigatravel/index.html'});
const labelDefinition=app.match(/^const labels=.*;$/m)?.[0];
assert.ok(labelDefinition,'the application category labels are present');
const appLabels=vm.runInNewContext(labelDefinition+'\nlabels');
const shared=app.slice(app.indexOf('const dynamicPlaces='),app.indexOf('function safeUrl('));
const fn=name=>{const a=app.indexOf('function '+name+'(');assert.ok(a>=0,name);const b=app.indexOf('\nfunction ',a+1);return app.slice(a,b<0?app.length:b)};
const renderers=['scheduledMeal','mealsForDay','visibleDays','pointsForDay','renderNav','renderTimeline','hotelTransferForDay','hotelMinutes','hotelDirections','hotelTransferSummaryHTML','hotelTransferCardHTML','planningNotesForDay','dayPlanningNoteHTML','notesHTML','renderMap'].map(fn).join('\n');
const response=data=>({ok:true,status:200,json:async()=>data});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
function harness(){
 const trip=structuredClone(originalTrip),nodes=new Map(),calls=[],markers=[];
 const getNode=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',style:{},disabled:false,scrollTop:0,close(){},addEventListener(){},classList:{toggle(){}}});return nodes.get(id)};
 getNode('planning-notes').textContent=JSON.stringify(originalNotes);
 let reply=async()=>response({visited:[],revision:0});
 const sandbox={trip,hotel,console,URL,Intl,Set,Map,Date,AbortController,setTimeout,clearTimeout,setInterval(){},
  fetch:(url,options)=>{calls.push({url,options});return reply(url,options)},
  window:{SIGATRAVEL_CONFIG:{progressApiBase:'https://example.test'},addEventListener(){}},
  document:{visibilityState:'visible',addEventListener(){},querySelectorAll(){return []}},location:{href:'https://example.test/'},
  $:getNode,e:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
  showToast(){},selectDay(number){sandbox.state.day=number},state:{day:1,category:'all',query:'',showRoute:false},colors:{city:'#1c5948',hike:'#356a33',wildlife:'#8b5b28',themepark:'#8f3477'},labels:structuredClone(appLabels),
  map:{},pointLayer:{clearLayers(){markers.length=0}},routeLayer:{clearLayers(){}},markerIndex:new Map(),currentPoints:[],
  safeUrl:s=>s||'',buildMapAppLinks:()=>[],reminderBadgeHTML:()=>'',highlightSlot(){},fitMap(){},routeCoordinates:p=>p,
  L:{divIcon:x=>x,marker:(coords,options)=>{const marker={coords,options,popup:'',addTo(){markers.push(this);return this},bindPopup(popup){this.popup=popup;return this},bindTooltip(){return this},on(){return this}};return marker}}
 };
 vm.createContext(sandbox);
 vm.runInContext(shared+'\n'+renderers+'\n;this.api={progress,allPlaceIds,dayPlaceIds,dayProgress,refreshProgress,markVisited,visitButtonHTML,applyProgressSnapshot,confirmVisitChange,dynamicPlaces,slotsForDay,refreshSharedPlaces,placeSearch,saveSelectedPlace,renderNav,renderTimeline,renderMap,redrawProgress,scheduledMeal,mealsForDay};',sandbox);
 const api=sandbox.api;api.progress.apiBase='https://example.test';api.progress.ready=true;
 return {api,trip,nodes,getNode,calls,markers,sandbox,reply(fn){reply=fn}};
}
const checks=[];
async function check(name,run){await run();checks.push(name)}

await check('nineteen undated days retain every place and mapped stop while food and bars move earlier',()=>{
 const h=harness();assert.equal(h.trip.days.length,19);assert.ok(h.trip.days.every((d,i)=>d.dayNumber===i+1&&d.date===null&&d.kind!=='rest'));
 assert.equal(mappedPlaceIds.size,105);assert.deepEqual([...h.api.allPlaceIds].sort(),[...originalPlaceIds].sort());
 const allSlots=h.trip.days.flatMap(day=>day.slots),slotIds=new Set(allSlots.map(slot=>slot.id));
 assert.equal(slotIds.size,allSlots.length,'slot IDs remain unique');
 for(const id of preMoveMappedSlotIds)assert.ok(slotIds.has(id),'mapped attraction or dining stop '+id+' stays in the route');
 assert.ok(slotIds.has('d1-airport-to-east-coast'),'the existing merged-day transfer stays in the route');
 const anchors=h.trip.days.map(day=>day.slots.find(slot=>slot.placeIds?.length).placeIds[0]);
 assert.deepEqual(anchors,['jewel','sheng_siong_649486','ya_kun_vivocity','tai_wah_hong_lim','fort_canning','tiong_bahru_yong_tao_hu','singapore_zoo','rainforest_east','springleaf_prata_garden','botanic_gardens','jurong_lake_gardens','custom_way_478355767','artscience_museum','kranji_rail_entry','kent_ridge','macritchie_start','haw_par_villa','bukit_timah_visitor','bishan']);
 const first=h.trip.days[0];assert.equal(first.slots.length,12);assert.equal(first.effort,'偏累，晚归');
 const minutes=value=>value.split(':').reduce((hours,part,index)=>index===0?Number(part)*60:hours+Number(part),0);
 const firstWindows=first.slots.map(slot=>slot.time.split(/[–—-]/).map(minutes));
 for(let i=0;i<firstWindows.length;i++){assert.ok(firstWindows[i][1]>firstWindows[i][0],'merged first-day activity has positive duration');if(i)assert.ok(firstWindows[i][0]>=firstWindows[i-1][1],'merged first-day activities do not overlap');}
 assert.equal(first.slots.find(slot=>slot.id==='d18-eminent-dinner').time,'19:15–20:30');
 for(const id of ['jewel','slide_t3','east_coast_east_reference','east_coast','marine_cove','east_coast_west_reference','katong','joo_chiat','eminent_frog_porridge'])assert.ok(h.api.dayPlaceIds(first).includes(id),'merged first day keeps '+id);
 const coast=first.slots.find(slot=>slot.id==='d18-s1');assert.match(coast.name+' '+coast.review,/骑行|分段/);
 const mandaiDays=['singapore_zoo','rainforest_east','bird_paradise'].map(id=>h.trip.days.find(day=>day.slots.some(slot=>slot.placeIds.includes(id))).dayNumber);
 assert.deepEqual(mandaiDays,[7,8,9]);
 assert.ok(h.trip.days[10].slots.some(slot=>slot.placeIds.includes('jurong_lake_gardens')));
 assert.ok(h.trip.days[18].slots.some(slot=>slot.placeIds.includes('coney_west_entrance')));
 assert.ok(html.includes('可点“标记已看过”或“取消已看过”，更改会公开同步'));
});
await check('amusement and the Day 2 custom label render consistently while geographic names and city filtering stay intact',()=>{
 const h=harness(),day2=h.trip.days.find(day=>day.dayNumber===2),originalDay2=originalTrip.days.find(day=>day.dayNumber===2);
 assert.equal(day2.categoryLabel,'小当的一天');
 const buttonFor=(nav,n)=>nav.match(new RegExp('<button[^>]*data-day="'+n+'"[\\s\\S]*?<\\/button>'))[0];
 h.api.renderNav();let nav=h.getNode('dayNav').innerHTML,button=buttonFor(nav,2);
 assert.match(button,/<span class="day-category">小当的一天<\/span>/);
 assert.match(button,/title="[^"]*小当的一天/);assert.match(button,/aria-label="[^"]*小当的一天/);
 assert.equal(day2.kind,'city');assert.equal(day2.theme,originalDay2.theme);assert.equal(day2.region,originalDay2.region);
 assert.match(html,/data-category="themepark">游乐<\/button>/);
 const amusementDays=h.trip.days.filter(day=>day.kind==='themepark');assert.ok(amusementDays.length);
 for(const day of amusementDays){button=buttonFor(nav,day.dayNumber);assert.match(button,/<span class="day-category">游乐<\/span>/);assert.equal(day.region,originalTrip.days.find(item=>item.dayNumber===day.dayNumber).region)}
 assert.ok(amusementDays.some(day=>day.region.includes('圣淘沙')),'Sentosa remains a geographic name');
 h.sandbox.state.day='all';h.sandbox.state.category='themepark';h.api.renderTimeline();
 assert.match(h.getNode('timelineHead').innerHTML,/<h2>游乐<\/h2>/);
 assert.deepEqual(Array.from(h.sandbox.visibleDays(),day=>day.dayNumber),amusementDays.map(day=>day.dayNumber));
 h.sandbox.state.category='city';h.api.renderNav();nav=h.getNode('dayNav').innerHTML;button=buttonFor(nav,2);
 assert.ok(h.sandbox.visibleDays().some(day=>day.dayNumber===2));assert.doesNotMatch(button,/class="day-button [^"]*dimmed/);
 h.sandbox.state.query='小当的一天';assert.deepEqual(Array.from(h.sandbox.visibleDays(),day=>day.dayNumber),[2]);
});
await check('meal badges show named restaurant meals in breakfast-lunch-dinner order and remain accessible',()=>{
 const h=harness(),day=h.trip.days[0];
 day.slots=[{name:'咖喱饭 · 晚餐',time:'18:00–19:00',meal:'dinner',placeIds:['scissors_cut_vivocity']},{name:'亚坤 · 早餐',time:'08:00–09:00',meal:'breakfast',placeIds:['ya_kun_vivocity']},{name:'老巴刹 · 午餐',time:'12:00–13:00',placeIds:['custom_way_45098520']}];
 h.api.renderNav();const button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="1"[\s\S]*?<\/button>/)[0];
 assert.match(button,/class="day-meals" aria-hidden="true"><span>早<\/span><span>午<\/span><span>晚<\/span>/);
 assert.match(button,/aria-label="[^"]*已安排早餐、午餐、晚餐/);assert.match(button,/title="[^"]*已安排早餐、午餐、晚餐/);
 assert.match(button,/class="day-category"/);assert.match(button,/class="day-effort /);
 assert.equal(h.api.scheduledMeal({name:'亚坤 · 早餐',time:'08:00–09:00',placeIds:['ya_kun_vivocity']}),'breakfast');
 assert.equal(h.api.scheduledMeal({name:'馆内观景与自备午餐',time:'12:00–13:00',meal:'lunch',placeIds:['mount_faber']}),null);
});
await check('generic meals, desserts, bars, untimed candidates and dining suggestions do not invent meal badges',()=>{
 const h=harness(),day=h.trip.days[0];
 day.slots=[{name:'一家人甜品',time:'14:00–15:00',meal:'afternoon-tea',placeIds:['yat_ka_yan_fortune']},{name:'酒吧之夜',time:'19:00–20:30',placeIds:['jigger_pony']},{name:'午餐后转往小印度',time:'12:15–13:00',placeIds:[]}];
 day.dining=['推荐亚坤早餐','附近午餐','晚餐可选'];day.tips=['早餐、午餐、晚餐自行选择'];
 h.api.renderNav();let button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="1"[\s\S]*?<\/button>/)[0];assert.doesNotMatch(button,/day-meals|已安排早餐|已安排午餐|已安排晚餐/);
 for(const slot of [
  {name:'自备便餐、补水与遮阴休息',time:'12:00–13:00'},
  {name:'留出用餐、室内休息及转场',time:'12:00–15:30',placeIds:[]},
  {name:'午餐与岛内转场',time:'13:30–14:30',meal:'lunch',placeIds:[]},
  {name:'晚餐、休息与转场',time:'17:00–18:30',meal:'dinner'},
  {name:'早餐',time:'08:00–09:00',meal:'breakfast',placeIds:['jewel']},
  {name:'甜品',time:'13:00–14:00',meal:'afternoon-tea',placeIds:['yat_ka_yan_fortune']},
  {name:'Bar',time:'18:00–19:00',placeIds:['jigger_pony']},
  {name:'候选餐厅 · 晚餐',time:'18:00–19:00',meal:'dinner',dynamic:true,placeIds:['song_fa_new_bridge']},
  {name:'午餐',time:'时间待安排',meal:'lunch',placeIds:['custom_way_45098520']},
  {name:'晚餐后回酒店',time:'20:00–21:00',placeIds:['song_fa_new_bridge']},
  {name:'早午餐备选',time:'09:00–10:00',meal:'afternoon-tea',placeIds:['feng_food_express_takashimaya']}
 ])assert.equal(h.api.scheduledMeal(slot),null,slot.name);
 day.slots.push({name:'老巴刹 · 午餐',time:'12:00–13:00',meal:'lunch',placeIds:['custom_way_45098520']});h.api.redrawProgress();button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="1"[\s\S]*?<\/button>/)[0];assert.match(button,/<span class="day-meals"[^>]*><span>午<\/span><\/span>/);
});
await check('candidate snapshots keep meal badges tied to timed named restaurants through rerenders',async()=>{
 const h=harness(),day=h.trip.days[0];day.slots=[{name:'亚坤 · 早餐',time:'08:00–09:00',meal:'breakfast',placeIds:['ya_kun_vivocity']}];
 const extra={id:'meal-candidate',name:'晚餐候选',lat:1.296,lng:103.849,kind:'restaurant',dayNumber:1,afterPlaceId:null};
 h.reply(async()=>response({places:[extra]}));await h.api.refreshSharedPlaces();
 let button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="1"[\s\S]*?<\/button>/)[0];assert.match(button,/<span class="day-meals"[^>]*><span>早<\/span><\/span>/);assert.doesNotMatch(button,/已安排早餐、晚餐/);
 h.reply(async()=>response({places:[]}));await h.api.refreshSharedPlaces();button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="1"[\s\S]*?<\/button>/)[0];assert.match(button,/<span class="day-meals"[^>]*><span>早<\/span><\/span>/);assert.doesNotMatch(button,/已安排早餐、晚餐/);
});
await check('explicit named dining references support unmapped restaurant recommendations without generic meal badges',()=>{
 const h=harness();h.trip.places.national_kitchen={...h.trip.places.national_kitchen,name:'National Kitchen by Violet Oon',kind:'restaurant'};
 const slot={name:'National Kitchen by Violet Oon · 午餐',time:'13:15–14:30',meal:'lunch',mealPlaceId:'national_kitchen',placeIds:[]};
 assert.equal(h.api.scheduledMeal(slot),'lunch');
 for(const changed of [
  {...slot,mealPlaceId:'unknown_restaurant'},
  {...slot,mealPlaceId:'mount_faber'},
  {...slot,mealPlaceId:null},
  {...slot,mealPlaceId:undefined},
  {...slot,time:'时间待安排'},
  {...slot,dynamic:true},
  {...slot,meal:'afternoon-tea'}
 ])assert.equal(h.api.scheduledMeal(changed),null);
});
await check('a scheduled apartment meal shows lunch only with a confirmed residential address and explicit meal',()=>{
 const h=harness(),day=h.trip.days.find(d=>d.dayNumber===2),meal=day.slots.find(s=>s.mealLocation==='residence');
 assert.equal(h.api.scheduledMeal(meal),'lunch');h.sandbox.state.day=2;h.api.renderNav();
 const button=h.getNode('dayNav').innerHTML.match(/<button[^>]*data-day="2"[\s\S]*?<\/button>/)[0];
 assert.match(button,/<span class="day-meals"[^>]*><span>午<\/span><span>晚<\/span>/);
 for(const changed of [{...meal,mealLocation:undefined},{...meal,meal:undefined},{...meal,meal:'afternoon-tea'},{...meal,placeIds:[]},{...meal,placeIds:['nanyang_cc']},{...meal,time:'时间待安排'},{...meal,dynamic:true}])assert.equal(h.api.scheduledMeal(changed),null);
 h.trip.places.floravale_lunch_648361.postalCode='';assert.equal(h.api.scheduledMeal(meal),null);
});
await check('actual itinerary badges include only named restaurant meals on their assigned days',()=>{
 const h=harness(),expected={1:'晚',2:'午晚',3:'早午晚',4:'早午晚',5:'午晚',6:'早午晚',7:'晚',8:'晚',9:'早',10:'午晚'};
 for(const day of h.trip.days)assert.equal(Array.from(h.api.mealsForDay(day),meal=>meal.short).join(''),expected[day.dayNumber]||'','Day '+day.dayNumber);
});
await check('all scheduled food and both bars are within the first ten days while later days stay scenic',()=>{
 const h=harness(),barIds=['jigger_pony','nutmeg_clove'];
 for(const day of h.trip.days){
  for(const slot of day.slots){
   const restaurantIds=[...(slot.placeIds||[]),slot.mealPlaceId].filter(id=>h.trip.places[id]?.kind==='restaurant');
   const explicitFood=['breakfast','lunch','dinner','afternoon-tea'].includes(slot.meal);
   const barStop=(slot.placeIds||[]).some(id=>barIds.includes(id));
   if(h.api.scheduledMeal(slot)||explicitFood||restaurantIds.length||barStop)assert.ok(day.dayNumber<=10,'food or bar stop '+slot.id+' is within the first ten days');
  }
  if(day.dayNumber>10){assert.equal(day.mealStatus||'','');assert.equal(h.api.mealsForDay(day).length,0);}
 }
 const venue=(id)=>h.trip.days.flatMap(day=>day.slots.filter(slot=>(slot.placeIds||[]).includes(id)).map(slot=>({day:day.dayNumber,slot})));
 for(const [id,day,time,meal]of [
  ['tanjong_beach_club',3,'18:45–19:45','dinner'],
  ['scissors_cut_vivocity',4,'11:30–12:15','lunch'],
  ['blanco_court_prawn_mee',4,'14:30–15:15','afternoon-tea'],
  ['tiong_bahru_yong_tao_hu',6,'07:00–07:45','breakfast'],
  ['keng_eng_kee_alexandra',7,'18:15–19:45','dinner'],
  ['yy_kafei_dian',8,'17:30–18:00','afternoon-tea'],
  ['tan_ser_seng_geylang',8,'18:45–19:45','dinner'],
  ['chin_chin_eating_house',10,'12:00–13:00','lunch']
 ]){const found=venue(id);assert.equal(found.length,1,id);assert.equal(found[0].day,day,id);assert.equal(found[0].slot.time,time,id);assert.equal(found[0].slot.meal,meal,id);}
 for(const [id,day,time]of [['jigger_pony',5,'19:00–20:30'],['nutmeg_clove',2,'19:45–21:15']]){const found=venue(id);assert.equal(found.length,1,id);assert.equal(found[0].day,day,id);assert.equal(found[0].slot.time,time,id);assert.equal(h.api.scheduledMeal(found[0].slot),null,'bars do not create meal badges');}
 const day16=h.trip.days.find(day=>day.dayNumber===16);assert.doesNotMatch(day16.theme,/Nutmeg|Clove|酒吧/);assert.equal(day16.effort,'偏累');assert.ok(day16.slots.every(slot=>!(slot.placeIds||[]).includes('nutmeg_clove')));
 assert.equal(hotel.transfers.find(item=>item.dayNumber===6).startPlaceId,'tiong_bahru_yong_tao_hu');
});
await check('empty meal summaries render no blank or invented meal paragraph',()=>{
 const h=harness(),day={...h.trip.days[0],slots:[],tips:[],effortNote:'',mealStatus:''};
 assert.doesNotMatch(h.sandbox.notesHTML(day),/<p>\s*<\/p>/);
 day.mealStatus='晚餐：松发肉骨茶';assert.match(h.sandbox.notesHTML(day),/<p>晚餐：松发肉骨茶<\/p>/);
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
await check('a shorter authoritative place snapshot removes deleted candidates from routes, summary and shared counts',async()=>{
 const h=harness(),baseCount=h.api.allPlaceIds.size,baseId=h.api.dayPlaceIds(h.trip.days[0])[0];
 const make=(id,name,dayNumber)=>({id,name,lat:1.296,lng:103.849,kind:'restaurant',dayNumber,afterPlaceId:null,addedAt:'2026-12-14T01:00:00Z'});
 const gardens=make('custom_relation_10231144','Gardens duplicate',8),oldCafe=make('custom_node_6815349305','Old Ya Kun candidate',6),retained=make('custom_test_retained','Retained candidate',8);
 h.reply(async()=>response({places:[gardens,oldCafe,retained]}));assert.equal(await h.api.refreshSharedPlaces(),true);
 for(const id of [baseId,gardens.id,oldCafe.id,retained.id])h.api.progress.visited.set(id,{visitedAt:'unchanged'});
 assert.equal(h.api.allPlaceIds.size,baseCount+3);assert.match(h.getNode('sharedPlacesSummary').innerHTML,/Gardens duplicate/);
 h.reply(async()=>response({places:[retained]}));assert.equal(await h.api.refreshSharedPlaces(),true);
 for(const removed of [gardens,oldCafe]){
  assert.equal(h.api.dynamicPlaces.has(removed.id),false);assert.equal(h.api.allPlaceIds.has(removed.id),false);assert.equal(h.trip.places[removed.id],undefined);assert.equal(h.api.progress.visited.has(removed.id),false);
  assert(!h.api.slotsForDay(h.trip.days[removed.dayNumber-1]).some(slot=>slot.placeIds.includes(removed.id)));
  assert(!h.getNode('sharedPlacesSummary').innerHTML.includes(removed.name));
 }
 assert.equal(h.api.allPlaceIds.size,baseCount+1);assert.equal(h.api.progress.visited.get(baseId).visitedAt,'unchanged');
 assert.equal(JSON.stringify(h.api.dynamicPlaces.get(retained.id)),JSON.stringify(retained));assert.equal(h.api.progress.visited.get(retained.id).visitedAt,'unchanged');
 assert.equal(h.getNode('sharedProgressCount').textContent,'2 / '+(baseCount+1)+' 个地点');
 h.reply(async()=>response({places:[]}));await h.api.refreshSharedPlaces();
 assert.equal(h.getNode('sharedPlacesSummary').hidden,true);assert.equal(h.getNode('sharedPlacesSummary').innerHTML,'');assert.equal(h.api.allPlaceIds.size,baseCount);assert.equal(h.api.progress.visited.has(baseId),true);
});
await check('formalized place IDs ignore legacy candidate rows and retain formal cards, details and progress',async()=>{
 const h=harness(),formal=['custom_way_45098520','custom_way_478355767'].map(id=>{
  const day=h.trip.days.find(day=>day.slots.some(slot=>slot.placeIds.includes(id)));
  assert.ok(day,'promoted ID stays attached to a formal itinerary day');
  return [id,day.dayNumber];
 });
 const before=new Map(formal.map(([id])=>{assert.ok(h.trip.places[id],'promoted ID is in the formal itinerary');return [id,JSON.stringify(h.trip.places[id])]}));
 const routeSlots=new Map(formal.map(([,day])=>[day,JSON.stringify(h.trip.days[day-1].slots)]));
 const candidates=formal.map(([id,dayNumber])=>({id,name:'legacy candidate must not overwrite formal place',lat:1.296,lng:103.849,kind:'attraction',dayNumber,afterPlaceId:null}));
 for(const [id] of formal)h.api.progress.visited.set(id,{visitedAt:'preserved'});
 h.reply(async()=>response({places:candidates}));assert.equal(await h.api.refreshSharedPlaces(),true);
 assert.equal(h.api.dynamicPlaces.size,0);assert.equal(h.api.allPlaceIds.size,mappedPlaceIds.size);assert(!h.getNode('sharedPlacesSummary').innerHTML.includes('legacy candidate'));
 for(const [id,day] of formal){
  assert.equal(JSON.stringify(h.trip.places[id]),before.get(id));assert.equal(JSON.stringify(h.trip.days[day-1].slots),routeSlots.get(day));
  const slots=h.api.slotsForDay(h.trip.days[day-1]);assert.equal(slots.filter(slot=>slot.placeIds.includes(id)).length,1);assert(!slots.find(slot=>slot.placeIds.includes(id)).dynamic);
  assert.equal(h.api.progress.visited.get(id).visitedAt,'preserved');
 }
 assert(!h.getNode('sharedPlacesSummary').innerHTML.includes('legacy candidate'));
});
await check('a delayed places GET cannot erase a locally confirmed addition made while it was in flight',async()=>{
 const h=harness(),wait=deferred(),extra={id:'custom_new_saved',name:'Newly saved cafe',lat:1.296,lng:103.849,kind:'restaurant',dayNumber:1,afterPlaceId:null};
 h.reply(async(_url,options)=>options.method==='POST'?response({place:extra}):wait.promise);
 const pendingRead=h.api.refreshSharedPlaces();
 h.api.placeSearch.selected={id:'sr_new_saved',lat:extra.lat,lng:extra.lng};h.api.placeSearch.dayNumber=1;
 await h.api.saveSelectedPlace();assert.equal(h.api.dynamicPlaces.has(extra.id),true);
 wait.resolve(response({places:[]}));assert.equal(await pendingRead,false);
 assert.equal(h.api.dynamicPlaces.has(extra.id),true);assert.equal(h.trip.places[extra.id].name,extra.name);assert.equal(h.api.allPlaceIds.size,mappedPlaceIds.size+1);
 h.reply(async()=>response({places:[extra]}));assert.equal(await h.api.refreshSharedPlaces(),true);assert.equal(h.api.dynamicPlaces.size,1);
});
await check('invalid or ambiguous place snapshots cannot partially overwrite or remove confirmed candidates',async()=>{
 const h=harness(),a={id:'custom_test_a',name:'Confirmed A',lat:1.296,lng:103.849,kind:'restaurant',dayNumber:1},b={...a,id:'custom_test_b',name:'Confirmed B'};
 h.reply(async()=>response({places:[a,b]}));await h.api.refreshSharedPlaces();h.api.progress.visited.set(a.id,{visitedAt:'preserved'});
 const before={a:JSON.stringify(h.trip.places[a.id]),b:JSON.stringify(h.trip.places[b.id]),summary:h.getNode('sharedPlacesSummary').innerHTML,count:h.api.allPlaceIds.size};
 for(const places of [[{...a,name:'Unconfirmed change'},{...b,lat:99}],[{...a,name:'Unconfirmed change'},{...a,name:'Duplicate ID'}],null]){
  h.reply(async()=>response({places}));assert.equal(await h.api.refreshSharedPlaces(),false);
  assert.equal(JSON.stringify(h.trip.places[a.id]),before.a);assert.equal(JSON.stringify(h.trip.places[b.id]),before.b);assert.equal(h.api.dynamicPlaces.size,2);assert.equal(h.api.allPlaceIds.size,before.count);assert.equal(h.getNode('sharedPlacesSummary').innerHTML,before.summary);assert.equal(h.api.progress.visited.get(a.id).visitedAt,'preserved');assert.match(h.api.progress.placesError,/格式/);
 }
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
